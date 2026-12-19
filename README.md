# Pase clínico

**App en línea:** https://pato2720.github.io/App-m-dica/

App web para estudiar medicina clínica con tarjetas, animaciones, videos y preguntas. Es un prototipo educativo sin revisión médica: no sirve para decidir sobre pacientes reales.

- Se instala en iPhone desde Safari: Compartir → Agregar a pantalla de inicio.
- El progreso, las guías personales y las claves se guardan solo en el navegador de cada persona.
- Después de la primera visita abre sin señal. Los videos necesitan internet.

## Archivos

- `contenido/rutas.json`: tarjetas publicadas y sus fuentes. Revísalo con `python scripts/validar.py`.
- `contenido/novedades.json`: lo escribe GitHub cada lunes con `scripts/novedades.py`. Solo títulos y enlaces.
- `app.js`: pantallas y scroll. `figuras.js`: animaciones. `guias.js`: guías personales e IA.
- `vendor/pdfjs/`: lector de PDF de Mozilla (pdfjs-dist 4.10.38, licencia Apache 2.0), sin cambios salvo la extensión.
- `sw.js`: modo sin señal. Al cambiar la app, aumenta la versión de `CACHE`.

No hay compilación. Para probar: `python -m http.server 8765` y abre http://localhost:8765.
