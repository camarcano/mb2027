<?php
declare(strict_types=1);
require_once __DIR__ . '/esquema.php';

function config(): array {
    static $c = null;
    if ($c === null) {
        $ruta = getenv('MB_CONFIG') ?: dirname(__DIR__) . '/config.php';
        if (!is_file($ruta)) { throw new RuntimeException('Falta config.php'); }
        $c = require $ruta;
    }
    return $c;
}

function bd(): PDO {
    static $bd = null;
    if ($bd === null) {
        $c = config();
        $bd = new PDO($c['bd_dsn'], $c['bd_usuario'], $c['bd_clave'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false]);
        $bd->exec("SET NAMES utf8mb4, time_zone = '+00:00', sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION'");
    }
    return $bd;
}

function consulta(string $sql, array $datos = []): PDOStatement {
    $s = bd()->prepare($sql);
    $s->execute($datos);
    return $s;
}

function responder(mixed $datos, int $codigo = 200): never {
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
function fallar(string $mensaje, int $codigo = 400): never { responder(['error' => $mensaje], $codigo); }

function cuerpo(int $maximo = 8_000_000): array {
    $crudo = file_get_contents('php://input', false, null, 0, $maximo + 1);
    if (strlen($crudo) > $maximo) { fallar('Son demasiados datos en un solo envío', 413); }
    $j = json_decode($crudo, true);
    if (!is_array($j)) { fallar('No se entendió lo que llegó'); }
    return $j;
}

// ---------------------------------------------------------------- Sesiones

const GALLETA = 'mb_sesion';

function por_https(): bool {
    return ($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off';
}
function poner_galleta(string $valor, int $vence): void {
    setcookie(GALLETA, $valor, ['expires' => $vence, 'path' => rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/',
        'secure' => por_https(), 'httponly' => true, 'samesite' => 'Strict']);
}
function abrir_sesion(int $usuario_id): void {
    $token = bin2hex(random_bytes(32));
    consulta('INSERT INTO sesiones (token, usuario_id, equipo) VALUES (?, ?, ?)',
        [hash('sha256', $token), $usuario_id, mb_substr(mb_scrub($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 200)]);
    poner_galleta($token, time() + 86400 * (int)config()['dias_sesion']);
}
function sesion_token(): ?string {
    $t = $_COOKIE[GALLETA] ?? '';
    return is_string($t) && preg_match('/^[0-9a-f]{64}$/D', $t) ? hash('sha256', $t) : null;
}
function usuario_actual(): ?array {
    $token = sesion_token();
    if (!$token) { return null; }
    $dias = (int)config()['dias_sesion'];
    $u = consulta('SELECT u.id, u.usuario, u.rol, u.persona_id, s.usada < NOW() - INTERVAL 1 DAY AS renovar
                   FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
                   WHERE s.token = ? AND u.activo = 1 AND s.usada > NOW() - INTERVAL ' . $dias . ' DAY', [$token])->fetch();
    if (!$u) { return null; }
    if ($u['renovar']) {
        consulta('UPDATE sesiones SET usada = NOW() WHERE token = ?', [$token]);
        poner_galleta($_COOKIE[GALLETA], time() + 86400 * $dias);
    }
    unset($u['renovar']);
    return $u;
}

function exigir_usuario(bool $admin = false): array {
    $u = usuario_actual() ?? fallar('Hay que entrar de nuevo', 401);
    if ($admin && $u['rol'] !== 'admin') { fallar('Solo quien coordina la aplicación puede hacer esto', 403); }
    return $u;
}

/** Freno a quien prueba claves: 8 fallos por usuario y dirección, 40 por dirección, en 15 minutos. */
function llaves_intento(string $usuario): array {
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    return [[hash('sha256', "u|$ip|" . mb_strtolower($usuario)), 8], [hash('sha256', "ip|$ip"), 40]];
}
function frenar_intentos(string $usuario): void {
    foreach (llaves_intento($usuario) as [$llave, $tope]) {
        $n = consulta('SELECT fallos FROM intentos WHERE llave = ? AND desde > NOW() - INTERVAL 15 MINUTE', [$llave])->fetchColumn();
        if ($n !== false && $n >= $tope) { fallar('Demasiados intentos. Espere 15 minutos y pruebe otra vez.', 429); }
    }
}
function anotar_fallo(string $usuario): void {
    foreach (llaves_intento($usuario) as [$llave]) {
        consulta('INSERT INTO intentos VALUES (?, 1, NOW()) ON DUPLICATE KEY UPDATE
                  fallos = IF(desde > NOW() - INTERVAL 15 MINUTE, fallos + 1, 1),
                  desde = IF(desde > NOW() - INTERVAL 15 MINUTE, desde, NOW())', [$llave]);
    }
}

function clave_aceptable(mixed $clave): string {
    if (!is_string($clave) || mb_strlen($clave) < 8 || strlen($clave) > 72) { fallar('La clave debe tener entre 8 y 72 caracteres'); }
    return $clave;
}

// ---------------------------------------------------------------- Sincronización

/** Guarda un cambio. Devuelve null si se guardó o el motivo por el que no. */
function guardar_cambio(array $c, int $rev, array $usuario): ?string {
    $tabla = $c['t'] ?? null;
    $id = $c['id'] ?? null;
    $d = $c['d'] ?? null;
    if (!is_string($tabla) || !isset(TABLAS[$tabla]) || !id_valido($id) || !is_array($d)) { return 'El cambio llegó incompleto'; }
    $joven = $usuario['rol'] === 'joven';
    if ($joven && (!in_array($tabla, TABLAS_JOVEN, true) || !$usuario['persona_id']
        || ($d['persona_id'] ?? null) !== $usuario['persona_id'])) { return 'Con este usuario se anota solo en su mesada'; }
    $previa = consulta("SELECT * FROM `$tabla` WHERE id = ? FOR UPDATE", [$id])->fetch();
    if ($previa && $joven && $previa['persona_id'] !== $usuario['persona_id']) { return 'Con este usuario se anota solo en su mesada'; }
    // Un reloj adelantado no debe ganar para siempre: la hora se topa con la del servidor.
    $editado = max(0, min((int)($d['editado'] ?? 0), (int)(microtime(true) * 1000)));
    // Si otra persona cambió la misma línea mientras este teléfono estaba sin conexión, gana el cambio más reciente.
    if ($previa && (int)$previa['rev'] > (int)($c['base'] ?? 0) && (int)$previa['editado'] > $editado) {
        return 'conflicto';
    }
    $borrado = empty($d['borrado']) ? 0 : 1;
    $valores = ['id' => $id, 'rev' => $rev, 'borrado' => $borrado, 'editado' => $editado, 'editado_por' => $usuario['persona_id'] ?? $usuario['usuario']];
    try {
        foreach (TABLAS[$tabla] as $campo => $tipo) { $valores[$campo] = validar($campo, $tipo, $d[$campo] ?? null); }
    } catch (DatoInvalido $e) { return $e->getMessage(); }
    $cols = array_map(fn($k) => "`$k`", array_keys($valores));
    $act = array_map(fn($k) => "$k = VALUES($k)", array_slice($cols, 1));
    consulta("INSERT INTO `$tabla` (" . implode(', ', $cols) . ') VALUES (' . implode(', ', array_fill(0, count($cols), '?'))
        . ') ON DUPLICATE KEY UPDATE ' . implode(', ', $act), array_values($valores));
    return null;
}

/** Aplica cambios y devuelve lo nuevo desde la revisión $desde. */
function sincronizar(array $cambios, int $desde, array $usuario): array {
    $bd = bd();
    $rechazados = [];
    if ($cambios) {
        $bd->beginTransaction();
        try {
            // El contador queda tomado hasta el final: así las revisiones se ven en orden y nadie se salta una.
            $rev = 1 + (int)consulta("SELECT valor FROM sistema WHERE clave = 'contador' FOR UPDATE")->fetchColumn();
            foreach ($cambios as $c) {
                $motivo = is_array($c) ? guardar_cambio($c, $rev, $usuario) : 'El cambio llegó incompleto';
                if ($motivo !== null) { $rechazados[] = ['t' => $c['t'] ?? null, 'id' => $c['id'] ?? null, 'motivo' => $motivo]; }
            }
            consulta("UPDATE sistema SET valor = ? WHERE clave = 'contador'", [(string)$rev]);
            $bd->commit();
        } catch (Throwable $e) {
            $bd->rollBack();
            throw $e;
        }
    }
    // Todo se lee de una misma foto de la base, para que el número de revisión y las filas coincidan
    $bd->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    $bd->beginTransaction();
    $sis = $bd->query('SELECT clave, valor FROM sistema')->fetchAll(PDO::FETCH_KEY_PAIR);
    if ($desde > (int)$sis['contador']) { $desde = 0; }
    $tablas = [];
    foreach (TABLAS as $tabla => $_) {
        $filas = consulta("SELECT * FROM `$tabla` WHERE rev > ?", [$desde])->fetchAll();
        if ($filas) { $tablas[$tabla] = array_map(fn($f) => presentar($tabla, $f), $filas); }
    }
    // La versión vigente de lo rechazado, para que el teléfono no se quede con la suya
    foreach ($rechazados as $r) {
        if (!is_string($r['t']) || !isset(TABLAS[$r['t']]) || !id_valido($r['id'])) { continue; }
        $f = consulta("SELECT * FROM `{$r['t']}` WHERE id = ?", [$r['id']])->fetch();
        if ($f) { $tablas[$r['t']][] = presentar($r['t'], $f); }
    }
    $bd->commit();
    return ['instancia' => $sis['instancia'], 'rev' => (int)$sis['contador'], 'tablas' => (object)$tablas, 'rechazados' => $rechazados];
}
