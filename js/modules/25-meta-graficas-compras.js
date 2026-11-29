/* Nelson App Pro · js/modules/25-meta-graficas-compras.js
   Meta mensual y ordenes de compra
   (extraido sin cambios de index.html; el orden de carga importa) */
        function renderTecnicosList() {
            const list = getTecnicos();
            const el = document.getElementById('tecnicos-list');
            if (!el) return;
            el.innerHTML = list.length
                ? list.map(t => `<div class="flex justify-between items-center bg-slate-800/60 px-3 py-2 rounded-xl"><span class="text-sm font-bold">👷 ${t}</span><button onclick="removeTecnico('${t}')" class="text-rose-400 text-xs bg-rose-500/20 px-2 py-1 rounded-lg">✕</button></div>`).join('')
                : '<p class="text-xs text-slate-500 text-center py-2">Sin técnicos registrados</p>';
        }

        // ==================== META MENSUAL + SEMANAL ====================
        function saveMetaConfig() {
            const meta        = parseFloat(document.getElementById('config-meta').value) || 0;
            const visible     = document.getElementById('config-meta-visible').checked;
            const metaSemanal = parseFloat(document.getElementById('config-meta-semanal')?.value) || 0;
            localStorage.setItem('metaMensual',  meta);
            localStorage.setItem('metaVisible',  visible);
            localStorage.setItem('metaSemanal',  metaSemanal);
            updateMetaBar();
            showToast('Metas guardadas ✅', 'success');
        }
        function loadMetaConfig() {
            const meta        = localStorage.getItem('metaMensual')  || '';
            const visible     = localStorage.getItem('metaVisible')  === 'true';
            const metaSemanal = localStorage.getItem('metaSemanal')  || '';
            const mEl  = document.getElementById('config-meta');         if (mEl)  mEl.value  = meta;
            const vEl  = document.getElementById('config-meta-visible'); if (vEl)  vEl.checked = visible;
            const msEl = document.getElementById('config-meta-semanal'); if (msEl) msEl.value = metaSemanal;
        }
        async function updateMetaBar() {
            const meta    = parseFloat(localStorage.getItem('metaMensual')) || 0;
            const visible = localStorage.getItem('metaVisible') === 'true';
            const wrap    = document.getElementById('meta-bar-wrap');
            if (!wrap) return;
            if (!visible || !meta) { wrap.classList.add('hidden'); return; }
            wrap.classList.remove('hidden');
            const now   = new Date();
            const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
            const orders = await getOrdersLite();
            const sales  = await getAll('sales');
            const total  = orders.filter(o => o.sta === 'entregado' && (o.fechaEntrega || o.fecha) >= start).reduce((a,b) => a+(b.val||0), 0)
                         + sales.filter(s => s.fecha >= start && s.tipo !== 'adelanto' && s.tipo !== 'cobro_entrega').reduce((a,b) => a+(b.val||0), 0);
            const pct = Math.min(100, Math.round((total / meta) * 100));
            document.getElementById('meta-bar-fill').style.width = pct + '%';
            document.getElementById('meta-bar-pct').innerText    = pct + '%';
            const fill = document.getElementById('meta-bar-fill');
            fill.style.background = pct >= 100 ? 'linear-gradient(to right,#10b981,#34d399)'
                                  : pct >= 60  ? 'linear-gradient(to right,#f59e0b,#fbbf24)'
                                  : 'linear-gradient(to right,#ef4444,#f87171)';
            const amtEl = document.getElementById('meta-bar-amount');
            if (amtEl) amtEl.innerText = getCurrency() + total.toLocaleString('es-CO') + ' / ' + getCurrency() + meta.toLocaleString('es-CO');
            if (pct >= 100) showToast('🎉 ¡Meta del mes alcanzada!', 'success');
        }


        // ==================== BLOQUE B: ÓRDENES DE COMPRA ====================
        async function openOrdenesCompra() {
            // Cargar proveedores
            const provs  = await getAll('proveedores');
            const stock  = await getAll('stock');
            const threshold = parseInt(localStorage.getItem('lowStockThreshold')) || 3;

            const sel = document.getElementById('oc-proveedor');
            sel.innerHTML = '<option value="">Selecciona un proveedor…</option>' +
                provs.map(p => `<option value="${p.id}">${escapeHtml(p.nombre)}${p.tel ? ' · ' + escapeHtml(p.tel) : ''}</option>`).join('');
            sel.onchange = renderOCSupplier;

            // Items bajo mínimo
            const bajos = stock.filter(s => s.q <= (s.minStock || threshold));
            document.getElementById('oc-subtitle').innerText = `${stock.length} productos disponibles · ${bajos.length} bajo mínimo`;

            const cur = getCurrency();
            const list = document.getElementById('oc-items-list');

            document.getElementById('oc-product-search').value = '';
            if (!stock.length) {
                list.innerHTML = '<p class="text-center text-slate-500 text-sm py-6">No hay productos en el inventario.</p>';
            } else {
                list.innerHTML = stock.sort((a,b) => (a.q <= (a.minStock || threshold) ? -1 : 0) - (b.q <= (b.minStock || threshold) ? -1 : 0) || a.n.localeCompare(b.n)).map(s => {
                    const hasSupplier = (s.supplier || '').trim().length > 0;
                    const isLow = s.q <= (s.minStock || threshold);
                    return `
                    <div data-oc-product="${escapeHtml((s.n+' '+(s.code||'')+' '+(s.supplier||'')).toLowerCase())}" class="flex items-center gap-3 bg-black/20 rounded-xl p-3 border ${isLow ? 'border-amber-500/25' : 'border-white/5'}">
                        <input type="checkbox" class="oc-item-check accent-orange-500 w-4 h-4 flex-shrink-0" data-stock-id="${s.id}" ${isLow ? 'checked' : ''} onchange="updateOCSummary()" aria-label="Agregar ${escapeHtml(s.n)} a la orden">
                        <div class="flex-1 min-w-0">
                            <p class="text-xs font-black text-white truncate">${escapeHtml(s.n)}</p>
                            <p class="text-[10px] text-slate-400">
                                Stock: <span class="text-rose-400 font-bold">${s.q}</span>
                                · Mín: ${s.minStock || threshold}
                                ${s.code ? `· ${s.code}` : ''}
                            </p>
                            ${hasSupplier ? `<p class="text-[9.5px] text-cyan-400 font-bold mt-1">📌 ${escapeHtml(s.supplier)}${s.supplierPhone ? ` · ${escapeHtml(s.supplierPhone)}` : ''}</p>` : ''}
                        </div>
                        <div class="flex items-center gap-1 flex-shrink-0">
                            <input type="number" value="${Math.max(1,(s.minStock||threshold)*2 - s.q)}" min="1" class="w-16 text-center text-xs font-black text-amber-400" id="oc-qty-${s.id}" onclick="event.stopPropagation()" aria-label="Cantidad de ${escapeHtml(s.n)}">
                            <span class="text-[10px] text-slate-500 mr-1">uds</span>
                            ${hasSupplier ? `<button type="button" onclick="pedirAProveedor(${s.id})" title="Pedir por WhatsApp a ${escapeHtml(s.supplier).replace(/"/g,'&quot;')}" class="bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 w-8 h-8 rounded-lg">💬</button>` : ''}
                        </div>
                    </div>`;
                }).join('');
            }

            document.getElementById('oc-notas').value = '';
            document.getElementById('oc-proveedor-info').innerHTML = '<span>Elige un proveedor para ver sus datos de contacto.</span>';
            updateOCSummary();
            document.getElementById('modal-ordenes-compra').classList.remove('hidden');
        }

        function filterOCProducts() {
            const q = (document.getElementById('oc-product-search').value || '').trim().toLowerCase();
            document.querySelectorAll('#oc-items-list [data-oc-product]').forEach(row => { row.style.display = row.dataset.ocProduct.includes(q) ? '' : 'none'; });
        }

        function updateOCSummary() {
            const count = document.querySelectorAll('#oc-items-list .oc-item-check:checked').length;
            const el = document.getElementById('oc-subtitle');
            if (el) el.dataset.selected = `${count} producto${count === 1 ? '' : 's'} seleccionado${count === 1 ? '' : 's'}`;
            const countEl = document.getElementById('oc-selected-count');
            if (countEl) countEl.textContent = el.dataset.selected;
        }

        async function renderOCSupplier() {
            const id = Number(document.getElementById('oc-proveedor').value);
            const p = id ? await getOne('proveedores', id) : null;
            const tel = (p?.tel || '').replace(/\D/g, '');
            document.getElementById('oc-proveedor-info').innerHTML = p
                ? `<div><strong class="text-white">${escapeHtml(p.nombre)}</strong>${p.ciudad ? ` · ${escapeHtml(p.ciudad)}` : ''}${p.tiempo ? `<br>Entrega estimada: ${p.tiempo} día${p.tiempo === 1 ? '' : 's'}` : ''}</div>${p.tel ? `<a class="text-emerald-400 font-bold" href="https://wa.me/${tel.startsWith('57') ? tel : '57'+tel}" target="_blank" rel="noopener">💬 ${escapeHtml(p.tel)}</a>` : '<span class="text-amber-300">Sin WhatsApp registrado</span>'}`
                : '<span>Elige un proveedor para ver sus datos de contacto.</span>';
        }

        function closeOrdenesCompra() {
            document.getElementById('modal-ordenes-compra').classList.add('hidden');
        }

        // Pedido rápido al proveedor asociado de un repuesto bajo mínimo
        // ════════════════════════════════════════════════════════════════════════
        // TOUR GUIADO v1 — Sistema de onboarding para usuarios nuevos
        // ════════════════════════════════════════════════════════════════════════
        const _TOUR_STEPS = [
            {
                target: '#btn-taller',
                emoji: '🔧',
                title: 'Aquí empieza todo',
                text: 'Este botón "Taller" es donde recibes los equipos de los clientes. Cada vez que llegue un cliente con un equipo dañado, tocas aquí primero.',
                position: 'top'
            },
            {
                target: '#c-nom',
                emoji: '👤',
                title: 'Nombre del cliente',
                text: 'Escribe el nombre completo del cliente aquí. Si ya lo habías atendido antes, te aparece una tarjeta azul con su historial. Puedes tocarla para ver qué le has reparado.',
                position: 'bottom'
            },
            {
                target: '#c-tel',
                emoji: '📱',
                title: 'WhatsApp del cliente',
                text: 'Muy importante escribir bien el número. La app envía mensajes automáticos al cliente por WhatsApp cuando su equipo está listo.',
                position: 'bottom'
            },
            {
                target: '#c-equ',
                emoji: '🔌',
                title: 'Describe el equipo',
                text: 'Escribe marca, modelo y tipo. Por ejemplo: "OSTER LICUADORA" o "LG NEVERA". Así después es fácil buscar.',
                position: 'bottom'
            },
            {
                target: '#c-fal',
                emoji: '⚠️',
                title: 'La falla reportada',
                text: 'Escribe qué le pasa al equipo. Lo que te dijo el cliente. Por ejemplo: "NO PRENDE" o "HACE RUIDO EXTRAÑO". Con letra sencilla, sin complicarse.',
                position: 'top'
            },
            {
                target: '#btn-ordenes',
                emoji: '📋',
                title: 'Todas las órdenes',
                text: 'Aquí ves todos los equipos que has recibido. Puedes cambiar el estado (en revisión, reparado, entregado) tocando el botón de estado en cada orden.',
                position: 'top'
            },
            {
                target: '#btn-ventas',
                emoji: '💵',
                title: 'Caja e inventario',
                text: 'En "Caja" registras ventas de repuestos y gastos del día. Y manejas el inventario. Todo el dinero que entra y sale pasa por aquí.',
                position: 'top'
            },
            {
                target: '#btn-admin',
                emoji: '📊',
                title: 'Datos y reportes',
                text: 'En "Datos" ves los reportes del mes, estadísticas, y ajustes. Al final del mes revisa aquí cuánto ganaste. Y usa "Respaldar" para guardar tu información en Google Drive.',
                position: 'top'
            }
        ];
        let _tourIdx = 0;
        let _tourActive = false;
