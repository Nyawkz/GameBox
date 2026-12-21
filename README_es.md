# GameBox

**GameBox** es una plataforma de juegos abierta de Sonara para descubrir, iniciar y compartir juegos de navegador.

## Estado del proyecto

GameBox está en una fase inicial de desarrollo. El repositorio incluye una interfaz adaptable con autenticación, un catálogo de conceptos de demostración y ajustes básicos del jugador.

## Funciones disponibles

- Registro con correo electrónico y contraseña, con verificación mediante código de un solo uso.
- Inicio de sesión con correo y contraseña.
- Inicio de sesión con Google mediante Neon Auth (credenciales OAuth compartidas de Neon).
- Restauración de sesiones.
- Página principal con perfil, sección de amigos, banner destacado y tarjetas de juegos.
- Edición del apodo y del avatar con sincronización de la cuenta; los ajustes de invitado siguen siendo locales.
- Catálogo con búsqueda y filtros por categoría.
- Biblioteca local de juegos favoritos.
- Temas claro y oscuro, con opción de seguir el sistema.
- Instalación como PWA y caché sin conexión básica.
- Interfaz adaptable con navegación vertical a la derecha.

## Funciones aún no disponibles

El catálogo ya incluye proyectos publicados: Chess Chaos, Chemistry Lab, NPC — Dummy Lab, Tech Business y Shelter Sonara. Algunas tarjetas pueden representar proyectos que todavía están en desarrollo. El estado en línea y los logros aún no están disponibles. La búsqueda de jugadores, las solicitudes de amistad y la lista de amigos ya funcionan. Los apodos y avatares son visibles para los jugadores conectados en las búsquedas; las direcciones de correo no se muestran. El apodo y el avatar de un usuario conectado se guardan en Neon Data API y están disponibles al iniciar sesión desde otro dispositivo. Los ajustes de invitado y la biblioteca de favoritos siguen guardándose localmente en el navegador.

El inicio de sesión con GitHub aún no está configurado. Para producción, se recomienda configurar credenciales OAuth propias de Google.

## Tecnologías

HTML, CSS, JavaScript (módulos ES), Neon Auth, Neon Data API, GitHub Pages, GitHub Actions y PWA.

## Ejecución local

Se requiere Node.js 20 o posterior.

```bash
npm ci
npm run check
npm run build
```

La versión estática se genera en `dist/`.

## Autenticación

GameBox utiliza Neon Auth. Su endpoint público está configurado en `src/config.js`. Nunca incluyas contraseñas de bases de datos, claves privadas ni secretos del servidor en el código del navegador.

La configuración de autenticación y los orígenes de redirección permitidos se administran en Neon Console. Localhost está permitido para desarrollo.

## Publicación

En **Settings → Pages**, selecciona **GitHub Actions** como fuente de publicación. El workflow `.github/workflows/deploy.yml` compila el sitio y publica `dist/` después de cada push a `main`.

Sitio web: https://nyawkz.github.io/GameBox/

## Estructura

- `index.html` — interfaz de la plataforma.
- `src/main.js` — lógica de la interfaz.
- `src/auth.js` — integración con Neon Auth.
- `src/config.js` — configuración pública de autenticación.
- `src/style.css` — estilos.
- `manifest.json` y `sw.js` — PWA y caché sin conexión.
- `scripts/build.mjs` — script de compilación.
- `.github/workflows/deploy.yml` — publicación.

Consulta el [README.md](README.md) principal para ver todas las traducciones.

## Proyectos publicados

- [Chess Chaos](https://nyawkz.github.io/chess-chaos/) — ajedrez con IA, Stockfish y partidas en línea.
- [Chemistry Lab](https://nyawkz.github.io/chemistry/) — laboratorio 3D interactivo.
- [NPC — Dummy Lab](https://nyawkz.github.io/npc/) — sandbox experimental con un NPC.
- [Tech Business](https://nyawkz.github.io/tech-buisness/) — simulador de una empresa tecnológica.
- [Shelter Sonara](https://nyawkz.github.io/bunker/) — generador de personajes y catástrofes para el juego de mesa Bunker.
