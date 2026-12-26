<?php
/* Las tablas que se sincronizan. Es la única definición: de aquí salen las tablas de MySQL,
   la validación de lo que llega y la forma de lo que se devuelve.
   Tipos: id, mes (AAAA-MM), fecha, dinero, num, entero, bool, texto:N, largo, json, opcion:a|b.
   Un "!" al final quiere decir obligatorio. */
const TABLAS = [
    'ajustes'       => ['valor' => 'json'],
    'personas'      => ['nombre' => 'texto:60!', 'corto' => 'texto:20', 'rol' => 'opcion:adulto|joven!', 'color' => 'entero',
                        'orden' => 'entero', 'activa' => 'bool'],
    'categorias'    => ['nombre' => 'texto:80!', 'grupo' => 'opcion:Deducciones|Fijos|Variables|Reservas|Metas!',
                        'papel' => 'opcion:normal|reserva|fondo|proyectos|meta', 'icono' => 'texto:20',
                        'colones' => 'dinero', 'dolares' => 'dinero', 'esencial' => 'bool', 'partes' => 'json',
                        'pct_a' => 'num', 'pct_b' => 'num', 'dia' => 'entero', 'para' => 'texto:200',
                        'orden' => 'entero', 'archivada' => 'bool'],
    'presupuestos'  => ['categoria_id' => 'id!', 'mes' => 'mes!', 'modo' => 'opcion:desde|solo!',
                        'colones' => 'dinero', 'dolares' => 'dinero'],
    'gastos'        => ['fecha' => 'fecha!', 'descripcion' => 'texto:160', 'categoria_id' => 'id', 'persona_id' => 'id',
                        'monto' => 'dinero!', 'moneda' => 'opcion:CRC|USD!', 'tc' => 'num', 'forma_pago' => 'texto:30',
                        'nota' => 'largo', 'recurrente_id' => 'id', 'anual_id' => 'id', 'proyecto_id' => 'id',
                        'lote_id' => 'id', 'recibo_id' => 'id'],
    'ingresos'      => ['fecha' => 'fecha!', 'descripcion' => 'texto:160', 'persona_id' => 'id', 'monto' => 'dinero!',
                        'moneda' => 'opcion:CRC|USD!', 'tc' => 'num', 'plan_id' => 'id', 'nota' => 'largo'],
    'ingresos_plan' => ['nombre' => 'texto:120!', 'persona_id' => 'id', 'moneda' => 'opcion:CRC|USD!', 'monto' => 'dinero',
                        'meses' => 'json', 'orden' => 'entero', 'activo' => 'bool'],
    'recurrentes'   => ['descripcion' => 'texto:160!', 'categoria_id' => 'id', 'persona_id' => 'id', 'monto' => 'dinero',
                        'moneda' => 'opcion:CRC|USD!', 'dia' => 'entero', 'forma_pago' => 'texto:30', 'activo' => 'bool',
                        'desde' => 'mes', 'hasta' => 'mes'],
    'anuales'       => ['concepto' => 'texto:160!', 'persona_id' => 'id', 'meses' => 'json', 'orden' => 'entero'],
    'proyectos'     => ['nombre' => 'texto:120!', 'prioridad' => 'opcion:Alta|Media|Baja', 'monto' => 'dinero', 'mes' => 'mes',
                        'apartado' => 'dinero', 'orden' => 'entero'],
    'retiros'       => ['fecha' => 'fecha!', 'categoria_id' => 'id!', 'monto' => 'dinero!', 'motivo' => 'texto:200', 'persona_id' => 'id'],
    'habitos'       => ['aparto' => 'json', 'reunion' => 'bool', 'decision' => 'texto:300', 'sin_gasto' => 'json', 'respuestas' => 'json'],
    'mesadas'       => ['persona_id' => 'id!', 'nombre' => 'texto:60', 'desde' => 'fecha!', 'monto' => 'dinero',
                        'gastar' => 'dinero', 'ahorrar' => 'dinero', 'compartir' => 'dinero'],
    'mesada_movs'   => ['persona_id' => 'id!', 'mesada_id' => 'id!', 'fecha' => 'fecha!', 'descripcion' => 'texto:160',
                        'rubro' => 'opcion:gastar|ahorrar|compartir!', 'monto' => 'dinero!'],
    'mesada_metas'  => ['persona_id' => 'id!', 'nombre' => 'texto:120!', 'costo' => 'dinero', 'ahorrado' => 'dinero', 'lograda' => 'bool'],
];
/* Lo que puede escribir quien entra con el rol "joven": solo lo que lleva su propia persona_id. */
const TABLAS_JOVEN = ['mesadas', 'mesada_movs', 'mesada_metas'];

class DatoInvalido extends Exception {}

function tipo_partes(string $tipo): array {
    $req = str_ends_with($tipo, '!');
    [$base, $arg] = array_pad(explode(':', rtrim($tipo, '!'), 2), 2, null);
    return [$base, $arg, $req];
}

function tipo_sql(string $tipo): string {
    [$base, $arg] = tipo_partes($tipo);
    return match ($base) {
        'id' => 'VARCHAR(40)', 'mes' => 'CHAR(7)', 'fecha' => 'DATE', 'dinero' => 'DECIMAL(14,2)', 'num' => 'DECIMAL(14,6)',
        'entero' => 'INT', 'bool' => 'TINYINT(1)', 'texto' => "VARCHAR($arg)", 'opcion' => 'VARCHAR(20)',
        'largo' => 'TEXT', 'json' => 'MEDIUMTEXT',
    };
}

