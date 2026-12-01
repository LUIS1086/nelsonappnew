#!/usr/bin/env python3
"""Nelson App Pro · tools/contraste.py
Mide el contraste (WCAG) de TODO el texto visible en modo claro y oscuro, en las pestañas del index,
en cada ventana (modal-*) y en el dashboard, usando un navegador real (Chromium).

Requisitos (una sola vez):  pip install playwright && playwright install chromium
Uso:   python3 tools/contraste.py                 resumen por tema (con datos de ejemplo; --vacio = sin datos)
       python3 tools/contraste.py --detalle       lista cada combinación que falla
       python3 tools/contraste.py --json out.json guarda el detalle
Texto normal necesita 4,5:1; texto grande (>=18px o >=14px en negrita) necesita 3:1.
No cambia nada en la app: solo lee. Los degradados se omiten (no se puede medir un fondo con degradado)."""
import sys, os, json, threading, http.server, socketserver, functools
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8798
DETALLE = '--detalle' in sys.argv
OUTJSON = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

JS_AUDIT = r"""
() => {
  const parse = s => { const q = s.match(/color\(srgb ([^)]+)\)/); if (q) { const p = q[1].split(/[ \/]+/).filter(Boolean).map(Number); return {r:p[0]*255,g:p[1]*255,b:p[2]*255,a:p.length>3?p[3]:1}; }
    const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null;
    const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; };
  const lin = c => { c/=255; return c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055,2.4); };
  const L = c => 0.2126*lin(c.r)+0.7152*lin(c.g)+0.0722*lin(c.b);
  const ratio = (a,b) => { const x=L(a), y=L(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
  const over = (top, bot) => { const a = top.a + bot.a*(1-top.a);
    return a===0 ? {r:0,g:0,b:0,a:0} : {r:(top.r*top.a+bot.r*bot.a*(1-top.a))/a, g:(top.g*top.a+bot.g*bot.a*(1-top.a))/a, b:(top.b*top.a+bot.b*bot.a*(1-top.a))/a, a}; };
  const bgOf = el => { // fondo efectivo; null si hay degradado/imagen en la cadena
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
      const c = parse(cs.backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 0.99) break; }
    }
    let acc = {r:255,g:255,b:255,a:1};
    const root = parse(getComputedStyle(document.documentElement).backgroundColor);
    const bodyc = parse(getComputedStyle(document.body).backgroundColor);
    if (bodyc && bodyc.a > 0) acc = over(bodyc, acc); if (root && root.a > 0) acc = over(root, {r:255,g:255,b:255,a:1});
    if (bodyc && bodyc.a > 0) acc = over(bodyc, acc);
    for (let i = stack.length - 1; i >= 0; i--) acc = over(stack[i], acc);
    return acc;
  };
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false; } return true; };
  const out = {}; let total = 0, skipped = 0;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (w.nextNode()) {
    const t = w.currentNode; if (!t.nodeValue.trim()) continue;
    const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    if (['SCRIPT','STYLE','NOSCRIPT','OPTION'].includes(el.tagName)) continue;
    if (el.closest('#monthly-report-printable,#invoice-printable,[id*="printable"]')) continue; // se imprimen siempre en blanco
    if (!vis(el)) continue;
    const cs = getComputedStyle(el); const fg = parse(cs.color); if (!fg) continue;
    const bg = bgOf(el); if (!bg) { skipped++; continue; }
    const f = fg.a < 1 ? over(fg, bg) : fg;
    const cr = ratio(f, bg); total++;
    const px = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700;
    const need = (px >= 24 || (px >= 18.66 && bold)) ? 3 : 4.5;
    if (cr < need) {
      const id = el.closest('[id]'); const cls = (el.className && el.className.baseVal === undefined ? String(el.className) : '').split(/\s+/).filter(Boolean).slice(0,3).join('.');
      const key = (el.tagName.toLowerCase() + (cls ? '.' + cls : '')) + ' | ' + cs.color + ' sobre rgb(' + [bg.r,bg.g,bg.b].map(Math.round).join(',') + ')';
      const o = out[key] || (out[key] = {n:0, cr:cr, need, ej:'', en:id ? id.id : ''});
      o.n++; if (!o.ej) o.ej = t.nodeValue.trim().slice(0, 36);
    }
  }
  return {total, skipped, fallan: out};
}
"""


