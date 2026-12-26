#!/usr/bin/env bash
# Guarda la base y los recibos en datos/respaldos y conserva los últimos 30 días. Lo corre root cada noche.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
BASE="$(php -r '$c = require "config.php"; preg_match("/dbname=([^;]+)/", $c["bd_dsn"], $m); echo $m[1];')"
VOLCAR="$(command -v mariadb-dump || command -v mysqldump)"
HOY="$(date +%F)"
"$VOLCAR" --single-transaction --default-character-set=utf8mb4 "$BASE" | gzip > "datos/respaldos/base-$HOY.sql.gz.tmp"
mv "datos/respaldos/base-$HOY.sql.gz.tmp" "datos/respaldos/base-$HOY.sql.gz"
tar -czf "datos/respaldos/recibos-$HOY.tar.gz" -C datos recibos
find datos/respaldos -name '*.gz' -mtime +30 -delete
echo "Respaldo de $HOY guardado en $PWD/datos/respaldos"
