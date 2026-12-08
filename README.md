# Pixaco Software Studio (`pixaco.dev`)

Sitio web corporativo, plataforma de captación técnica y Backoffice privada de leads (`/admin`) construida con **React + Vite (pre-renderizado estático SEO/GEO)** y backend unificado en **Node.js + Express + MariaDB**.

---

## Desarrollo local

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Configura las variables `MYSQL_*` en `.env` y luego inicia el servidor de desarrollo (puerto `3000`):
   ```bash
   npm run dev
   ```
3. Verificación de tipos y compilación:
   ```bash
   npm run lint
   npm run build
   ```

---

## Variables de entorno

La aplicación requiere conexión a MariaDB. Configura estas variables en `.env` localmente o en el panel de Node.js del hosting:

| Variable | Uso | Ejemplo |
| :--- | :--- | :--- |
| `MYSQL_HOST` | Host de MariaDB | `127.0.0.1` |
| `MYSQL_PORT` | Puerto de MariaDB | `3306` |
| `MYSQL_DATABASE` | Nombre de la base de datos | `pixaco` |
| `MYSQL_USER` | Usuario de la base de datos | `pixaco_user` |
| `MYSQL_PASSWORD` | Contraseña de la base de datos *(opcional si tu MySQL local no tiene)* | `********` |
| `NODE_ENV` | Modo de ejecución en servidor | `production` |
| `ADMIN_PASSCODE` | Contraseña fija para `/admin` *(si no se define, se configura la primera vez desde la UI de `/admin`)* | `mi-clave-segura` |
| `MAIL_NOTIFY_TO` | Correo receptor de avisos de nuevos leads | `ingenieria@pixaco.dev` |
| `SMTP_HOST` | Servidor SMTP *(por defecto `mail.privateemail.com`)* | `mail.privateemail.com` |
| `SMTP_PORT` | Puerto SMTP *(por defecto `465` SSL)* | `465` |
| `SMTP_USER` | Buzón emisor (Namecheap Private Email) | `ingenieria@pixaco.dev` |
| `SMTP_PASS` | Contraseña del buzón SMTP | `********` |
| `SMTP_FROM` | Remitente visible en los correos | `Pixaco Ingeniería <ingenieria@pixaco.dev>` |

Puedes usar `.env.example` como referencia, completando las credenciales de MariaDB para tu entorno.

---

## Despliegue manual en Namecheap Shared Hosting (cPanel)

### Requisito previo
En **cPanel → Setup Node.js App**, selecciona una versión compatible de Node.js (se recomienda **Node.js 22.x o superior**).

### 1. Compilar el proyecto en tu máquina local
Antes de empaquetar, genera el frontend pre-renderizado (`dist/`) y el servidor en formato ESM (`server/server.js`):

```bash
npm run build
```

### 2. Preparar el archivo `.zip`
Comprime el contenido del proyecto **excluyendo** estas carpetas para no subir archivos innecesarios ni sobrescribir tus datos en producción:

- ❌ Excluir `node_modules/`
- ❌ Excluir `.git/`
- ❌ Excluir `data/` *(contiene la base SQLite local antigua; producción usa MariaDB)*
- ❌ Excluir `.env` *(si lo usas localmente)*

Asegúrate de **sí incluir**: `dist/`, `server/server.js`, `public/`, `package.json` y `package-lock.json` (si existe).

### 3. Configurar la aplicación en cPanel (primera vez)
1. En **cPanel → Setup Node.js App → Create Application**:
   - **Node.js version:** `22.x`
   - **Application mode:** `Production`
   - **Application root:** `pixaco-app` *(carpeta fuera de `public_html`)*
   - **Application URL:** `pixaco.dev`
   - **Application startup file:** `server/server.js`
2. En **Environment variables**, agrega `NODE_ENV=production` y las variables `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE` y `MYSQL_USER` (más `MYSQL_PASSWORD` si tu base tiene contraseña). Configura también, si aplica, `ADMIN_PASSCODE`, `MAIL_NOTIFY_TO`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`.
3. Guarda la aplicación.

### 4. Subir archivos y arrancar / actualizar
1. Entra a **cPanel → File Manager**, navega a `/home/TU_USUARIO/pixaco-app`, sube tu `.zip` y haz clic en **Extract** *(esto sobrescribe el código compilado sin tocar tu carpeta `data/`)*.
2. Regresa a **cPanel → Setup Node.js App** y abre tu aplicación:
   - Haz clic en **Run NPM Install** *(obligatorio la primera vez y cada vez que cambies dependencias en `package.json`)*.
   - Haz clic en **Restart**.

### 5. Verificación posterior
- Abre `https://pixaco.dev` y envía una solicitud de prueba en `/contacto`.
- Entra a `https://pixaco.dev/admin` (o desde el enlace **BACKOFFICE** al pie del sitio) para establecer tu contraseña inicial (si no definiste `ADMIN_PASSCODE`) y confirmar que el lead quedó guardado.
