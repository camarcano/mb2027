#!/usr/bin/env bash
# Instala o actualiza la aplicación en Ubuntu con Apache, MySQL o MariaDB y PHP 8.1 o más nuevo.
# Se corre desde la carpeta app:   sudo bash instalar.sh gastos.midominio.com
# Para actualizar, el mismo comando: conserva la base, config.php y los recibos.
set -euo pipefail
cd "$(dirname "$0")"

DOMINIO="${1:-}"
DESTINO="${DESTINO:-/var/www/mb2027}"
BASE="${BASE:-mb2027}"
[[ $EUID -eq 0 ]] || { echo "Hay que correrlo con sudo."; exit 1; }
[[ "$DOMINIO" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "Uso: sudo bash instalar.sh gastos.midominio.com"; exit 1; }
[[ "$DESTINO" == /*/* && "$BASE" =~ ^[a-z0-9_]+$ ]] || { echo "DESTINO o BASE no son válidos."; exit 1; }

command -v php >/dev/null || { echo "No está PHP. Instale el grupo LAMP: apt install apache2 mariadb-server php libapache2-mod-php php-mysql php-mbstring"; exit 1; }
php -r 'exit(PHP_VERSION_ID >= 80100 ? 0 : 1);' || { echo "Se necesita PHP 8.1 o más nuevo."; exit 1; }
for m in pdo_mysql mbstring; do
  php -m | grep -qix "$m" || { echo "Falta la extensión $m: apt install php-mysql php-mbstring"; exit 1; }
done
MYSQL="$(command -v mariadb || command -v mysql)" || { echo "No está MySQL ni MariaDB."; exit 1; }

echo "Copiando a $DESTINO"
mkdir -p "$DESTINO"
for c in public src bin; do rm -rf "${DESTINO:?}/$c"; cp -r "$c" "$DESTINO/$c"; done
cp semilla.json "$DESTINO/"
mkdir -p "$DESTINO/datos/recibos" "$DESTINO/datos/respaldos"

if [[ ! -f "$DESTINO/config.php" ]]; then
  echo "Creando la base $BASE"
  CLAVE_BD="$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  "$MYSQL" <<SQL
CREATE DATABASE IF NOT EXISTS \`$BASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$BASE'@'localhost' IDENTIFIED BY '$CLAVE_BD';
ALTER USER '$BASE'@'localhost' IDENTIFIED BY '$CLAVE_BD';
GRANT ALL PRIVILEGES ON \`$BASE\`.* TO '$BASE'@'localhost';
SQL
  SOCKET="$("$MYSQL" -N -e 'SELECT @@socket')"
  sed -e "s#unix_socket=[^;]*;dbname=[^;]*#unix_socket=$SOCKET;dbname=$BASE#" -e "s#'mb2027',#'$BASE',#" -e "s#CAMBIAR#$CLAVE_BD#" config.ejemplo.php > "$DESTINO/config.php"
fi

chown -R root:www-data "$DESTINO"
find "$DESTINO" -type d -exec chmod 750 {} +
find "$DESTINO" -type f -exec chmod 640 {} +
chown -R www-data:www-data "$DESTINO/datos/recibos"
chown root:root "$DESTINO/datos/respaldos"; chmod 700 "$DESTINO/datos/respaldos"

php "$DESTINO/bin/instalar.php"

SITIO=/etc/apache2/sites-available/mb2027.conf
if [[ ! -f "$SITIO" ]]; then
  cat > "$SITIO" <<CONF
<VirtualHost *:80>
    ServerName $DOMINIO
    DocumentRoot $DESTINO/public
    <Directory $DESTINO/public>
        AllowOverride All
        Require all granted
    </Directory>
    ErrorLog \${APACHE_LOG_DIR}/mb2027-error.log
    CustomLog \${APACHE_LOG_DIR}/mb2027-access.log combined
</VirtualHost>
CONF
fi
a2enmod -q headers deflate >/dev/null
a2ensite -q mb2027 >/dev/null
apache2ctl configtest
systemctl reload apache2 || service apache2 reload

cat > /etc/cron.d/mb2027 <<CRON
# Respaldo de cada noche del presupuesto familiar
17 3 * * * root bash $DESTINO/bin/respaldar.sh >/dev/null
CRON

echo
echo "Listo: http://$DOMINIO"
echo "Falta el certificado, sin el que Chrome no deja instalarla ni abrirla sin conexión:"
echo "    apt install certbot python3-certbot-apache && certbot --apache -d $DOMINIO --redirect"
