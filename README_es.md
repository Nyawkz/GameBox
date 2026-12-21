# GameBox

**GameBox** es una plataforma de juegos abierta para ejecutar, crear y compartir juegos de navegador.

## Estado actual

El proyecto se encuentra en una fase inicial de desarrollo. El repositorio incluye actualmente una página de inicio adaptable con registro e inicio de sesión mediante correo electrónico y contraseña a través de Supabase Auth. El acceso con Google y GitHub aparece como en desarrollo y todavía no está activo.

## Funciones iniciales

- Registro e inicio de sesión con correo electrónico y contraseña.
- Sesión de usuario persistente y renovación del token.
- Temas claro y oscuro: el tema inicial sigue la preferencia del dispositivo y se recuerda la selección manual.
- Diseño adaptable a móviles y ordenadores.
- Compatibilidad PWA básica y caché sin conexión de la estructura de la aplicación.
- Publicación en GitHub Pages mediante GitHub Actions.

## Tecnologías

HTML, CSS, JavaScript (módulos ES), API REST de Supabase Auth, GitHub Pages y GitHub Actions.

## Ejecución local

Se requiere Node.js 20 o posterior.

```bash
npm ci
npm run check
npm run build
```

El sitio estático se genera en `dist/`.

## Configuración de Supabase

1. Crea un proyecto de Supabase para GameBox.
2. Copia el Project URL y la clave pública publishable key (o una clave anon compatible).
3. Configura `SUPABASE_URL` y `SUPABASE_ANON_KEY` en `src/config.js`.
4. Activa el proveedor Email en Authentication y configura las URL de redirección adecuadas para GitHub Pages.
5. Nunca incluyas una clave `service_role` ni una clave secreta en el código del cliente. La clave pública está diseñada para usarse en el navegador; el acceso a los datos también debe protegerse mediante políticas RLS.

El registro y el inicio de sesión permanecen desactivados mientras `src/config.js` contenga valores de ejemplo.

## Publicación en GitHub Pages

Abre **Settings → Pages** en el repositorio y selecciona **GitHub Actions** como origen de publicación. El workflow `.github/workflows/deploy.yml` compila el sitio y publica `dist/` con cada push a `main`.

Tras una publicación correcta: https://nyawkz.github.io/GameBox/

Consulta el [README.md](README.md) de la raíz para acceder a todas las traducciones.
