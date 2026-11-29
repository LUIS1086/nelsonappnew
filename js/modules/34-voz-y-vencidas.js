/* Nelson App Pro · js/modules/34-voz-y-vencidas.js
   Insignia roja de órdenes vencidas en la pestaña Órdenes y entrada de voz (micrófono) en los buscadores. */

        // Badge rojo en el tab de Órdenes
        function updateOverdueBadge(count) {
            // Quitar badge anterior
            document.querySelectorAll('.overdue-badge').forEach(el => el.remove());
            if (!count) return;
            // Agregar en el botón de tab móvil y en sidebar
            ['nav-btn-ordenes','sidebar-btn-ordenes'].forEach(id => {
                const btn = document.getElementById(id);
                if (!btn) return;
                const badge = document.createElement('span');
                badge.className = 'overdue-badge';
                badge.textContent = count > 9 ? '9+' : count;
                badge.style.cssText = 'position:absolute;top:2px;right:2px;background:#f43f5e;color:#fff;font-size:9px;font-weight:900;border-radius:999px;min-width:16px;height:16px;display:flex;align-items:center;justify-content:center;padding:0 3px;line-height:1;';
                btn.style.position = 'relative';
                btn.appendChild(badge);
            });
        }

        // También actualizar badge al iniciar (después de cargar datos)
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(async () => {
                try {
                    const orders = await getAll('orders');
                    const vencidas = orders.filter(o => {
                        if (o.sta === 'entregado' || o.sta === 'cancelado') return false;
                        if (!o.deadline) return false;
                        return new Date(o.deadline) < new Date();
                    });
                    updateOverdueBadge(vencidas.length);
                } catch(e) { /* ignorar */ }
            }, 1500);
        });
        // ==================== 🎤 ENTRADA DE VOZ ====================
        let _voiceRecognition = null;
        let _voiceTargetId = null;
        let _voiceTriggerSearch = false;

        function startVoiceInput(targetId, triggerSearch = false) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                showToast('Tu dispositivo no soporta entrada de voz', 'warning');
                return;
            }
            // Si ya hay reconocimiento activo en este campo, cancelar
            if (_voiceRecognition && _voiceTargetId === targetId) {
                _voiceRecognition.stop();
                return;
            }
            // Cancelar cualquier otro activo
            if (_voiceRecognition) _voiceRecognition.stop();

            _voiceTargetId = targetId;
            _voiceTriggerSearch = triggerSearch;
            const btn = document.getElementById('voice-btn-' + (targetId === 'search-orders' ? 'search' : targetId));

            _voiceRecognition = new SpeechRecognition();
            _voiceRecognition.lang = 'es-CO';
            _voiceRecognition.continuous = false;
            _voiceRecognition.interimResults = false;

            _voiceRecognition.onstart = () => {
                if (btn) btn.classList.add('listening');
                if (btn) btn.textContent = '🔴';
                showToast('🎤 Escuchando...', 'info');
            };

            _voiceRecognition.onresult = (e) => {
                const transcript = e.results[0][0].transcript;
                const el = document.getElementById(targetId);
                if (!el) return;
                // Para textareas y inputs tipo text, agregar al texto existente
                const isTextarea = el.tagName === 'TEXTAREA';
                el.value = isTextarea ? (el.value ? el.value + ' ' + transcript : transcript) : transcript.toUpperCase();
                el.dispatchEvent(new Event('input', { bubbles: true }));
                if (_voiceTriggerSearch) onSearchInput && onSearchInput();
                if (targetId === 'c-fal') suggestDiagnosis && suggestDiagnosis();
                if (targetId === 'c-nom') checkClient && checkClient();
                showToast('✅ Texto capturado', 'success');
            };

            _voiceRecognition.onerror = (e) => {
                const msgs = { 'no-speech': 'No se detectó voz', 'not-allowed': 'Permiso de micrófono denegado', 'network': 'Error de red' };
                showToast('🎤 ' + (msgs[e.error] || 'Error al escuchar'), 'warning');
            };

            _voiceRecognition.onend = () => {
                if (btn) { btn.classList.remove('listening'); btn.textContent = '🎤'; }
                _voiceRecognition = null;
                _voiceTargetId = null;
            };

            _voiceRecognition.start();
        }
