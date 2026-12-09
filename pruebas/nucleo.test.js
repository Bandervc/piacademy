const test = require('node:test');
const assert = require('node:assert');
require('../nucleo.js');
const N = globalThis.PiNucleo;

test('leerRuta devuelve valores anidados', () => {
  const datos = { contacto: { whatsapp: '51934894501' } };
  assert.strictEqual(N.leerRuta(datos, 'contacto.whatsapp'), '51934894501');
});

test('leerRuta devuelve undefined si falta un tramo', () => {
  assert.strictEqual(N.leerRuta({ a: 1 }, 'a.b.c'), undefined);
  assert.strictEqual(N.leerRuta({}, 'contacto.whatsapp'), undefined);
});

test('leerRuta acepta indices de array', () => {
  const datos = { faq: [{ pregunta: '¿Cuánto cuesta?' }] };
  assert.strictEqual(N.leerRuta(datos, 'faq.0.pregunta'), '¿Cuánto cuesta?');
});

test('normalizarNumero deja solo digitos', () => {
  assert.strictEqual(N.normalizarNumero('+51 934 894 501'), '51934894501');
  assert.strictEqual(N.normalizarNumero('51-934-894-501'), '51934894501');
});

test('aplicarPlantilla reemplaza marcadores', () => {
  assert.strictEqual(N.aplicarPlantilla('Hola {nombre}', { nombre: 'Ana' }), 'Hola Ana');
});

test('aplicarPlantilla acepta numeros', () => {
  assert.strictEqual(N.aplicarPlantilla('Obtuve {a} de {b}', { a: 2, b: 3 }), 'Obtuve 2 de 3');
});

test('aplicarPlantilla elimina la linea completa de un marcador sin valor', () => {
  const texto = 'Mis datos:\n- Nombre: {nombre}\n- Telefono: {telefono}';
  assert.strictEqual(N.aplicarPlantilla(texto, { nombre: 'Ana' }), 'Mis datos:\n- Nombre: Ana');
});

test('aplicarPlantilla trata el string vacio como sin valor', () => {
  assert.strictEqual(N.aplicarPlantilla('Turno: {turno}', { turno: '' }), '');
});

test('urlWhatsApp arma la URL con el mensaje codificado', () => {
  const url = N.urlWhatsApp('+51 934 894 501', 'Hola ¿sí?');
  assert.ok(url.startsWith('https://wa.me/51934894501?text='));
  assert.strictEqual(decodeURIComponent(url.split('?text=')[1]), 'Hola ¿sí?');
});

test('urlWhatsApp omite text cuando no hay mensaje', () => {
  assert.strictEqual(N.urlWhatsApp('51934894501', ''), 'https://wa.me/51934894501');
  assert.strictEqual(N.urlWhatsApp('51934894501'), 'https://wa.me/51934894501');
});

test('enlaceTelefono arma el enlace tel:', () => {
  assert.strictEqual(N.enlaceTelefono('+51 934 894 501'), 'tel:+51934894501');
});

test('dosDigitos rellena con cero', () => {
  assert.strictEqual(N.dosDigitos(3), '03');
  assert.strictEqual(N.dosDigitos(45), '45');
  assert.strictEqual(N.dosDigitos(120), '120');
});

test('tiempoRestante calcula la diferencia', () => {
  const r = N.tiempoRestante('2026-09-15T23:59:00', new Date('2026-09-14T21:59:00'));
  assert.strictEqual(r.vencido, false);
  assert.strictEqual(r.dias, 1);
  assert.strictEqual(r.horas, 2);
  assert.strictEqual(r.minutos, 0);
  assert.strictEqual(r.segundos, 0);
});

test('tiempoRestante marca vencido cuando la fecha ya paso', () => {
  const r = N.tiempoRestante('2026-01-01T00:00:00', new Date('2026-06-01T00:00:00'));
  assert.strictEqual(r.vencido, true);
  assert.strictEqual(r.dias, 0);
  assert.strictEqual(r.segundos, 0);
});

test('tiempoRestante marca vencido si la fecha es invalida', () => {
  assert.strictEqual(N.tiempoRestante('quince de setiembre', new Date()).vencido, true);
});

test('validarDatos no reporta nada cuando los datos estan completos', () => {
  const datos = { contacto: { whatsapp: '51934894501' } };
  assert.deepStrictEqual(N.validarDatos(datos), []);
});

test('validarDatos reporta el whatsapp faltante', () => {
  const problemas = N.validarDatos({});
  assert.strictEqual(problemas.length, 1);
  assert.match(problemas[0], /whatsapp/i);
});

