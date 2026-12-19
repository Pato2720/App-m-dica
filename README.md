# Pase clínico

App web para estudiar medicina clínica con un scroll que sí termina. Cada ruta empieza por un motivo de consulta y avanza por interrogatorio, exploración, diferenciales, estudios, tratamiento y casos.

**App en línea:** https://pato2720.github.io/App-m-dica/

> Prototipo educativo. El contenido es un borrador sin revisión médica y no sirve para decidir sobre pacientes reales.

- Se instala en iPhone desde Safari: Compartir → Agregar a pantalla de inicio.
- El progreso, las tarjetas guardadas y el repaso se quedan solo en el teléfono.
- Después de la primera visita también abre sin señal.

## Desarrollo

No hay compilación. Todo está en `index.html`; las rutas clínicas son los datos de `ROUTES`. Al cambiar archivos, sube la versión de `C` en `sw.js`.

Para probarla: `python -m http.server 8765` y abre http://localhost:8765.