function id_valido(mixed $id): bool { return is_string($id) && preg_match('/^[A-Za-z0-9_-]{1,40}$/D', $id) === 1; }

/** Deja el valor listo para MySQL o lanza DatoInvalido. */
function validar(string $campo, string $tipo, mixed $v): mixed {
    [$base, $arg, $req] = tipo_partes($tipo);
    if ($v === null || $v === '') {
        if ($req) { throw new DatoInvalido("Falta el campo $campo"); }
        return null;
    }
    $mal = fn() => throw new DatoInvalido("El campo $campo no es válido");
    switch ($base) {
        case 'id': return id_valido($v) ? $v : $mal();
        case 'mes': return is_string($v) && preg_match('/^\d{4}-(0[1-9]|1[0-2])$/D', $v) ? $v : $mal();
        case 'fecha':
            return is_string($v) && preg_match('/^(\d{4})-(\d\d)-(\d\d)$/D', $v, $m)
                && checkdate((int)$m[2], (int)$m[3], (int)$m[1]) && $m[1] >= '1900' ? $v : $mal();
        case 'dinero': case 'num':
            if (!is_int($v) && !is_float($v) && !(is_string($v) && is_numeric($v))) { $mal(); }
            $n = (float)$v;
            if (!is_finite($n) || abs($n) >= ($base === 'num' ? 1e7 : 1e11)) { $mal(); }
            return number_format($n, $base === 'num' ? 6 : 2, '.', '');
        case 'entero':
            if (!is_numeric($v) || abs((float)$v) > 2e9) { $mal(); }
            return (int)$v;
        case 'bool': return $v ? 1 : 0;
        case 'opcion': return in_array($v, explode('|', $arg), true) ? $v : $mal();
        case 'texto': case 'largo':
            if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) { $mal(); }
            return mb_substr($v, 0, $base === 'texto' ? (int)$arg : 5000);
        case 'json':
            $j = json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            return $j !== false && strlen($j) <= 200000 ? $j : $mal();
    }
    $mal();
}

/** De MySQL a lo que recibe la página. */
function presentar(string $tabla, array $fila): array {
    $r = ['id' => $fila['id'], 'rev' => (int)$fila['rev'], 'borrado' => (int)$fila['borrado'],
          'editado' => (int)$fila['editado'], 'editado_por' => $fila['editado_por']];
    foreach (TABLAS[$tabla] as $campo => $tipo) {
        $v = $fila[$campo];
        [$base] = tipo_partes($tipo);
        $r[$campo] = $v === null ? null : match ($base) {
            'dinero', 'num' => (float)$v, 'entero', 'bool' => (int)$v, 'json' => json_decode($v, true), default => $v,
        };
    }
    return $r;
}

/** Crea lo que falte: tablas nuevas y columnas nuevas. Nunca borra ni cambia lo que ya existe. */
function preparar_tablas(PDO $bd): array {
    $hecho = [];
    $motor = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    foreach (TABLAS as $tabla => $campos) {
        $existe = $bd->query("SHOW TABLES LIKE " . $bd->quote($tabla))->fetch();
        if (!$existe) {
            $cols = ['id VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY', 'rev BIGINT NOT NULL', 'borrado TINYINT(1) NOT NULL DEFAULT 0',
                     'editado BIGINT NOT NULL', 'editado_por VARCHAR(40) NULL'];
            foreach ($campos as $c => $t) { $cols[] = "`$c` " . tipo_sql($t) . ' NULL'; }
            $cols[] = 'KEY k_rev (rev)';
            if (isset($campos['fecha'])) { $cols[] = 'KEY k_fecha (fecha)'; }
            $bd->exec("CREATE TABLE `$tabla` (" . implode(', ', $cols) . ") $motor");
            $hecho[] = "tabla $tabla";
            continue;
        }
        $hay = $bd->query("SHOW COLUMNS FROM `$tabla`")->fetchAll(PDO::FETCH_COLUMN);
        foreach ($campos as $c => $t) {
            if (!in_array($c, $hay, true)) {
                $bd->exec("ALTER TABLE `$tabla` ADD `$c` " . tipo_sql($t) . ' NULL');
                $hecho[] = "columna $tabla.$c";
            }
        }
    }
    $bd->exec("CREATE TABLE IF NOT EXISTS sistema (clave VARCHAR(40) PRIMARY KEY, valor VARCHAR(100) NOT NULL) $motor");
    $bd->exec("CREATE TABLE IF NOT EXISTS usuarios (id INT AUTO_INCREMENT PRIMARY KEY, usuario VARCHAR(60) NOT NULL UNIQUE,
        clave VARCHAR(255) NOT NULL, rol VARCHAR(10) NOT NULL, persona_id VARCHAR(40) NULL, activo TINYINT(1) NOT NULL DEFAULT 1,
        creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) $motor");
    $bd->exec("CREATE TABLE IF NOT EXISTS sesiones (token CHAR(64) PRIMARY KEY, usuario_id INT NOT NULL, equipo VARCHAR(200) NULL,
        creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, usada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, KEY k_usuario (usuario_id)) $motor");
    $bd->exec("CREATE TABLE IF NOT EXISTS intentos (llave CHAR(64) PRIMARY KEY, fallos INT NOT NULL, desde DATETIME NOT NULL) $motor");
    $bd->exec("INSERT IGNORE INTO sistema VALUES ('contador', '0'), ('instancia', " . $bd->quote(bin2hex(random_bytes(8))) . ")");
    return $hecho;
}
