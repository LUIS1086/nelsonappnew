# v3.9.24 — Tema claro/oscuro pulido (solo CSS y variables de color)
Base: v3.9.23. **No se quitó ni cambió ninguna función**: no se tocó JS de negocio, IDs, eventos ni datos.

## Resultado medido (`tools/contraste.py`, texto visible, 8 órdenes + stock + ventas de ejemplo, todas las ventanas y el dashboard)
| Tema | Antes | Después |
|---|---|---|
| Oscuro | 142 textos bajo 4,5:1 | **0** |
| Claro | 249 textos bajo 4,5:1 | **0** |

## Qué cambió
1. **Tokens de color de texto/estado** (`css/42-tema-tokens.css`, compartido por index y dashboard): `--nn-c-muted/faint/ok/warn/info/accent/danger/violet`, cada uno con valor propio para claro y oscuro (≥ 4,5:1). Del HTML se pasaron ~108 colores fijos en línea a estas variables (con el color original como respaldo).
2. **Contraste en oscuro:** grises de apoyo (`#64748b`, `#3a4a6a`…) más legibles; insignias rojas/naranja y botones de color con texto blanco ≥ 4,5:1.
3. **Contraste en claro:** badges de entrega y garantía, notas, chips de exportar, textos de color de Tailwind y botones que perdían su fondo (guardar repuestos, aplicar precio) ya se leen.
4. **Botones de color sólido:** los de color de acento o del botón de Taller **siguen el color que elijas en Configuración**: se mezclan un 32 % con negro solo para que el texto blanco se lea (`color-mix` sobre `--accent` / `--taller-btn-primary`). Los demás (ámbar, cian, verde azulado, esmeralda, rosa) usan un tono fijo un poco más profundo.
5. **Profundidad en oscuro** (`css/43-tema-pulido.css`): 3 niveles de superficie (tarjeta < campos < avisos), borde superior sutil y sombra suave.
6. **Dashboard:** arranque de tema antes del primer pintado (sin destello oscuro→claro), mismas variables de tema y colores de apoyo/estado con contraste AA (`css/dashboard-tema.css`).
7. **Accesibilidad:** un solo color de foco visible por tema, soporte de `prefers-contrast: more` y `forced-colors`.
8. Recibos, reportes y etiquetas (blancos por diseño) quedan protegidos: no heredan los colores del tema.
9. `meta theme-color` inicial del index coherente con el script de arranque (`#0a0c12`).

## Para ti, de aquí en adelante
Usa `color: var(--nn-c-muted)` (y los demás tokens) en vez de un `#hex`: se ve bien en claro y en oscuro sin reglas extra.

## Herramienta nueva
`python3 tools/contraste.py [--detalle]` mide el contraste real en Chromium (claro y oscuro). Úsala después de cambiar colores.

## Comprobado
`tools/verificar.js` completo (globales, prueba de humo, seguimiento: 35 comprobaciones) y CSS reconstruido con `node tools/build-css.js`.
