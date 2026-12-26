<?php
declare(strict_types=1);
/* Prepara la base: crea lo que falte, pone el presupuesto inicial y el primer usuario.
   Se puede correr otra vez para actualizar: nunca borra datos.
   Uso: php bin/instalar.php [--sin-semilla] [--usuario=NOMBRE] [--persona=per-...]
   La clave se pide en pantalla, o se toma de la variable MB_CLAVE. */
if (PHP_SAPI !== 'cli') { exit; }
require dirname(__DIR__) . '/src/nucleo.php';

$op = getopt('', ['sin-semilla', 'usuario:', 'persona:']);
$hecho = preparar_tablas(bd());
echo $hecho ? 'Creado: ' . implode(', ', $hecho) . "\n" : "Las tablas ya estaban al día.\n";

$vacia = !bd()->query('SELECT 1 FROM categorias LIMIT 1')->fetch() && !bd()->query('SELECT 1 FROM personas LIMIT 1')->fetch();
if ($vacia && !isset($op['sin-semilla'])) {
    $semilla = json_decode(file_get_contents(dirname(__DIR__) . '/semilla.json'), true, 512, JSON_THROW_ON_ERROR);
    $cambios = [];
    foreach ($semilla as $tabla => $filas) {
        foreach ($filas as $f) { $cambios[] = ['t' => $tabla, 'id' => $f['id'], 'base' => 0, 'd' => $f + ['editado' => 1]]; }
    }
    $r = sincronizar($cambios, 0, ['rol' => 'admin', 'persona_id' => null, 'usuario' => 'instalador']);
    if ($r['rechazados']) { fwrite(STDERR, 'No se pudo guardar: ' . json_encode($r['rechazados'], JSON_UNESCAPED_UNICODE) . "\n"); exit(1); }
    echo 'Presupuesto inicial guardado (' . count($cambios) . " líneas).\n";
}

if (!bd()->query('SELECT 1 FROM usuarios LIMIT 1')->fetch()) {
    $nombre = $op['usuario'] ?? trim((string)readline('Usuario de quien coordina: '));
    $clave = getenv('MB_CLAVE') ?: '';
    if ($clave === '') {
        echo 'Clave (mínimo 8 caracteres): ';
        shell_exec('stty -echo'); $clave = rtrim((string)fgets(STDIN), "\r\n"); shell_exec('stty echo');
        echo "\n";
    }
    if (!preg_match('/^[\p{L}\p{N}._@-]{2,60}$/Du', $nombre) || mb_strlen($clave) < 8 || strlen($clave) > 72) {
        fwrite(STDERR, "El usuario lleva letras o números sin espacios, y la clave entre 8 y 72 caracteres. Corra el instalador otra vez.\n");
        exit(1);
    }
    $persona = $op['persona'] ?? (bd()->query("SELECT id FROM personas WHERE rol = 'adulto' AND borrado = 0 ORDER BY orden LIMIT 1")->fetchColumn() ?: null);
    consulta("INSERT INTO usuarios (usuario, clave, rol, persona_id) VALUES (?, ?, 'admin', ?)", [$nombre, password_hash($clave, PASSWORD_DEFAULT), $persona]);
    echo "Usuario $nombre creado. Los demás se crean desde la aplicación, en Más > Ajustes > Usuarios.\n";
}
echo "Listo.\n";
