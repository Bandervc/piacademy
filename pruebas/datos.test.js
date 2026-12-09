const test = require('node:test');
const assert = require('node:assert');
require('../nucleo.js');
globalThis.window = globalThis;
require('../datos.js');
const N = globalThis.PiNucleo;
const D = globalThis.DATOS;

test('datos.js define window.DATOS', () => {
  assert.ok(D, 'DATOS no está definido');
});

test('datos.js pasa la validacion del nucleo', () => {
  assert.deepStrictEqual(N.validarDatos(D), []);
});

test('el numero de whatsapp es el correcto y completo', () => {
  assert.strictEqual(N.normalizarNumero(D.contacto.whatsapp), '51934894501');
});

test('datos.js solo trae lo que la web lee: contacto y test', () => {
  assert.deepStrictEqual(Object.keys(D).sort(), ['contacto', 'test']);
});

test('el test ya no reparte codigos de descuento', () => {
  assert.ok(!('premios' in D.test), 'quedaron premios en el test');
});

test('el tiempo del test es un numero de segundos valido', () => {
  assert.ok(Number.isInteger(D.test.tiempoSegundos) && D.test.tiempoSegundos > 0);
});

test('el test diagnostico tiene preguntas con una alternativa correcta valida', () => {
  assert.ok(D.test.preguntas.length >= 1);
  D.test.preguntas.forEach((p, i) => {
    assert.ok(p.alternativas.length >= 2, `la pregunta ${i + 1} necesita al menos 2 alternativas`);
    assert.ok(p.correcta >= 0 && p.correcta < p.alternativas.length,
      `la pregunta ${i + 1} tiene "correcta" fuera de rango`);
  });
});

test('ningun texto contiene el numero de whatsapp escrito a mano', () => {
  const serializado = JSON.stringify({ ...D, contacto: {} });
  assert.ok(!serializado.includes('934894501'),
    'el número está escrito dentro de algún texto; debe salir solo de contacto.whatsapp');
});

test('no quedan textos de la oferta anterior (Ciclo Integral, PUCP, Beca 18)', () => {
  const serializado = JSON.stringify(D);
  assert.ok(!/Ciclo Integral|PUCP|Beca 18|Beca18/i.test(serializado),
    'datos.js todavía menciona la oferta anterior');
});

test('ningun texto contiene el telefono con un digito de menos', () => {
  const serializado = JSON.stringify(D);
  assert.ok(!/(?<!\d)93489450(?!\d)/.test(serializado),
    'hay un teléfono incompleto (93489450): falta el último dígito, debe ser 934 894 501');
});
