# Pixaco Software Studio (`pixaco.dev`)

Sitio web corporativo, plataforma de captación técnica y Backoffice privada de leads (`/admin`) construida con **React + Vite (pre-renderizado estático SEO/GEO)** y backend unificado en **Node.js + Express + SQLite (`node:sqlite`)**.

---

## Desarrollo local

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Inicia el servidor de desarrollo (puerto `3000`):
   ```bash
   npm run dev
   ```
3. Verificación de tipos y compilación:
   ```bash
   npm run lint
   npm run build
   ```

---

## Variables de entorno (opcionales)

Ninguna variable es obligatoria para que el sitio y la Backoffice funcionen:

| Variable | Uso | Ejemplo |
| :--- | :--- | :--- |
| `NODE_ENV` | Modo de ejecución en servidor | `production` |
| `ADMIN_PASSCODE` | Contraseña fija para `/admin` *(si no se define, se configura la primera vez desde la UI de `/admin`)* | `mi-clave-segura` |
| `MAIL_NOTIFY_TO` | Correo receptor de avisos de nuevos leads | `ingenieria@pixaco.dev` |
| `SMTP_HOST` | Servidor SMTP *(por defecto `mail.privateemail.com`)* | `mail.privateemail.com` |
| `SMTP_PORT` | Puerto SMTP *(por defecto `465` SSL)* | `465` |
| `SMTP_USER` | Buzón emisor (Namecheap Private Email) | `ingenieria@pixaco.dev` |
| `SMTP_PASS` | Contraseña del buzón SMTP | `********` |
| `SMTP_FROM` | Remitente visible en los correos | `Pixaco Ingeniería <ingenieria@pixaco.dev>` |

Puedes usar `.env.example` como referencia si ejecutas con archivo `.env`, o cargar estas variables directamente en el panel de Node.js de tu hosting.

---

## Despliegue manual en Namecheap Shared Hosting (cPanel)

### Requisito previo
En **cPanel → Setup Node.js App**, confirma que tu servidor tiene disponible **Node.js 22.x** (necesario para el módulo nativo `node:sqlite` incluido desde Node 22).

### 1. Compilar el proyecto en tu máquina local
Antes de empaquetar, genera el frontend pre-renderizado (`dist/`) y compila el servidor a JavaScript (`dist-server/server.js`):

```bash
npm run build
npx esbuild server.ts --bundle --platform=node --format=esm --packages=external --outfile=dist-server/server.js
```

### 2. Preparar el archivo `.zip`
Comprime el contenido del proyecto **excluyendo** estas carpetas para no subir archivos innecesarios ni sobrescribir tus datos en producción:

- ❌ Excluir `node_modules/`
- ❌ Excluir `.git/`
- ❌ Excluir `data/` *(contiene `pixaco.db` con tus leads y notas en el servidor)*
- ❌ Excluir `.env` *(si lo usas localmente)*

Asegúrate de **sí incluir**: `dist/`, `dist-server/`, `public/`, `package.json` y `package-lock.json` (si existe).

### 3. Configurar la aplicación en cPanel (primera vez)
1. En **cPanel → Setup Node.js App → Create Application**:
   - **Node.js version:** `22.x`
   - **Application mode:** `Production`
   - **Application root:** `pixaco-app` *(carpeta fuera de `public_html`)*
   - **Application URL:** `pixaco.dev`
   - **Application startup file:** `dist-server/server.js`
2. En la sección **Environment variables** de esa misma pantalla agrega `NODE_ENV=production` y, si deseas avisos por correo o clave fija, `ADMIN_PASSCODE`, `MAIL_NOTIFY_TO`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`.
3. Guarda la aplicación.

### 4. Subir archivos y arrancar / actualizar
1. Entra a **cPanel → File Manager**, navega a `/home/TU_USUARIO/pixaco-app`, sube tu `.zip` y haz clic en **Extract** *(esto sobrescribe el código compilado sin tocar tu carpeta `data/`)*.
2. Regresa a **cPanel → Setup Node.js App** y abre tu aplicación:
   - Haz clic en **Run NPM Install** *(obligatorio la primera vez y cada vez que cambies dependencias en `package.json`)*.
   - Haz clic en **Restart**.

### 5. Verificación posterior
- Abre `https://pixaco.dev` y envía una solicitud de prueba en `/contacto`.
- Entra a `https://pixaco.dev/admin` (o desde el enlace **BACKOFFICE** al pie del sitio) para establecer tu contraseña inicial (si no definiste `ADMIN_PASSCODE`) y confirmar que el lead quedó guardado.
