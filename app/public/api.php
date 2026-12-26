<?php
declare(strict_types=1);
/* Única puerta de la aplicación al servidor: api.php?r=accion */
ini_set('display_errors', '0');
require dirname(__DIR__) . '/src/nucleo.php';

const FOTOS = ['image/jpeg', 'image/png', 'image/webp'];

function ruta_recibo(mixed $id): string {
    if (!id_valido($id)) { fallar('Recibo no válido'); }
    return config()['recibos'] . '/' . $id;
}
function datos_usuario(array $u): array {
    return ['usuario' => $u['usuario'], 'rol' => $u['rol'], 'persona_id' => $u['persona_id']];
}

try {
    $r = $_GET['r'] ?? '';
    $metodo = $_SERVER['REQUEST_METHOD'];
    // Las escrituras traen un encabezado propio: otro sitio no puede enviarlo sin permiso del navegador.
    if ($metodo === 'POST' && ($_SERVER['HTTP_X_MB'] ?? '') !== '1') { fallar('Pedido no permitido', 403); }
    if (!in_array($metodo, ['GET', 'POST'], true)) { fallar('Pedido no permitido', 405); }

    switch ("$metodo $r") {
        case 'GET estado':
            $u = usuario_actual();
            responder(['usuario' => $u ? datos_usuario($u) : null]);

        case 'POST entrar':
            $c = cuerpo(10_000);
            $nombre = is_string($c['usuario'] ?? null) ? trim($c['usuario']) : '';
            $clave = is_string($c['clave'] ?? null) ? $c['clave'] : '';
            frenar_intentos($nombre);
            $u = consulta('SELECT * FROM usuarios WHERE usuario = ? AND activo = 1', [$nombre])->fetch();
            // Se comprueba siempre contra algún hash, para que el tiempo no diga si el usuario existe
            $hash = $u ? $u['clave'] : '$2y$10$70CLxWF/sJqtsVGzmQefH.lMS3dW8l8VmTB8zRsVVsxK2MmQ1lo9O';
            if (!password_verify($clave, $hash) || !$u) {
                anotar_fallo($nombre);
                fallar('El usuario o la clave no coinciden', 401);
            }
            if (password_needs_rehash($u['clave'], PASSWORD_DEFAULT)) {
                consulta('UPDATE usuarios SET clave = ? WHERE id = ?', [password_hash($clave, PASSWORD_DEFAULT), $u['id']]);
            }
            consulta('DELETE FROM intentos WHERE llave = ? OR desde < NOW() - INTERVAL 1 DAY', [llaves_intento($nombre)[0][0]]);
            consulta('DELETE FROM sesiones WHERE usada < NOW() - INTERVAL ' . (int)config()['dias_sesion'] . ' DAY');
            abrir_sesion((int)$u['id']);
            responder(['usuario' => datos_usuario($u)]);

        case 'POST salir':
            if ($t = sesion_token()) { consulta('DELETE FROM sesiones WHERE token = ?', [$t]); }
            poner_galleta('', 1);
            responder(['ok' => true]);

        case 'POST clave':
            $u = exigir_usuario();
            $c = cuerpo(10_000);
            frenar_intentos($u['usuario']);
            $actual = consulta('SELECT clave FROM usuarios WHERE id = ?', [$u['id']])->fetchColumn();
            if (!is_string($c['actual'] ?? null) || !password_verify($c['actual'], $actual)) {
                anotar_fallo($u['usuario']);
                fallar('La clave actual no coincide', 403);
            }
            consulta('UPDATE usuarios SET clave = ? WHERE id = ?', [password_hash(clave_aceptable($c['nueva'] ?? null), PASSWORD_DEFAULT), $u['id']]);
            consulta('DELETE FROM sesiones WHERE usuario_id = ? AND token <> ?', [$u['id'], sesion_token()]);
            responder(['ok' => true]);

        case 'POST sync':
            $u = exigir_usuario();
            $c = cuerpo();
            $cambios = $c['cambios'] ?? [];
            if (!is_array($cambios) || count($cambios) > 500) { fallar('Son demasiados cambios en un solo envío', 413); }
            responder(sincronizar($cambios, max(0, (int)($c['desde'] ?? 0)), $u) + ['usuario' => datos_usuario($u)]);

        case 'POST recibo':
            $u = exigir_usuario();
            if ($u['rol'] === 'joven') { fallar('Con este usuario se anota solo en su mesada', 403); }
            $ruta = ruta_recibo($_GET['id'] ?? null);
            $tope = 6_000_000;
            $foto = file_get_contents('php://input', false, null, 0, $tope + 1);
            if (strlen($foto) > $tope) { fallar('La foto pesa demasiado', 413); }
            $tam = @getimagesizefromstring($foto);
            if (!$tam || !in_array($tam['mime'], FOTOS, true)) { fallar('El recibo debe ser una foto', 415); }
            // Una foto guardada no se reemplaza: cada recibo nuevo lleva su propio código
            if (!is_file($ruta) && (file_put_contents("$ruta.tmp", $foto) === false || !rename("$ruta.tmp", $ruta))) {
                throw new RuntimeException('No se pudo guardar el recibo');
            }
            responder(['ok' => true]);

        case 'GET recibo':
            exigir_usuario();
            $ruta = ruta_recibo($_GET['id'] ?? null);
            if (!is_file($ruta)) { fallar('Ese recibo todavía no ha llegado', 404); }
            $mime = getimagesize($ruta)['mime'] ?? '';
            if (!in_array($mime, FOTOS, true)) { fallar('Recibo no válido', 415); }
            header("Content-Type: $mime");
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: private, max-age=31536000, immutable');
            header('Content-Length: ' . filesize($ruta));
            readfile($ruta);
            exit;

        case 'GET usuarios':
            exigir_usuario(true);
            responder(['usuarios' => consulta('SELECT u.id, u.usuario, u.rol, u.persona_id, u.activo, MAX(s.usada) AS visto
                FROM usuarios u LEFT JOIN sesiones s ON s.usuario_id = u.id GROUP BY u.id ORDER BY u.id')->fetchAll()]);

        case 'POST usuario':
            $yo = exigir_usuario(true);
            $c = cuerpo(10_000);
            $id = (int)($c['id'] ?? 0);
            $nombre = is_string($c['usuario'] ?? null) ? trim($c['usuario']) : '';
            if (!preg_match('/^[\p{L}\p{N}._@-]{2,60}$/Du', $nombre)) { fallar('El usuario lleva entre 2 y 60 letras o números, sin espacios'); }
            $rol = in_array($c['rol'] ?? '', ['admin', 'adulto', 'joven'], true) ? $c['rol'] : fallar('Falta escoger el tipo de usuario');
            $persona = id_valido($c['persona_id'] ?? null) ? $c['persona_id'] : null;
            if ($rol === 'joven' && !$persona) { fallar('Falta escoger la persona'); }
            $activo = empty($c['activo']) ? 0 : 1;
            if ($id === (int)$yo['id'] && ($rol !== 'admin' || !$activo)) { fallar('No puede quitarse a usted la coordinación'); }
            $otro = consulta('SELECT id FROM usuarios WHERE usuario = ? AND id <> ?', [$nombre, $id])->fetch();
            if ($otro) { fallar('Ya hay alguien con ese usuario'); }
            if (!$id || ($c['clave'] ?? '') !== '') { $hash = password_hash(clave_aceptable($c['clave'] ?? null), PASSWORD_DEFAULT); }
            if ($id) {
                consulta('UPDATE usuarios SET usuario = ?, rol = ?, persona_id = ?, activo = ? WHERE id = ?', [$nombre, $rol, $persona, $activo, $id]);
                if (isset($hash)) {
                    consulta('UPDATE usuarios SET clave = ? WHERE id = ?', [$hash, $id]);
                    consulta('DELETE FROM sesiones WHERE usuario_id = ? AND token <> ?', [$id, sesion_token()]);
                }
            } else {
                consulta('INSERT INTO usuarios (usuario, clave, rol, persona_id, activo) VALUES (?, ?, ?, ?, ?)', [$nombre, $hash, $rol, $persona, $activo]);
            }
            responder(['ok' => true]);
    }
    fallar('Esa dirección no existe', 404);
} catch (Throwable $e) {
    error_log('mb2027: ' . $e);
    fallar('Algo falló en el servidor. El detalle quedó en el registro de errores de Apache.', 500);
}
