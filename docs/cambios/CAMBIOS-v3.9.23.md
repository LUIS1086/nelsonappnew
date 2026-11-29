# v3.9.23 — App más libre: se retiran las funciones ocultas
Base: la v3.9.20 estable. **No se integró nada nuevo al dashboard** (las herramientas de las versiones de prueba 3.9.21/3.9.22 no forman parte de esta línea).

## Qué se quitó (50 funciones que ningún botón, evento ni código activo podía ejecutar)
Se identificaron con un análisis de alcance (qué funciones se pueden llegar a ejecutar desde el HTML, los eventos y el arranque de la app) y se repitió hasta que no quedó ninguna huérfana.
- **Calendario de entregas** y **Plan de pagos** (cuotas): 12 funciones.
- **Plantillas de órdenes**, **Checklist de diagnóstico**, **Calificaciones del servicio** y «Pedir calificación»: 19 funciones.
- **Reporte de técnicos** y **Reporte de equipos más reparados**: 6 funciones (el módulo 29 quedaba vacío y se eliminó).
- **Gráfica de ingresos** (modal): 3 funciones, y la librería **Chart.js** (205 KB) que solo usaba esa gráfica.
- **Cola de WhatsApp sin conexión**: 4 funciones.
- **Panel de dashboard dentro del index** (reemplazado por dashboard.html) y **búsqueda global**: 6 funciones (+ su detector de clics).
- **10 ventanas (modales) del index.html** que ya nadie abría y sus comentarios; variables y reglas de CSS que solo servían a esas funciones.

## Lo que NO se tocó (por seguridad de tus datos)
- Las tablas de datos (`calificaciones`, etc.) y los respaldos/importaciones siguen igual: si alguna vez hubo datos guardados, se conservan y se restauran.
- Todo lo que sí tiene botón o evento: órdenes, ventas, caja, inventario, garantías, proveedores, compras, seguimiento, respaldo, dashboard, voz, QR, exportaciones, etc.

## Orden
- Módulos renombrados para que su nombre diga lo que contienen: `32-chat-orden.js`, `33-pwa-service-worker-eventos.js`, `34-voz-y-vencidas.js`.
- Encabezados de módulo actualizados.

## Acceso al dashboard
- Botón 📊 en el encabezado del index (junto a la caja neta) para ir al dashboard.

## Resultado
JS −270 KB (incluye Chart.js), `index.html` −18 KB, precache del service worker −307 KB (3,6 → 3,3 MB).

## Comprobado
`tools/verificar.js` completo (ninguna función o variable sin definir, prueba de humo, seguimiento) y ejecución de 157 funciones de la app con datos de prueba: sin fallos propios; `tools/humo.js` confirma que las funciones retiradas ya no existen.
