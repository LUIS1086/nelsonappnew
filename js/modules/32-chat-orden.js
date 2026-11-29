/* Nelson App Pro · js/modules/32-chat-orden.js
   Chat interno de cada orden
   (extraido sin cambios de index.html; el orden de carga importa) */
        async function openOrderChat(orderId) {
            _chatOrderId = orderId;
            const orders = await getAll('orders');
            const o = orders.find(x => x.id === orderId);
            if (!o) return;
            document.getElementById('chat-order-subtitle').innerText =
                `${formatOrderNum(o.orderNum||0)} · ${o.nom} · ${o.equ}`;
            await renderChatMessages();
            document.getElementById('modal-order-chat').classList.remove('hidden');
            document.getElementById('chat-input').focus();
        }

        function closeOrderChat() {
            document.getElementById('modal-order-chat').classList.add('hidden');
            _chatOrderId = null;
        }

        async function renderChatMessages() {
            if (!_chatOrderId) return;
            const msgs = await getAll('orderChat');
            const ordenMsgs = msgs
                .filter(m => m.ordenId === _chatOrderId)
                .sort((a,b) => a.fecha - b.fecha);

            const container = document.getElementById('chat-messages');
            if (!ordenMsgs.length) {
                container.innerHTML = `<div class="text-center py-8 text-slate-500 text-xs">
                    <p class="text-2xl mb-2">💬</p>
                    <p>Sin notas aún. Usa el chat para registrar<br>el seguimiento de esta orden.</p>
                </div>`;
                return;
            }

            const autorColors = { 'Taller':'cyan', 'Sistema':'slate' };
            container.innerHTML = ordenMsgs.map(m => {
                const fecha = new Date(m.fecha).toLocaleString('es-ES',
                    {day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
                const color = autorColors[m.autor] || 'orange';
                return `<div class="flex flex-col gap-0.5">
                    <div class="flex items-center gap-2">
                        <span class="text-[9px] font-black text-${color}-400">${escapeHtml(m.autor)}</span>
                        <span class="text-[9px] text-slate-600">${fecha}</span>
                    </div>
                    <div class="bg-${color === 'cyan' ? 'cyan' : 'slate'}-900/40 border border-${color === 'cyan' ? 'cyan' : 'slate'}-500/20 rounded-2xl rounded-tl-sm px-3 py-2 text-xs text-slate-200 max-w-[90%]">
                        ${escapeHtml(m.texto)}
                    </div>
                </div>`;
            }).join('');
            // Scroll al final
            container.scrollTop = container.scrollHeight;
        }

        async function sendChatMsg() {
            const input = document.getElementById('chat-input');
            const texto = input.value.trim();
            if (!texto || !_chatOrderId) return;
            await put('orderChat', {
                id: _uid(), ordenId: _chatOrderId,
                texto, autor: 'Taller', fecha: Date.now()
            });
            input.value = '';
            await renderChatMessages();
        }

        async function quickChat(texto) {
            if (!_chatOrderId) return;
            await put('orderChat', {
                id: _uid(), ordenId: _chatOrderId,
                texto, autor: 'Taller', fecha: Date.now()
            });
            await renderChatMessages();
        }

        // Auto-registrar mensajes del sistema al cambiar estado
        async function logChatSistema(ordenId, texto) {
            await put('orderChat', {
                id: _uid(), ordenId,
                texto, autor: 'Sistema', fecha: Date.now()
            });
        }
