# Aplicación del presupuesto familiar

Para anotar cada gasto desde el teléfono y ver, en el momento, cuánto queda. Es la compañera del libro de Excel: usa las mismas categorías, la misma parte de cada quien, las mismas metas y las mismas cinco etapas.

Funciona en Chrome para Android (y en cualquier navegador reciente), se instala como una aplicación más, abre sin conexión y sincroniza a los cuatro. No usa servicios externos ni librerías.

## Probarla ya, sin servidor

```
python app/herramientas/construir_demo.py
```

Deja `app/prueba.html`: un solo archivo con una familia inventada. Lo que se anote ahí queda solo en ese navegador.

## Instalarla en el servidor

Requisitos: Ubuntu 22.04 o más nuevo con Apache, MySQL 8 o MariaDB 10.6, PHP 8.1 o más nuevo, y un dominio o subdominio que apunte al servidor.

```
sudo apt install apache2 mariadb-server php libapache2-mod-php php-mysql php-mbstring
cd mb2027/app
sudo bash instalar.sh gastos.midominio.com
sudo apt install certbot python3-certbot-apache
sudo certbot --apache -d gastos.midominio.com --redirect
```

El instalador copia la aplicación a `/var/www/mb2027`, crea la base y su usuario, carga el presupuesto de 2027, pide el usuario y la clave de quien coordina, configura Apache y deja un respaldo cada noche. Si se va la conexión a medio camino, se puede correr otra vez.

**El certificado (https) es necesario**: sin él Chrome no la instala ni la abre sin conexión, y las claves viajarían a la vista.

Después, en el teléfono: abrir la dirección en Chrome, entrar, y en **Más > Ajustes** tocar *Instalar en el teléfono* (o en el menú de Chrome, *Agregar a la pantalla principal*). Los demás usuarios se crean en **Más > Ajustes > Usuarios**.

### Actualizar

Bajar los cambios y correr el mismo comando. Conserva la base, `config.php` y los recibos; si hay columnas nuevas, las agrega.

### Respaldos

Quedan en `/var/www/mb2027/datos/respaldos`, 30 días. Conviene copiarlos fuera del servidor. Para recuperar uno:

```
cd /var/www/mb2027
sudo sh -c 'gunzip -c datos/respaldos/base-AAAA-MM-DD.sql.gz | mariadb mb2027'
sudo tar -xzf datos/respaldos/recibos-AAAA-MM-DD.tar.gz -C datos
```

### Si alguien olvida la clave

```
sudo php /var/www/mb2027/bin/clave.php USUARIO
```

## Qué hace

- **Anotar en segundos**: teclado con sumas y restas, categorías más usadas primero, y una casilla que entiende "super 25 mil ayer con tarjeta". Colones o dólares, foto del recibo, un gasto dividido en varias categorías o entre los dos adultos, y gastos que se repiten.
- **Hoy**: cuánto queda para gastar hoy, la tira del mes, lo que falta pagar, los gastos anuales que se acercan y los días sin anotar.
- **Presupuesto**: de la casa o de cada adulto; plan contra real, con cambios desde un mes o solo por un mes.
- **Apartar**: el día de pago, cada parte a su lugar en un toque.
- **Plan**: las cinco etapas, el fondo de emergencia con sus retiros, el reparto y los proyectos.
- **Gastos anuales, ingresos, hábitos con su racha, reunión de 20 minutos con reloj, mesadas e informes.**
- **Registro**: buscar en todo, filtrar, recuperar lo borrado.
- **Con el libro**: copiar los gastos con las ocho columnas del registro de Excel y pegarlos ahí, o traerlos del libro.

## Cómo está hecha

| Archivo | Qué es |
|---|---|
| `public/` | Lo único que Apache muestra: la página, `api.php`, el trabajador de servicio y los íconos. |
| `public/js/calculo.js` | Las cuentas. Son las de `construir_presupuesto.py` y no tocan la pantalla. |
| `public/js/almacen.js` | Los datos en el teléfono (IndexedDB), la cola de cambios y la sincronización. |
| `public/js/interfaz.js`, `anotar.js`, `vistas*.js`, `app.js` | La pantalla. |
| `src/esquema.php` | Las tablas: de esta definición salen MySQL y la validación. Para agregar un campo, se agrega aquí y se corre `bin/instalar.php`. |
| `src/nucleo.php` | Sesiones, freno a los intentos de entrada y sincronización. |
| `semilla.json` | El presupuesto inicial. Lo escribe `herramientas/exportar_semilla.py`; no se edita. Solo se usa con la base vacía. |

Todo cambio se guarda primero en el teléfono y va al servidor con un código propio, así que repetir un envío no duplica nada. Si dos personas cambian la misma línea, queda el cambio más reciente.

Tres tipos de usuario: quien coordina (todo, más los usuarios), adulto (anota y cambia el plan) y joven (ve todo, y anota en su mesada). El servidor lo hace cumplir, no solo la pantalla.

### Diferencias con el libro

- La racha de Hábitos cuenta los cuatro hábitos, incluida la reunión.
- Un día sin gastos se puede marcar, para que cuente como anotado.
- Un ingreso anotado que no estaba previsto se suma al dinero para repartir de su mes.
- Lo pagado con el fondo de gastos anuales no cuenta otra vez en el mes.
- El porcentaje de reparto que vale es el de la etapa actual, también al mirar meses anteriores (igual que en el libro).

## Pruebas

```
python app/herramientas/exportar_semilla.py     # si cambiaron las cifras del generador
node app/pruebas/prueba_calculo.js              # la aplicación calcula lo mismo que el libro
python3 app/pruebas/prueba_servidor.py URL USUARIO CLAVE    # solo en una instalación de prueba
python3 app/pruebas/prueba_app.py URL USUARIO CLAVE         # solo en una instalación de prueba; usa playwright y Chrome
```

Las cuatro deben terminar en "todo correcto" (la primera solo escribe los archivos). La letra de los títulos es Bricolage Grotesque, con licencia OFL (`public/fuentes/LICENCIA-OFL.txt`).
