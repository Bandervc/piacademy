/* ============================================================
   nucleo.js — Funciones internas de PiAcademy.
   NO EDITES ESTE ARCHIVO. Todo lo que quieras cambiar está en datos.js
   ============================================================ */
(function (global) {
  'use strict';

  function leerRuta(objeto, ruta) {
    if (!objeto || typeof ruta !== 'string') return undefined;
    return ruta.split('.').reduce(function (actual, tramo) {
      return actual === null || actual === undefined ? undefined : actual[tramo];
    }, objeto);
  }

  function normalizarNumero(numero) {
    return String(numero || '').replace(/\D/g, '');
  }

  function aplicarPlantilla(texto, valores) {
    var datos = valores || {};
    var lineas = String(texto || '').split('\n');

    var procesadas = lineas.map(function (linea) {
      var resultado = linea.replace(/\{(\w+)\}/g, function (marcador, clave) {
        var valor = datos[clave];
        if (valor === undefined || valor === null || valor === '') return marcador;
        return String(valor);
      });
      // Si quedó algún marcador sin valor, la línea entera se descarta.
      return /\{\w+\}/.test(resultado) ? null : resultado;
    });

    return procesadas.filter(function (linea) { return linea !== null; }).join('\n').trim();
  }

  function urlWhatsApp(numero, mensaje) {
    var base = 'https://wa.me/' + normalizarNumero(numero);
    if (!mensaje) return base;
    return base + '?text=' + encodeURIComponent(mensaje);
  }

  function enlaceTelefono(numero) {
    return 'tel:+' + normalizarNumero(numero);
  }

  function dosDigitos(n) {
    return String(n).padStart(2, '0');
  }

  function tiempoRestante(fechaLimite, ahora) {
    var vacio = { vencido: true, dias: 0, horas: 0, minutos: 0, segundos: 0 };
    var limite = new Date(fechaLimite);
    if (isNaN(limite.getTime())) return vacio;

    var referencia = ahora instanceof Date ? ahora : new Date();
    var restante = Math.floor((limite.getTime() - referencia.getTime()) / 1000);
    if (restante <= 0) return vacio;

    return {
      vencido: false,
      dias: Math.floor(restante / 86400),
      horas: Math.floor((restante % 86400) / 3600),
      minutos: Math.floor((restante % 3600) / 60),
      segundos: restante % 60,
    };
  }

  // --- Matrícula: aulas, precios y formas de pago según la fecha ---------
  // Los precios también están escritos en index.html (es lo que leen Google
  // y Meta). Una prueba automática comprueba que ambos coincidan: si cambias
  // un precio, cámbialo en los dos sitios.
  var LIMITE_PRONTO_PAGO = '2026-12-28T23:59:00-05:00';
  var INICIO_POR_SEMANAS = '2027-01-11T00:00:00-05:00';
  var CIERRE_MATRICULAS = '2027-02-05T23:59:00-05:00';

  var AULAS = {
    kids: {
      nombre: 'Ciclo Kids',
      grados: ['4.° de primaria', '5.° de primaria', '6.° de primaria'],
      regular: 180, pronto: 135, cuotas: [90, 90], preVeranoGratis: false,
      semanas: [160, 140, 120, 100],
    },
    escolar: {
      nombre: 'Mate Cero Escolar',
      grados: ['1.° de secundaria', '2.° de secundaria', '3.° de secundaria'],
      regular: 225, pronto: 170, cuotas: [115, 110], preVeranoGratis: true,
      semanas: [200, 175, 150, 125],
    },
    preformativo: {
      nombre: 'Mate Cero Pre-Formativo',
      grados: ['4.° de secundaria', '5.° de secundaria', 'Egresado(a)'],
      regular: 270, pronto: 200, cuotas: [135, 135], preVeranoGratis: true,
      semanas: [240, 210, 180, 150],
    },
  };

  var SEMANAS = [
    { desde: '2027-01-11T00:00:00-05:00', etiqueta: '11 de enero' },
    { desde: '2027-01-18T00:00:00-05:00', etiqueta: '18 de enero' },
    { desde: '2027-01-25T00:00:00-05:00', etiqueta: '25 de enero' },
    { desde: '2027-02-01T00:00:00-05:00', etiqueta: '1 de febrero' },
  ];

  // Formas de pago disponibles hoy para un aula. Lista vacía = matrículas
  // cerradas (o aula desconocida). "monto" es lo que se paga ahora.
  function opcionesPago(aulaId, ahora) {
    var aula = AULAS[aulaId];
    if (!aula) return [];
    var t = (ahora instanceof Date ? ahora : new Date()).getTime();
    if (t > new Date(CIERRE_MATRICULAS).getTime()) return [];

    var opciones = [];
    if (t < new Date(INICIO_POR_SEMANAS).getTime()) {
      if (t <= new Date(LIMITE_PRONTO_PAGO).getTime()) {
        opciones.push({
          id: 'pronto',
          etiqueta: 'Pronto pago (pago único)',
          monto: aula.pronto,
          detalle: 'Ahorras S/ ' + (aula.regular - aula.pronto) + ' (precio regular S/ ' + aula.regular + ')' +
            (aula.preVeranoGratis ? '. Incluye el Pre-Verano Sabatino gratis' : ''),
        });
      } else {
        opciones.push({
          id: 'regular',
          etiqueta: 'Pago único',
          monto: aula.regular,
          detalle: 'Precio regular del ciclo completo',
        });
      }
      opciones.push({
        id: 'cuotas',
        etiqueta: '2 cuotas, sin recargo',
        monto: aula.cuotas[0],
        detalle: 'Hoy pagas S/ ' + aula.cuotas[0] + ' y la segunda cuota (S/ ' + aula.cuotas[1] + ') vence el 1 de febrero',
      });
    } else {
      var indice = 0;
      SEMANAS.forEach(function (semana, i) {
        if (t >= new Date(semana.desde).getTime()) indice = i;
      });
      opciones.push({
        id: 'semanas',
        etiqueta: 'Pago por semanas restantes',
        monto: aula.semanas[indice],
        detalle: 'Precio de la semana del ' + SEMANAS[indice].etiqueta,
      });
    }
    return opciones;
  }

  // Mensaje del enlace "Continuar por WhatsApp" del formulario, para quien
  // prefiere consultar antes de matricularse. Cada aula conserva su código
  // de origen (W1 a W3); sin aula elegida se usa el general (W5).
  var CONSULTAS = {
    kids: 'Hola, quiero info del Ciclo Kids de verano (W1)',
    escolar: 'Hola, quiero info de Mate Cero Escolar (W2)',
    preformativo: 'Hola, quiero info del Pre-Formativo de verano (W3)',
  };
  function mensajeConsulta(aulaId) {
    return CONSULTAS[aulaId] || 'Hola, quiero info del ciclo de verano (W5)';
  }

  // Datos que se recuerdan dentro del mensaje de WhatsApp.
  var DATOS_PAGO = { numero: '934894501', titular: 'Bander Vargas' };

  // Mensaje de WhatsApp con los datos de la matrícula. Deja claro que falta
  // la captura del pago, repite el número y el titular, y termina con (W8),
  // el código de origen de las matrículas hechas desde la web.
  function mensajeMatricula(v) {
    var lineas = [
      'Hola, quiero confirmar mi matrícula del Ciclo Verano 2027.',
      '',
      '*Mis datos:*',
      '- Alumno(a): ' + v.alumno,
      '- Aula: ' + v.aula,
      '- Grado: ' + v.grado,
      '- Apoderado: ' + v.apoderado,
      '- WhatsApp de contacto: ' + v.telefono,
      '- Forma de pago: ' + v.forma,
      '- Monto: S/ ' + v.monto + ' por ' + v.metodo,
      '',
      '*Pendiente de enviar la captura del pago.*',
      '',
      'Datos de ' + v.metodo + ':',
      '- Número: ' + DATOS_PAGO.numero,
      '- Titular: ' + DATOS_PAGO.titular,
      '',
      '(W8)',
    ];
    return lineas.join('\n');
  }

  function validarDatos(datos) {
    var problemas = [];
    var whatsapp = normalizarNumero(leerRuta(datos, 'contacto.whatsapp'));

    if (whatsapp.length < 9) {
      problemas.push('Falta el número de WhatsApp o está incompleto. Revisa "contacto.whatsapp" en datos.js: debe llevar código de país y solo dígitos, por ejemplo "51934894501".');
    }
    return problemas;
  }

  global.PiNucleo = {
    leerRuta: leerRuta,
    normalizarNumero: normalizarNumero,
    aplicarPlantilla: aplicarPlantilla,
    urlWhatsApp: urlWhatsApp,
    enlaceTelefono: enlaceTelefono,
    dosDigitos: dosDigitos,
    tiempoRestante: tiempoRestante,
    validarDatos: validarDatos,
    AULAS: AULAS,
    SEMANAS: SEMANAS,
    opcionesPago: opcionesPago,
    mensajeMatricula: mensajeMatricula,
    mensajeConsulta: mensajeConsulta,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
