// Comprueba el HTML inicial de index.html: lo que leen Google y Meta, que no
// ejecutan JavaScript. Si alguno falla, la página perdió contenido real.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('el titulo y la descripcion hablan del Ciclo Verano 2027', () => {
  assert.match(html, /<title>[^<]*PiAcademy[^<]*Ciclo Verano 2027/);
  assert.match(html, /<meta name="description" content="[^"]*Ciclo Verano 2027/);
});

test('no quedan marcas data-dato / data-lista que dependan de JavaScript', () => {
  assert.ok(!/data-(dato|lista|wa|attr|si)=/.test(html), 'quedó una marca de enlace con datos.js');
});

test('el contenido clave esta escrito en el HTML', () => {
  ['934 894 501', 'S/ 135', 'S/ 170', 'S/ 200', 'S/ 180', 'S/ 225', 'S/ 270',
    'Pre-Verano Sabatino', 'sábado 12 de diciembre', 'Google Meet', '5 de febrero',
    'Bander Var*'].forEach((texto) => assert.ok(html.includes(texto), `falta "${texto}" en el HTML`));
});

test('no queda texto de la oferta anterior', () => {
  assert.ok(!/PUCP|Beca 18|Ciclo Integral|Zoom|100% Exclusivo|Asesores disponibles/i.test(html));
});

test('cada enlace wa.me lleva el numero correcto y un codigo (W4 y W5) al final', () => {
  const enlaces = html.match(/https:\/\/wa\.me\/[^"]+/g) || [];
  assert.ok(enlaces.length >= 10, 'faltan enlaces de WhatsApp');
  const codigos = new Set();
  enlaces.forEach((url) => {
    assert.ok(url.startsWith('https://wa.me/51934894501?text='), `número incorrecto: ${url}`);
    const texto = decodeURIComponent(url.split('text=')[1]);
    const m = texto.match(/\((W\d+)\)$/);
    assert.ok(m, `el mensaje no termina con su código: ${texto}`);
    codigos.add(m[1]);
  });
  ['W4', 'W5'].forEach((c) => assert.ok(codigos.has(c), `falta el código ${c}`));
});

test('el Pixel esta en el head, con un solo init y un solo PageView', () => {
  const head = html.slice(0, html.indexOf('</head>'));
  assert.strictEqual((head.match(/fbq\('init', '2268623923895732'\)/g) || []).length, 1);
  assert.strictEqual((head.match(/fbq\('track', 'PageView'\)/g) || []).length, 1);
  assert.ok(head.includes('fbq.disablePushState = true'));
});

test('la cuenta regresiva usa la fecha real del pronto pago (28-dic-2026, 11:59 p. m. Lima)', () => {
  const m = html.match(/id="bloqueContador" data-limite="([^"]+)"/);
  assert.ok(m, 'falta data-limite en el contador');
  assert.strictEqual(m[1], '2026-12-28T23:59:00-05:00');
  const limite = new Date(m[1]);
  assert.ok(!isNaN(limite.getTime()));
  assert.strictEqual(limite.toISOString(), '2026-12-29T04:59:00.000Z');
});

test('hay tres cajas de pronto pago marcadas para el contador', () => {
  assert.strictEqual((html.match(/data-pronto-pago/g) || []).length, 3);
});

test('la imagen para compartir existe y esta declarada', () => {
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'og-imagen.jpg')), 'falta og-imagen.jpg');
  assert.match(html, /og:image" content="https:\/\/profemanu\.vercel\.app\/og-imagen\.jpg"/);
});

test('ya no hay burbuja para padres en la portada', () => {
  assert.ok(!/avisoPadres|¿Eres papá o mamá\?|\(W6\)/.test(html));
});

test('el aviso de pronto pago destaca el 25 % de descuento y el ahorro en soles', () => {
  const m = html.match(/<div id="destacadoDescuento">([\s\S]*?)<\/div>/);
  assert.ok(m, 'falta el bloque destacadoDescuento');
  assert.ok(/25 % de descuento/.test(m[1]));
  assert.ok(/S\/ 45, S\/ 55 o S\/ 70/.test(m[1]));
});

test('la matrícula: 6 botones abren el formulario y el formulario trae sus campos', () => {
  assert.strictEqual((html.match(/data-matricula/g) || []).length, 6);
  ['matAula', 'matGrado', 'matAlumno', 'matApoderado', 'matTelefono', 'matFormasLista', 'matEnviar', 'qr-yape.png'].forEach((id) => {
    assert.ok(html.includes(id), `falta ${id} en el modal de matrícula`);
  });
});

test('los precios de nucleo.js coinciden con los escritos en index.html', () => {
  require('../nucleo.js');
  const A = globalThis.PiNucleo.AULAS;
  const S = globalThis.PiNucleo.SEMANAS;
  const tarjetas = html.split('<!-- Aula ').slice(1, 4);
  const orden = ['kids', 'escolar', 'preformativo'];
  tarjetas.forEach((t, i) => {
    const a = A[orden[i]];
    assert.ok(t.includes(`Precio regular: <strong class="text-slate-900 text-base">S/ ${a.regular}</strong>`), `regular ${orden[i]}`);
    assert.ok(t.includes(`<p class="text-3xl font-black text-slate-900">S/ ${a.pronto}</p>`), `pronto ${orden[i]}`);
    assert.ok(t.includes(`Ahorras S/ ${a.regular - a.pronto}`), `ahorro ${orden[i]}`);
    assert.ok(t.includes(`<strong>2 cuotas:</strong> S/ ${a.cuotas[0]} + S/ ${a.cuotas[1]}`), `cuotas ${orden[i]}`);
  });
  // tabla por semanas: filas = semanas, columnas = aulas
  const filas = html.match(/<tr><th scope="row"[\s\S]*?<\/tr>/g) || [];
  assert.strictEqual(filas.length, S.length);
  filas.forEach((fila, r) => {
    assert.ok(fila.includes(S[r].etiqueta), `semana ${S[r].etiqueta}`);
    const montos = [...fila.matchAll(/S\/ (\d+)/g)].map((m) => Number(m[1]));
    assert.deepStrictEqual(montos, orden.map((k) => A[k].semanas[r]), `fila ${S[r].etiqueta}`);
  });
});

test('las tarjetas de aula ya no llevan botón de WhatsApp; la consulta va dentro del formulario', () => {
  const tarjetas = html.split('<!-- Aula ').slice(1, 4).map((t) => t.split('</article>')[0]);
  tarjetas.forEach((t) => assert.ok(!/wa\.me|Consultar por WhatsApp/.test(t), 'una tarjeta conserva un botón de WhatsApp'));
  assert.ok(/id="matConsultar"[^>]*wa\.me\/51934894501/.test(html));
  assert.ok(/Continuar por WhatsApp/.test(html));
});
