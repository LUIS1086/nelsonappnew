/* Nelson App Pro · js/modules/33-pwa-service-worker-eventos.js
   Al volver a la app refresca los totales, registra el service worker (PWA) y recoge los accesos directos del manifest. */

        // ==================== VISIBILITYCHANGE: refrescar al volver de WhatsApp ====================
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                // Solo refrescar si la app ya está desbloqueada (no en pantalla de PIN)
                const pinModal = document.getElementById('pin-modal');
                if (pinModal && pinModal.classList.contains('hidden')) {
                    // Se deja primero que el sistema repinte la pantalla (repintado liviano en
                    // 11-fotos-gastos.js) y los totales se refrescan un instante después,
                    // una sola vez aunque el evento se dispare varias veces.
                    clearTimeout(window.__nelsonResumeTotalTimer);
                    window.__nelsonResumeTotalTimer = setTimeout(() => { try { updateTotal(); } catch (_) {} }, 700);
                }
            }
        });

        // ==================== REGISTRO DEL SERVICE WORKER (PWA) ====================
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./service-worker.js')
                    .then(reg => console.log('SW registrado:', reg.scope))
                    .catch(err => {
                        console.warn('SW error:', err);
                        // Solo mostrar aviso si es la primera vez (no spamear)
                        if (!sessionStorage.getItem('_swWarnShown')) {
                            sessionStorage.setItem('_swWarnShown', '1');
                            showToast('⚠️ Modo offline limitado — abre la app desde un servidor para activarlo completo', 'warning');
                        }
                    });
            });
        }

        // ==================== PWA: MANEJAR SHORTCUTS DEL MANIFEST ====================
        window.addEventListener('load', () => {
            const params = new URLSearchParams(window.location.search);
            const shortcut = params.get('shortcut');
            if (shortcut) {
                sessionStorage.setItem('dashGoTab', shortcut);
            }
        });
