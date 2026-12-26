<?php
declare(strict_types=1);
/* Pone una clave nueva a quien la olvidó y cierra sus sesiones. Uso: sudo -u www-data php bin/clave.php USUARIO */
if (PHP_SAPI !== 'cli') { exit; }
require dirname(__DIR__) . '/src/nucleo.php';
$id = consulta('SELECT id FROM usuarios WHERE usuario = ?', [$argv[1] ?? ''])->fetchColumn();
if (!$id) { fwrite(STDERR, "No existe ese usuario. Uso: php bin/clave.php USUARIO\n"); exit(1); }
$clave = substr(strtr(base64_encode(random_bytes(12)), '+/', 'xy'), 0, 14);
consulta('UPDATE usuarios SET clave = ?, activo = 1 WHERE id = ?', [password_hash($clave, PASSWORD_DEFAULT), $id]);
consulta('DELETE FROM sesiones WHERE usuario_id = ?', [$id]);
echo "Clave nueva: $clave\nCámbiela al entrar, en Más > Ajustes.\n";
