/* Nelson App Pro · js/modules/27-whatsapp-cola-proveedores.js
   Estado real de la conexión y pedidos a proveedores por WhatsApp (órdenes de compra)
   (extraido sin cambios de index.html; el orden de carga importa) */
        // Estado real de conexión (combina navigator.onLine + último ping verificado)
        let _lastOnlineVerified = true;

        // Ping real a internet para verificar conexión más allá de navigator.onLine
        // (algunos Android/WebView reportan onLine=false aunque haya datos, y al revés)
        async function _verifyRealConnection() {
            if (!navigator.onLine) {
                _lastOnlineVerified = false;
                return false;
            }
            try {
                // Ping ligero a Google (imagen transparente de 1 pixel, sin caché)
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 4000);
                const response = await fetch('https://www.google.com/generate_204', {
                    method: 'GET',
                    mode: 'no-cors',
                    cache: 'no-store',
                    signal: controller.signal
                });
                clearTimeout(timeoutId);
                _lastOnlineVerified = true;
                return true;
            } catch (e) {
                // Si falla el ping, intentar con un fallback más tolerante
                try {
                    await fetch('https://cdnjs.cloudflare.com/favicon.ico', {
                        method: 'HEAD',
                        mode: 'no-cors',
                        cache: 'no-store'
                    });
                    _lastOnlineVerified = true;
                    return true;
                } catch(e2) {
                    _lastOnlineVerified = false;
                    return false;
                }
            }
        }

        async function pedirAProveedor(stockId) {
            try {
                const stock = await getAll('stock');
                const item  = stock.find(s => s.id === stockId);
                if (!item) return showAlert('Repuesto no encontrado', 'error');
                if ((!item.supplier || !item.supplier.trim()) && !item.supplierPhone) return showAlert('Agrega el proveedor o su número de WhatsApp en los datos del producto.', 'info');

                const cantidadSugerida = Math.max(1, (item.minStock || 3) * 2 - (item.q || 0));
                const qtyInput = document.getElementById(`oc-qty-${stockId}`);
                const cantidad = (qtyInput && qtyInput.value) ? parseInt(qtyInput.value) : cantidadSugerida;

                // Buscar match en tabla de proveedores (por nombre, case-insensitive)
                const provs = await getAll('proveedores');
                const supplierNorm = (item.supplier || '').trim().toLowerCase();
                const matchProv = supplierNorm ? (provs.find(p => (p.nombre || '').trim().toLowerCase() === supplierNorm)
                                || provs.find(p => (p.nombre || '').trim().toLowerCase().includes(supplierNorm))
                                || provs.find(p => supplierNorm.includes((p.nombre || '').trim().toLowerCase()))) : null;

                const biz = _safeBizConfig();
                const bizName = biz.name || 'Todo Repuestos Nelson';

                let mensaje = `Hola, ${matchProv?.nombre ? matchProv.nombre.split(' ')[0] : ''}\n\n`;
                mensaje += `Te escribo de *${bizName}*. Necesito el siguiente repuesto:\n\n`;
                mensaje += `📦 *${item.n}*\n`;
                if (item.code) mensaje += `🔖 Código: ${item.code}\n`;
                mensaje += `🔢 Cantidad: *${cantidad} unidad${cantidad !== 1 ? 'es' : ''}*\n\n`;
                mensaje += `¿Tienes disponibilidad y cuál sería el precio?\n\nGracias.`;

                // Si hay proveedor con teléfono, abrir WhatsApp directo
                const contact = matchProv?.tel || matchProv?.telefono || item.supplierPhone;
                if (contact) {
                    const tel = contact.replace(/\D/g, '');
                    const prefix = tel.startsWith('57') ? '' : (tel.length === 10 ? '57' : '');
                    const url = `https://wa.me/${prefix}${tel}?text=${encodeURIComponent(mensaje)}`;
                    sessionStorage.setItem('_waJump', '1');
                    window.open(url, '_blank');
                    showToast(`📱 Enviando a ${matchProv?.nombre || item.supplier}`, 'success');
                } else {
                    // No hay match con teléfono → solo copiar el mensaje al portapapeles
                    try {
                        await navigator.clipboard.writeText(mensaje);
                        showAlert(`El proveedor "${item.supplier}" no tiene teléfono guardado.\n\nEl mensaje se copió al portapapeles — pégalo en tu WhatsApp.`, 'info');
                    } catch (e) {
                        showAlert(`Proveedor "${item.supplier}" no encontrado.\n\nNo se pudo armar el WhatsApp automático. Llámalo directamente.`, 'info');
                    }
                }
            } catch (e) {
                console.warn('[pedirAProveedor]', e);
                showAlert('Error al armar el pedido', 'error');
            }
        }

        async function _buildOCText() {
            const stock  = await getAll('stock');
            const threshold = parseInt(localStorage.getItem('lowStockThreshold')) || 3;
            const selectedIds = [...document.querySelectorAll('#oc-items-list .oc-item-check:checked')].map(el => Number(el.dataset.stockId));
            const bajos  = stock.filter(s => selectedIds.includes(s.id));
            const biz    = _safeBizConfig();
            const notas  = document.getElementById('oc-notas').value.trim();
            const provId = document.getElementById('oc-proveedor').value;
            const provs  = await getAll('proveedores');
            const prov   = provs.find(p => p.id === Number(provId));
            const fecha  = new Date().toLocaleDateString('es-ES',{day:'2-digit',month:'long',year:'numeric'});

            let txt = `📦 *ORDEN DE COMPRA*\n`;
            txt += `🏢 ${biz.name || 'TODO REPUESTOS NELSON'}\n`;
            txt += `📅 ${fecha}\n`;
            if (prov) txt += `👤 Proveedor: *${prov.nombre}*\n`;
            txt += `\n*ARTÍCULOS REQUERIDOS:*\n`;
            if (!bajos.length) { showAlert('Selecciona al menos un producto para la orden.', 'warning'); return null; }
            bajos.forEach(s => {
                const qty = parseInt(document.getElementById(`oc-qty-${s.id}`)?.value) || 1;
                txt += `• ${s.n}${s.code ? ` (${s.code})` : ''} — *${qty} uds*\n`;
            });
            if (notas) txt += `\n📝 Notas: ${notas}`;
            return { txt, prov };
        }

        async function sendOCWhatsApp() {
            const order = await _buildOCText();
            if (!order) return;
            const { txt, prov } = order;
            const num = (prov?.tel || '').replace(/\D/g,'');
            if (!num) return showAlert('Selecciona un proveedor con WhatsApp registrado para enviar por WhatsApp.', 'warning');
            const prefix = num.startsWith('57') ? '' : '57';
            sessionStorage.setItem('_waJump','1'); window.open(`https://wa.me/${prefix}${num}?text=${encodeURIComponent(txt)}`, '_blank');
        }

        async function copyOCText() {
            const order = await _buildOCText();
            if (!order) return;
            const { txt } = order;
            try {
                await navigator.clipboard.writeText(txt);
                showToast('Orden copiada al portapapeles ✅', 'success');
            } catch(e) {
                showAlert('No se pudo copiar automáticamente. Selecciona el texto manualmente.', 'info');
            }
        }