JS_SEED = r"""
async () => {
  const now = Date.now(), d = 86400000;
  const nom = ['MARTA GÓMEZ','CARLOS PÉREZ','LUZ DARY ROJAS','ANDRÉS SILVA','YOLANDA CRUZ','JHON RAMÍREZ','SOFÍA LEÓN','PEDRO NIÑO'];
  const equ = ['LICUADORA OSTER','VENTILADOR MIRAY','OLLA PRESIÓN IMUSA','FREIDORA AIRE','PLANCHA BLACK+DECKER','SANDWICHERA','BATIDORA','ARROCERA'];
  const sta = ['recibido','reparado','entregado','recibido','no-reparable','entregado','reparado','recibido'];
  for (let i = 0; i < 8; i++) {
    const val = 30000 + i * 12500, ade = i % 2 ? 10000 : 0;
    await put('orders', { id: now + i, orderNum: 101 + i, nom: nom[i], tel: '3101234' + (100 + i), equ: equ[i], val, adelanto: ade, saldo: val - ade,
      fotos: [], fotosEntrega: [], sta: sta[i], det: 'NO ENCIENDE / HACE RUIDO', fecha: now - (i * 3 + 1) * d, alertSent: false, garantia: 30,
      presupuesto: i % 3 ? 'aprobado' : 'pendiente', tecnico: i % 2 ? 'Nelson' : 'Luis', fechaEstimada: new Date(now - (i - 3) * d).toISOString().slice(0, 10), notas: i % 2 ? 'Cliente pidió llamar antes de entregar' : '',
      origen: 'Local', fechaEntrega: sta[i] === 'entregado' ? now - 24 * d : undefined, destinoNR: sta[i] === 'no-reparable' ? 'devolver' : undefined });
  }
  const rep = ['MOTOR LICUADORA','CUCHILLA','CONDENSADOR 2UF','RESISTENCIA PLANCHA','CABLE 3X18','EMPAQUE OLLA'];
  for (let i = 0; i < rep.length; i++) await put('stock', { id: now + 100 + i, n: rep[i], p: 8000 + i * 4000, q: i === 2 ? 1 : 3 + i * 2, cost: 4000 + i * 2000, code: 'R' + (10 + i), cat: ['Motores','Cuchillas','Electrónica'][i % 3], minStock: 2, supplier: 'Repuestos del Sur', supplierPhone: '3000000000', notes: '', img: null });
  for (let i = 0; i < 4; i++) await put('sales', { id: now + 200 + i, item: rep[i], val: 9000 + i * 3000, qty: 1, stockId: null, fecha: now - i * 3600000, tipo: 'venta' });
  await put('gastos', { id: now + 300, det: 'Almuerzo técnico', val: 15000, fecha: now - 3600000 });
  await put('gastos', { id: now + 301, det: 'Pago arriendo', val: 450000, fecha: now - 7200000 });
  for (const fn of ['renderOrders', 'renderStock', 'renderCartera', 'updateTotal']) { try { await window[fn](); } catch (e) {} }
  return true;
}
"""

from playwright.sync_api import sync_playwright
HIDE = "document.querySelectorAll('[id^=modal-]').forEach(m=>m.classList.add('hidden'))"
resultado = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for tema in ('dark', 'light'):
        ctx = b.new_context(viewport={"width": 390, "height": 844}, service_workers="block", locale="es-CO")
        ctx.add_init_script("localStorage.setItem('tourCompleted','1');localStorage.setItem('tutorialShown','true');localStorage.setItem('appTheme','%s');" % tema)
        ctx.route("**/fonts.g*apis.com/**", lambda r: r.abort()); ctx.route("**/fonts.gstatic.com/**", lambda r: r.abort())
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html"); pg.wait_for_timeout(2500)
        pg.evaluate("_unlockAppFromAuth()"); pg.wait_for_timeout(2000)
        if '--vacio' not in sys.argv:
            pg.evaluate(JS_SEED); pg.wait_for_timeout(800)
        vistas = {}
        for t in ("taller", "ordenes", "ventas", "admin"):
            pg.evaluate(f"tab('{t}')"); pg.wait_for_timeout(500)
            vistas['tab:' + t] = pg.evaluate(JS_AUDIT)
        pg.evaluate("tab('admin')")
        ids = pg.evaluate("[...document.querySelectorAll('[id^=modal-]')].map(m=>m.id)")
        for mid in ids:
            try:
                pg.evaluate(HIDE)
                pg.evaluate(f"document.getElementById('{mid}').classList.remove('hidden')"); pg.wait_for_timeout(250)
                vistas[mid] = pg.evaluate(JS_AUDIT)
            except Exception as e:
                errs.append(mid + ' ' + str(e)[:60])
        pg.evaluate(HIDE)
        pg2 = ctx.new_page(); pg2.on("pageerror", lambda e: errs.append("dash " + str(e)[:120]))
        pg2.goto(f"http://127.0.0.1:{PORT}/dashboard.html"); pg2.wait_for_timeout(3000)
        vistas['dashboard'] = pg2.evaluate(JS_AUDIT)
        resultado[tema] = {'vistas': vistas, 'errores': errs}
        ctx.close()
    b.close()
srv.shutdown()

print("=== CONTRASTE WCAG (texto visible) ===")
for tema in ('dark', 'light'):
    tot = sum(v['total'] for v in resultado[tema]['vistas'].values())
    fal = {}
    for vn, v in resultado[tema]['vistas'].items():
        for k, o in v['fallan'].items():
            a = fal.setdefault(k, {'n': 0, 'cr': o['cr'], 'need': o['need'], 'ej': o['ej'], 'vistas': set()})
            a['n'] += o['n']; a['vistas'].add(vn)
    nfal = sum(a['n'] for a in fal.values())
    print(f"{'OSCURO' if tema=='dark' else 'CLARO':7} textos medidos: {tot:5}  bajo contraste: {nfal:4}  combinaciones distintas: {len(fal)}  errores JS: {len(resultado[tema]['errores'])}")
    if DETALLE:
        for k, a in sorted(fal.items(), key=lambda x: x[1]['cr']):
            print(f"   {a['cr']:4.1f}:1 (pide {a['need']})  x{a['n']:<3} {k}  «{a['ej']}»  en {','.join(sorted(a['vistas']))[:60]}")
if OUTJSON:
    for t in resultado:
        for v in resultado[t]['vistas'].values():
            pass
    json.dump(resultado, open(OUTJSON, 'w'), ensure_ascii=False, default=list, indent=1)
