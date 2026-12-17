# Mi primer Phaser

Sitio interactivo creado con Phaser y JavaScript, preparado para servirse como sitio estático.

## Ejecutar en local

Abre la carpeta del proyecto en VS Code y usa **Open with Live Server** sobre `index.html`.

Se necesita conexión a Internet para cargar Phaser desde jsDelivr. Las imágenes, el audio y el código del juego están en `src/`.

## Publicar con GitHub Pages

El flujo de GitHub Actions en `.github/workflows/pages.yml` publica el sitio automáticamente cada vez que se actualiza la rama `main`.

En GitHub, abre **Settings → Pages** y elige **GitHub Actions** como fuente de despliegue. Después, consulta la URL del sitio y el estado de la publicación en esa sección y en la pestaña **Actions**.