test('validarDatos reporta un whatsapp demasiado corto', () => {
  const datos = { contacto: { whatsapp: '9348945' } };
  assert.match(N.validarDatos(datos)[0], /whatsapp/i);
});

test('validarDatos ya no exige precio (los precios viven en index.html)', () => {
  assert.deepStrictEqual(N.validarDatos({ contacto: { whatsapp: '51934894501' } }), []);
});

test('opcionesPago: antes del 28 de diciembre ofrece pronto pago y 2 cuotas', () => {
  const o = N.opcionesPago('kids', new Date('2026-12-09T12:00:00-05:00'));
  assert.deepStrictEqual(o.map((x) => [x.id, x.monto]), [['pronto', 135], ['cuotas', 90]]);
});

test('opcionesPago: el pronto pago vale hasta las 11:59 p. m. del 28 y deja de existir después', () => {
  const dentro = N.opcionesPago('escolar', new Date('2026-12-28T23:58:00-05:00'));
  assert.strictEqual(dentro[0].id, 'pronto');
  const fuera = N.opcionesPago('escolar', new Date('2026-12-29T00:01:00-05:00'));
  assert.deepStrictEqual(fuera.map((x) => [x.id, x.monto]), [['regular', 225], ['cuotas', 115]]);
});

test('opcionesPago: desde el 11 de enero se paga por semanas restantes, sin cuotas', () => {
  const casos = [
    ['2027-01-11T08:00:00-05:00', [160, 200, 240]],
    ['2027-01-20T08:00:00-05:00', [140 + 0, 175, 210]],
    ['2027-01-27T08:00:00-05:00', [120, 150, 180]],
    ['2027-02-03T08:00:00-05:00', [100, 125, 150]],
  ];
  casos.forEach(([fecha, montos]) => {
    ['kids', 'escolar', 'preformativo'].forEach((aula, i) => {
      const o = N.opcionesPago(aula, new Date(fecha));
      assert.strictEqual(o.length, 1);
      assert.strictEqual(o[0].id, 'semanas');
      assert.strictEqual(o[0].monto, montos[i], `${aula} ${fecha}`);
    });
  });
});

test('opcionesPago: después del 5 de febrero no hay formas de pago y un aula desconocida tampoco', () => {
  assert.deepStrictEqual(N.opcionesPago('kids', new Date('2027-02-06T00:30:00-05:00')), []);
  assert.deepStrictEqual(N.opcionesPago('otra', new Date('2026-12-09T12:00:00-05:00')), []);
});

test('opcionesPago: el Pre-Verano gratis solo se menciona en Escolar y Pre-Formativo con pronto pago', () => {
  const hoy = new Date('2026-12-09T12:00:00-05:00');
  assert.ok(!/Pre-Verano/.test(N.opcionesPago('kids', hoy)[0].detalle));
  assert.ok(/Pre-Verano/.test(N.opcionesPago('escolar', hoy)[0].detalle));
  assert.ok(/Pre-Verano/.test(N.opcionesPago('preformativo', hoy)[0].detalle));
});

test('mensajeMatricula lleva los datos, avisa que falta la captura, recuerda número y titular y termina con (W8)', () => {
  const m = N.mensajeMatricula({
    alumno: 'Carlos Mendoza', aula: 'Ciclo Kids', grado: '5.° de primaria', apoderado: 'Rosa Ríos',
    telefono: '912345678', forma: 'Pronto pago (pago único)', monto: 135, metodo: 'Yape',
  });
  ['Carlos Mendoza', 'Ciclo Kids', '5.° de primaria', 'Rosa Ríos', '912345678', 'S/ 135', 'Yape',
    'Pendiente de enviar la captura del pago', '- Número: 934894501', '- Titular: Bander Vargas'].forEach((t) => assert.ok(m.includes(t), t));
  assert.ok(!/acabo de pagar|Ya pagué/i.test(m));
  assert.ok(/\(W8\)$/.test(m));
});

test('mensajeConsulta conserva el código de cada aula y usa W5 si no hay aula', () => {
  assert.ok(/\(W1\)$/.test(N.mensajeConsulta('kids')));
  assert.ok(/\(W2\)$/.test(N.mensajeConsulta('escolar')));
  assert.ok(/\(W3\)$/.test(N.mensajeConsulta('preformativo')));
  assert.ok(/\(W5\)$/.test(N.mensajeConsulta('')));
});
