<?php
/* Copie este archivo como config.php (instalar.sh lo hace solo) y ponga los datos de la base. */
return [
    'bd_dsn'     => 'mysql:unix_socket=/run/mysqld/mysqld.sock;dbname=mb2027;charset=utf8mb4',
    'bd_usuario' => 'mb2027',
    'bd_clave'   => 'CAMBIAR',
    // Carpeta de las fotos de recibos. Debe quedar fuera de public/ y Apache (www-data) debe poder escribir en ella.
    'recibos'    => __DIR__ . '/datos/recibos',
    // Días que dura una sesión sin usarse
    'dias_sesion' => 90,
];
