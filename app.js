/* ============================================================
   app.js — Motor de la página PiAcademy.
   NO EDITES ESTE ARCHIVO. Todo el contenido está en datos.js
   ============================================================ */
(function () {
  'use strict';

  var N = window.PiNucleo;

  function mostrarAviso(problemas) {
    var aviso = document.createElement('div');
    aviso.setAttribute('role', 'alert');
    aviso.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#B91C1C;color:#fff;padding:16px;font:14px/1.5 system-ui,sans-serif';
    aviso.innerHTML = '<strong>⚠️ Hay un problema en datos.js</strong><ul style="margin:8px 0 0 20px">' +
      problemas.map(function (p) { return '<li>' + p + '</li>'; }).join('') +
      '</ul><p style="margin-top:8px;opacity:.85">Corrige el archivo, guarda y actualiza la página (F5). Con F12 → Consola puedes ver la línea exacta.</p>';
    document.body.prepend(aviso);
  }

  // --- Vinculación de textos y atributos ---------------------------------

  function bindTexto(datos, raiz) {
    raiz.querySelectorAll('[data-dato]').forEach(function (el) {
      var valor = N.leerRuta(datos, el.dataset.dato);
      if (valor !== undefined && valor !== null) el.textContent = String(valor);
    });
    raiz.querySelectorAll('[data-html]').forEach(function (el) {
      var valor = N.leerRuta(datos, el.dataset.html);
      if (valor !== undefined && valor !== null) el.innerHTML = String(valor);
    });
  }

  function bindAtributo(datos, raiz) {
    raiz.querySelectorAll('[data-attr]').forEach(function (el) {
      el.dataset.attr.split(';').forEach(function (par) {
        var partes = par.split(':');
        var atributo = partes[0].trim();
        var valor = N.leerRuta(datos, partes.slice(1).join(':').trim());
        if (valor !== undefined && valor !== null && valor !== '') el.setAttribute(atributo, valor);
      });
    });
  }

  // Valores que cualquier mensaje de WhatsApp puede insertar con {precio} o
  // {precioNormal}. Se leen de datos.js, así el mensaje nunca se desincroniza
  // del precio real aunque lo cambies desde el panel.
  function valoresComunes(datos) {
    var precio = datos.precio || {};
    return { precio: precio.promocional, precioNormal: precio.normal };
  }

  function bindWhatsApp(datos, raiz) {
    raiz.querySelectorAll('[data-wa]').forEach(function (el) {
      var mensaje = N.aplicarPlantilla((datos.mensajes || {})[el.dataset.wa] || '', valoresComunes(datos));
      el.setAttribute('href', N.urlWhatsApp(datos.contacto.whatsapp, mensaje));
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    });
  }

  function bindCondicion(datos, raiz) {
    raiz.querySelectorAll('[data-si]').forEach(function (el) {
      var valor = N.leerRuta(datos, el.dataset.si);
      var vacio = !valor || (Array.isArray(valor) && valor.length === 0);
      if (vacio) el.remove();
    });
  }

  function bindLista(datos, raiz) {
    raiz.querySelectorAll('[data-lista]').forEach(function (contenedor) {
      var items = N.leerRuta(datos, contenedor.dataset.lista);
      var plantilla = contenedor.querySelector('template');
      if (!plantilla) return;
      if (!Array.isArray(items) || items.length === 0) { contenedor.remove(); return; }

      items.forEach(function (item, indice) {
        var copia = plantilla.content.cloneNode(true);

        copia.querySelectorAll('[data-campo]').forEach(function (el) {
          var valor = N.leerRuta(item, el.dataset.campo);
          if (valor !== undefined && valor !== null) el.textContent = String(valor);
        });
        copia.querySelectorAll('[data-campo-html]').forEach(function (el) {
          var valor = N.leerRuta(item, el.dataset.campoHtml);
          if (valor !== undefined && valor !== null) el.innerHTML = String(valor);
        });
        copia.querySelectorAll('[data-campo-attr]').forEach(function (el) {
          el.dataset.campoAttr.split(';').forEach(function (par) {
            var partes = par.split(':');
            var valor = N.leerRuta(item, partes.slice(1).join(':').trim());
            if (valor !== undefined && valor !== null && valor !== '') {
              el.setAttribute(partes[0].trim(), valor);
            }
          });
        });
        copia.querySelectorAll('[data-campo-lista]').forEach(function (sub) {
          var subItems = N.leerRuta(item, sub.dataset.campoLista) || [];
          var subPlantilla = sub.querySelector('template');
          if (!subPlantilla) return;
          subItems.forEach(function (texto) {
            var subCopia = subPlantilla.content.cloneNode(true);
            var destino = subCopia.querySelector('[data-campo-texto]');
            if (destino) destino.innerHTML = String(texto);
            sub.appendChild(subCopia);
          });
          subPlantilla.remove();
        });
        copia.querySelectorAll('[data-campo-wa]').forEach(function (el) {
          var mensaje = N.aplicarPlantilla((datos.mensajes || {})[item[el.dataset.campoWa]] || '', valoresComunes(datos));
          el.setAttribute('href', N.urlWhatsApp(datos.contacto.whatsapp, mensaje));
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener');
        });
        copia.querySelectorAll('[data-indice]').forEach(function (el) {
          el.dataset.indice = String(indice);
        });

        contenedor.appendChild(copia);
      });

      plantilla.remove();
    });
  }

  // --- API que usan otras partes de la página ---------------------------

  function mensajeWhatsApp(clave, valores) {
    return N.aplicarPlantilla((window.DATOS.mensajes || {})[clave] || '', valores || {});
  }

  function abrirWhatsApp(clave, valores) {
    var url = N.urlWhatsApp(window.DATOS.contacto.whatsapp, mensajeWhatsApp(clave, valores));
    window.open(url, '_blank', 'noopener');
  }

  window.PiApp = {
    mensajeWhatsApp: mensajeWhatsApp,
    abrirWhatsApp: abrirWhatsApp,
    modulos: [],
  };

  // --- Cuenta regresiva del pronto pago ------------------------------------
  // La fecha límite vive en index.html (data-limite="2026-12-28T23:59:00-05:00",
  // 11:59 p. m. hora de Lima). El HTML ya trae el texto con la fecha; este
  // módulo solo muestra los días, horas, minutos y segundos que faltan. Al
  // vencer, oculta la cuenta y marca las cajas de pronto pago como terminadas,
  // para que la página no siga ofreciendo un precio que ya no vale.
  function iniciarContador() {
    var bloque = document.getElementById('bloqueContador');
    if (!bloque) return;
    var limite = bloque.getAttribute('data-limite');
    var restante = document.getElementById('contadorRestante');
    var campos = {
      dias: document.getElementById('cd-days'),
      horas: document.getElementById('cd-hours'),
      minutos: document.getElementById('cd-mins'),
      segundos: document.getElementById('cd-secs'),
    };
    if (!limite || !restante || !campos.dias) return;

    var temporizador = null;

    function terminar() {
      if (temporizador) clearInterval(temporizador);
      restante.classList.add('hidden');
      var destacado = document.getElementById('destacadoDescuento');
      if (destacado) destacado.classList.add('hidden');
      var texto = document.getElementById('textoProntoPago');
      if (texto) {
        texto.textContent = 'El pronto pago terminó el 28 de diciembre.';
        texto.classList.remove('mt-4', 'pt-4', 'border-t', 'border-amber-200');
      }
      bloque.classList.remove('bg-amber-50', 'border-amber-300', 'shadow-lg', 'shadow-amber-200/50');
      bloque.classList.add('bg-slate-100', 'border-slate-200');
      document.querySelectorAll('[data-pronto-pago]').forEach(function (caja) {
        caja.classList.add('opacity-60');
        if (caja.querySelector('.js-pronto-terminado')) return;
        var etiqueta = document.createElement('p');
        etiqueta.className = 'js-pronto-terminado mt-2 text-xs font-black uppercase text-rose-700';
        etiqueta.textContent = 'Terminó el 28 de diciembre';
        caja.appendChild(etiqueta);
      });
    }

    function actualizar() {
      var t = N.tiempoRestante(limite, new Date());
      if (t.vencido) { terminar(); return; }
      campos.dias.textContent = String(t.dias);
      campos.horas.textContent = N.dosDigitos(t.horas);
      campos.minutos.textContent = N.dosDigitos(t.minutos);
      campos.segundos.textContent = N.dosDigitos(t.segundos);
      restante.classList.remove('hidden');
    }

    actualizar();
    if (!N.tiempoRestante(limite, new Date()).vencido) temporizador = setInterval(actualizar, 1000);
  }

  window.PiApp.modulos.push(iniciarContador);

  // --- Acento de color en las tarjetas de audiencia (morado / ámbar) ------

  function iniciarAcentosAudiencia() {
    document.querySelectorAll('#audiencia [data-acento="ambar"]').forEach(function (tarjeta) {
      var blur = tarjeta.querySelector('.js-acento-blur');
      var icono = tarjeta.querySelector('.js-acento-icono');
      var etiqueta = tarjeta.querySelector('.js-acento-etiqueta');
      if (blur) { blur.classList.remove('bg-purple-200/40'); blur.classList.add('bg-amber-200/40'); }
      if (icono) { icono.classList.remove('bg-brand-purple', 'text-white'); icono.classList.add('bg-brand-amber', 'text-slate-950'); }
      if (etiqueta) { etiqueta.classList.remove('text-brand-purple'); etiqueta.classList.add('text-brand-amber'); }
    });
  }

  window.PiApp.modulos.push(iniciarAcentosAudiencia);

  // --- Pestañas del temario (cursos) --------------------------------------

  function iniciarPestanasCursos() {
    var pestanas = Array.prototype.slice.call(document.querySelectorAll('.pestana-curso'));
    var paneles = Array.prototype.slice.call(document.querySelectorAll('.panel-curso'));
    if (!pestanas.length) return;

    function activar(clave) {
      pestanas.forEach(function (boton) {
        var activa = boton.dataset.clave === clave;
        boton.classList.toggle('bg-brand-purple', activa);
        boton.classList.toggle('text-white', activa);
        boton.classList.toggle('bg-slate-100', !activa);
        boton.classList.toggle('text-slate-700', !activa);
        boton.setAttribute('aria-selected', activa ? 'true' : 'false');
      });
      paneles.forEach(function (panel) {
        panel.classList.toggle('hidden', panel.dataset.clave !== clave);
      });
    }

    pestanas.forEach(function (boton) {
      boton.addEventListener('click', function () { activar(boton.dataset.clave); });
    });

    activar(pestanas[0].dataset.clave);
  }

  window.PiApp.modulos.push(iniciarPestanasCursos);

  // --- Test de nivel (preguntas generadas desde datos.js) -----------------

  function iniciarTest(datos) {
    // La página test.html tiene su propio controlador dedicado del test
    // (con cronómetro y KaTeX). Si está presente, este módulo no debe correr
    // para no duplicar la lógica ni romper el conteo de aciertos.
    if (window.PI_TEST_PROPIO) return;
    var contenedor = document.getElementById('preguntaTest');
    var quizStart   = document.getElementById('quizStart');
    var quizArea    = document.getElementById('quizArea');
    var quizResult  = document.getElementById('quizResult');
    var feedback    = document.getElementById('quizFeedback');
    var btnSiguiente = document.getElementById('btnSiguiente');
    var btnIniciar  = document.getElementById('btnIniciarTest');
    if (!contenedor) return;

    var letras = ['A', 'B', 'C', 'D', 'E', 'F'];
    var preguntas = datos.test && datos.test.preguntas ? datos.test.preguntas : [];
    var total = preguntas.length;
    var paso = 0;
    var aciertos = 0;
    var yaRespondida = false;

    var progreso = document.getElementById('quizStepText');
    var quizTimerBadge = document.getElementById('quizTimerBadge');
    var quizTimerSeconds = document.getElementById('quizTimerSeconds');
    var quizTimerBar = document.getElementById('quizTimerBar');
    var quizTimerProgress = document.getElementById('quizTimerProgress');
    var quizRewardCard = document.getElementById('quizRewardCard');
    var quizRewardMsg = document.getElementById('quizRewardMsg');
    var quizRewardCode = document.getElementById('quizRewardCode');
    var btnCanjearPremio = document.getElementById('btnCanjearPremio');
    var botonAsesoria = document.getElementById('btnAsesoriaTest');
    var resultado = quizResult;

    var tiempoLimite = datos.test && datos.test.tiempoSegundos ? datos.test.tiempoSegundos : 0;
    var tiempoRestante = tiempoLimite;
    var timerInterval = null;

    function iniciarTemporizador() {
      if (!tiempoLimite || tiempoLimite <= 0) {
        if (quizTimerBadge) quizTimerBadge.classList.add('hidden');
        if (quizTimerBar) quizTimerBar.classList.add('hidden');
        return;
      }
      tiempoRestante = tiempoLimite;
      if (quizTimerBadge) { quizTimerBadge.classList.remove('hidden'); quizTimerSeconds.textContent = tiempoRestante; }
      if (quizTimerBar) quizTimerBar.classList.remove('hidden');
      if (quizTimerProgress) quizTimerProgress.style.width = '100%';
      if (timerInterval) clearInterval(timerInterval);
      timerInterval = setInterval(function () {
        tiempoRestante--;
        if (quizTimerSeconds) quizTimerSeconds.textContent = tiempoRestante;
        if (quizTimerProgress) quizTimerProgress.style.width = Math.max(0, (tiempoRestante / tiempoLimite) * 100) + '%';
        if (tiempoRestante <= 0) { clearInterval(timerInterval); terminar(true); }
      }, 1000);
    }

    function renderLatex(elemento) {
      if (!elemento) return;
      function ejecutar() {
        if (window.renderMathInElement) {
          window.renderMathInElement(elemento, {
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '\\[', right: '\\]', display: true },
              { left: '$', right: '$', display: false },
              { left: '\\(', right: '\\)', display: false },
            ],
            throwOnError: false,
          });
        }
      }
      if (window.renderMathInElement) { ejecutar(); } else { setTimeout(ejecutar, 300); setTimeout(ejecutar, 800); }
    }

    function pintarPregunta() {
      yaRespondida = false;
      var pregunta = preguntas[paso];
      if (progreso) progreso.textContent = 'Pregunta ' + (paso + 1) + ' de ' + total;
      contenedor.innerHTML = '';
      if (feedback) { feedback.classList.add('hidden'); feedback.innerHTML = ''; }
      if (btnSiguiente) btnSiguiente.classList.add('hidden');

      var titulo = document.createElement('h3');
      titulo.className = 'text-base sm:text-lg font-bold text-white mb-4 leading-relaxed';
      titulo.innerHTML = (paso + 1) + '. ' + pregunta.enunciado;
      contenedor.appendChild(titulo);

      var lista = document.createElement('div');
      lista.className = 'space-y-3';

      pregunta.alternativas.forEach(function (texto, indice) {
        var textoMostrado = texto;
        if (textoMostrado.indexOf('\\') !== -1 && textoMostrado.indexOf('\\(') === -1 && textoMostrado.indexOf('\\[') === -1 && textoMostrado.indexOf('$$') === -1) {
            textoMostrado = '\\(' + textoMostrado + '\\)';
        }
        var boton = document.createElement('button');
        boton.type = 'button';
        boton.id = 'alt-btn-' + indice;
        boton.className = 'w-full text-left bg-slate-800 hover:bg-purple-900/40 p-3.5 rounded-xl border border-slate-700 transition-colors text-sm font-medium';
        boton.innerHTML = '<strong class="text-amber-400 mr-1">' + letras[indice] + ')</strong> ' + textoMostrado;
        boton.addEventListener('click', function () { responder(indice, pregunta.correcta); });
        lista.appendChild(boton);
      });

      contenedor.appendChild(lista);
      renderLatex(contenedor);
    }

    function responder(indiceElegido, indiceCorrecta) {
      if (yaRespondida) return;
      yaRespondida = true;
      var esCorrecta = indiceElegido === indiceCorrecta;
      if (esCorrecta) aciertos++;

      preguntas[paso].alternativas.forEach(function (_, i) {
        var btn = document.getElementById('alt-btn-' + i);
        if (!btn) return;
        btn.disabled = true;
        if (i === indiceCorrecta) {
          btn.className = 'w-full text-left bg-emerald-900/60 border border-emerald-500 p-3.5 rounded-xl text-sm font-bold text-emerald-300';
        } else if (i === indiceElegido) {
          btn.className = 'w-full text-left bg-red-900/60 border border-red-500 p-3.5 rounded-xl text-sm font-bold text-red-300';
        } else {
          btn.className = 'w-full text-left bg-slate-800/60 border border-slate-700 p-3.5 rounded-xl text-sm font-medium text-slate-500';
        }
      });

      if (feedback) {
        feedback.classList.remove('hidden', 'bg-emerald-900/40', 'border-emerald-500', 'text-emerald-300', 'bg-red-900/40', 'border-red-500', 'text-red-300');
        if (esCorrecta) {
          feedback.classList.add('bg-emerald-900/40', 'border-emerald-500', 'text-emerald-300');
          feedback.innerHTML = '<i class="fa-solid fa-circle-check mr-2"></i> ¡Correcto!';
        } else {
          var txtCorrecta = preguntas[paso].alternativas[indiceCorrecta];
          feedback.classList.add('bg-red-900/40', 'border-red-500', 'text-red-300');
          feedback.innerHTML = '<i class="fa-solid fa-circle-xmark mr-2"></i> Incorrecto. La respuesta correcta es: <span class="font-black">' + letras[indiceCorrecta] + ') ' + txtCorrecta + '</span>';
          renderLatex(feedback);
        }
      }

      paso++;
      if (paso < total) {
        if (btnSiguiente) {
          var esUltima = paso === total - 1;
          btnSiguiente.innerHTML = esUltima
            ? '<span>Ver Resultado Final</span><i class="fa-solid fa-flag-checkered ml-2"></i>'
            : '<span>Siguiente Pregunta</span><i class="fa-solid fa-arrow-right ml-2"></i>';
          btnSiguiente.classList.remove('hidden');
        }
      } else {
        if (btnSiguiente) {
          btnSiguiente.innerHTML = '<span>Ver Resultado Final</span><i class="fa-solid fa-flag-checkered ml-2"></i>';
          btnSiguiente.classList.remove('hidden');
        }
      }
    }

    function terminar(porTiempo) {
      if (timerInterval) clearInterval(timerInterval);
      if (quizArea) quizArea.classList.add('hidden');
      if (progreso) progreso.textContent = porTiempo ? '¡Tiempo agotado!' : 'Resultado final';
      document.getElementById('correctCount').textContent = aciertos;
      document.getElementById('totalCount').textContent = total;

      var premios = (datos.test && datos.test.premios) ? datos.test.premios : [];
      var premioGanado = null;
      for (var i = 0; i < premios.length; i++) {
        var p = premios[i];
        if (aciertos >= p.minAciertos && aciertos <= p.maxAciertos) { premioGanado = p; break; }
      }

      if (premioGanado && quizRewardCard) {
        quizRewardCard.classList.remove('hidden');
        if (quizRewardMsg) quizRewardMsg.textContent = premioGanado.mensaje;
        if (quizRewardCode) quizRewardCode.textContent = premioGanado.codigo;
        if (btnCanjearPremio) {
          btnCanjearPremio.onclick = function () {
            if (window.abrirInscripcion) window.abrirInscripcion('Test de Nivel');
            var inputCod = document.getElementById('discountCode');
            var btnApply = document.getElementById('btnApplyCode');
            if (inputCod && btnApply) { inputCod.value = premioGanado.codigo; btnApply.click(); }
          };
        }
      } else if (quizRewardCard) {
        quizRewardCard.classList.add('hidden');
      }

      if (botonAsesoria) {
        botonAsesoria.setAttribute('href', N.urlWhatsApp(
          datos.contacto.whatsapp,
          window.PiApp.mensajeWhatsApp('testCompletado', { aciertos: aciertos, total: total })
        ));
      }
      if (resultado) resultado.classList.remove('hidden');
    }

    function reiniciar() {
      paso = 0;
      aciertos = 0;
      yaRespondida = false;
      if (resultado) resultado.classList.add('hidden');
      if (quizRewardCard) quizRewardCard.classList.add('hidden');
      if (quizArea) quizArea.classList.remove('hidden');
      iniciarTemporizador();
      pintarPregunta();
    }

    if (btnIniciar) {
      btnIniciar.addEventListener('click', function () {
        if (quizStart) quizStart.classList.add('hidden');
        if (quizArea) quizArea.classList.remove('hidden');
        iniciarTemporizador();
        pintarPregunta();
      });
    }

    if (btnSiguiente) {
      btnSiguiente.addEventListener('click', function () {
        if (paso < total) {
          pintarPregunta();
        } else {
          terminar(false);
        }
      });
    }

    var btnRepetir = document.getElementById('btnRepetirTest');
    if (btnRepetir) {
      btnRepetir.addEventListener('click', function () { reiniciar(); });
    }
  }

  window.PiApp.modulos.push(iniciarTest);

  // --- Encabezados y títulos (datos.textos) --------------------------------
  // DESACTIVADO para el Ciclo Verano 2027: los títulos ahora están escritos
  // en index.html para que Google y Meta los lean sin JavaScript. Si esto
  // siguiera activo, pisaría el h1 y el subtítulo con los textos viejos de
  // datos.textos (Ciclo Integral PUCP y Beca 18).


  // --- Códigos de descuento --------------------------------------------------

  var estadoPago = {
    nombre: '',
    telefono: '',
    modalidad: '',
    turno: '',
    origen: '',
    codigoAplicado: '',
    descuento: 0,
    montoFinal: 0,
    metodoSeleccionado: 'yape',
  };

  function iniciarCodigosDescuento(datos) {
    var btnAplicar = document.getElementById('btnApplyCode');
    var inputCodigo = document.getElementById('discountCode');
    var feedback = document.getElementById('discountFeedback');
    var precioFinal = document.getElementById('enrollFinalPrice');
    var badge = document.getElementById('enrollDiscountBadge');
    var badgeTexto = document.getElementById('enrollDiscountText');
    if (!btnAplicar || !inputCodigo) return;

    var precioBase = datos.precio.promocional;
    precioFinal.textContent = precioBase;
    estadoPago.montoFinal = precioBase;

    function mostrarFeedback(mensaje, esExito) {
      feedback.classList.remove('hidden', 'bg-emerald-100', 'text-emerald-700', 'bg-red-100', 'text-red-700');
      if (esExito) {
        feedback.classList.add('bg-emerald-100', 'text-emerald-700');
        feedback.innerHTML = '<i class="fa-solid fa-circle-check"></i> ' + mensaje;
      } else {
        feedback.classList.add('bg-red-100', 'text-red-700');
        feedback.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> ' + mensaje;
      }
    }

    // Deja el precio sin descuento y limpia el estado del código.
    function resetearCodigo() {
      estadoPago.codigoAplicado = '';
      estadoPago.descuento = 0;
      estadoPago.montoFinal = precioBase;
      precioFinal.textContent = precioBase;
      badge.classList.add('hidden');
      document.getElementById('appliedCode').value = '';
      document.getElementById('appliedDiscount').value = '0';
    }

    // Aplica un código. opciones.desdeTest = true permite usar los códigos
    // "solo test" (los otorga el test); a mano esos códigos se rechazan.
    function aplicarCodigo(texto, opciones) {
      opciones = opciones || {};
      texto = String(texto || '').trim().toUpperCase();
      if (!texto) {
        mostrarFeedback('Escribe un código primero.', false);
        return false;
      }

      var codigos = datos.codigos || [];
      var encontrado = null;
      for (var i = 0; i < codigos.length; i++) {
        if (codigos[i].codigo.toUpperCase() === texto) { encontrado = codigos[i]; break; }
      }

      if (!encontrado) {
        mostrarFeedback('Código "' + texto + '" no válido. Verifica e intenta de nuevo.', false);
        resetearCodigo();
        return false;
      }

      // Los códigos "solo test" únicamente se obtienen resolviendo el test.
      if (encontrado.soloTest && !opciones.desdeTest) {
        mostrarFeedback('El código "' + texto + '" solo se obtiene resolviendo el test de nivel 📝', false);
        resetearCodigo();
        return false;
      }

      if (encontrado.vence) {
        var hoy = new Date();
        var vence = new Date(encontrado.vence + 'T23:59:59');
        if (hoy > vence) {
          mostrarFeedback('El código "' + texto + '" ya expiró. Solicita uno nuevo en nuestros lives.', false);
          resetearCodigo();
          return false;
        }
      }

      var nuevoMonto = Math.max(0, precioBase - encontrado.descuento);
      estadoPago.codigoAplicado = texto;
      estadoPago.descuento = encontrado.descuento;
      estadoPago.montoFinal = nuevoMonto;
      precioFinal.textContent = nuevoMonto;
      document.getElementById('appliedCode').value = texto;
      document.getElementById('appliedDiscount').value = String(encontrado.descuento);

      mostrarFeedback('¡Código aplicado! ' + encontrado.descripcion + ' — Ahorras S/' + encontrado.descuento, true);
      badge.classList.remove('hidden');
      badgeTexto.textContent = encontrado.descripcion + ' (código ' + texto + ')';
      return true;
    }

    btnAplicar.addEventListener('click', function () {
      aplicarCodigo(inputCodigo.value, { desdeTest: false });
    });

    // Permitir Enter en el campo de código
    inputCodigo.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); btnAplicar.click(); }
    });

    // Vía de confianza para el flujo del test (C-3): aplica un código otorgado
    // aunque sea "solo test".
    window.PiApp.aplicarCodigoDescuento = function (texto) {
      return aplicarCodigo(texto, { desdeTest: true });
    };
  }

  window.PiApp.modulos.push(iniciarCodigosDescuento);

  // --- Modal de inscripción (modificado: ahora va al paso de pago) ----------

  function iniciarModal(datos) {
    var modal = document.getElementById('enrollModal');
    var formulario = document.getElementById('enrollForm');
    if (!modal || !formulario) return;

    var ultimoFoco = null;

    function abrir(origen) {
      document.getElementById('modalOrigin').value = origen || 'General';
      ultimoFoco = document.activeElement;
      modal.classList.remove('hidden');
      document.getElementById('studentName').focus();
    }

    function cerrar() {
      modal.classList.add('hidden');
      if (ultimoFoco) ultimoFoco.focus();
    }

    modal.querySelectorAll('[data-cerrar-modal]').forEach(function (boton) {
      boton.addEventListener('click', cerrar);
    });

    modal.addEventListener('click', function (evento) {
      if (evento.target === modal) cerrar();
    });

    document.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape' && !modal.classList.contains('hidden')) cerrar();
    });

    formulario.addEventListener('submit', function (evento) {
      evento.preventDefault();
      var turno = formulario.querySelector('input[name="turno"]:checked');

      // Guardar datos del alumno para el paso de pago
      estadoPago.nombre = document.getElementById('studentName').value.trim();
      estadoPago.telefono = document.getElementById('studentPhone').value.trim();
      estadoPago.modalidad = document.getElementById('studentTarget').value;
      estadoPago.turno = turno ? turno.value : '';
      estadoPago.origen = document.getElementById('modalOrigin').value;

      // Si no se aplicó precio explícitamente, usar el precio promocional
      if (!estadoPago.montoFinal) {
        estadoPago.montoFinal = datos.precio.promocional;
      }

      // Meta: el alumno dejó sus datos. Este es el evento por el que conviene
      // optimizar una campaña, no la simple visita.
      if (window.PiApp.evento) {
        window.PiApp.evento('Lead', {
          content_name: 'Ciclo Integral',
          value: estadoPago.montoFinal,
          currency: 'PEN'
        });
      }

      // Cerrar modal de inscripción y abrir modal de pago
      cerrar();
      abrirModalPago(datos);
    });

    // Configurar turnos disponibles / cupos llenos
    var turnos = datos.horarios || [];
    var primerHabilitado = null;
    formulario.querySelectorAll('input[name="turno"]').forEach(function (radio, idx) {
      var item = turnos[idx];
      if (item && item.disponible === false) {
        radio.disabled = true;
        var parentLabel = radio.closest('label');
        if (parentLabel) {
          parentLabel.classList.add('opacity-50', 'bg-slate-100', 'cursor-not-allowed');
          parentLabel.classList.remove('hover:bg-purple-50', 'cursor-pointer');
          if (!parentLabel.querySelector('.js-cupo-lleno')) {
            var badge = document.createElement('span');
            badge.className = 'js-cupo-lleno w-full text-right text-[10px] font-black uppercase text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded';
            badge.textContent = 'Cupos Llenos';
            parentLabel.appendChild(badge);
          }
        }
      } else if (!primerHabilitado && radio && !radio.disabled) {
        primerHabilitado = radio;
      }
    });

    if (primerHabilitado) primerHabilitado.checked = true;

    window.abrirInscripcion = abrir;
  }

  window.PiApp.modulos.push(iniciarModal);

  // --- Modal de pago (Yape / Plin) ------------------------------------------

  function abrirModalPago(datos) {
    var modal = document.getElementById('paymentModal');
    if (!modal) return;

    // Actualizar monto
    document.getElementById('paymentAmount').textContent = estadoPago.montoFinal;
    document.getElementById('stepAmount').textContent = estadoPago.montoFinal;

    // Mostrar badge de descuento si aplica
    var badgePago = document.getElementById('paymentDiscountBadge');
    var badgePagoTexto = document.getElementById('paymentDiscountText');
    if (estadoPago.codigoAplicado) {
      badgePago.classList.remove('hidden');
      badgePagoTexto.textContent = 'Código ' + estadoPago.codigoAplicado + ' aplicado (-S/' + estadoPago.descuento + ')';
    } else {
      badgePago.classList.add('hidden');
    }

    // Activar tab Yape por defecto
    activarTab('yape', datos);

    // Construir link de WhatsApp para el voucher
    actualizarLinkVoucher(datos);

    modal.classList.remove('hidden');

    // Meta: llegó a la pantalla de pago, el paso más cercano a la matrícula.
    if (window.PiApp.evento) {
      window.PiApp.evento('InitiateCheckout', {
        content_name: 'Ciclo Integral',
        value: estadoPago.montoFinal,
        currency: 'PEN'
      });
    }
  }

  function activarTab(tab, datos) {
    estadoPago.metodoSeleccionado = tab;
    var pago = datos.pago[tab];

    // Actualizar tabs
    document.querySelectorAll('.pay-tab').forEach(function (btn) {
      btn.dataset.active = btn.dataset.tab === tab ? 'true' : 'false';
    });

    // Actualizar contenido
    var nombreMetodo = tab === 'yape' ? 'Yape' : 'Plin';
    document.getElementById('payMethodLabel').textContent = 'Número ' + nombreMetodo + ':';
    document.getElementById('payPhoneNumber').textContent = pago.numeroVisible;
    document.getElementById('payTitular').textContent = pago.titular;
    document.getElementById('stepAppName').textContent = nombreMetodo;

    // QR
    var qrContainer = document.getElementById('payQrContainer');
    var qrImage = document.getElementById('payQrImage');
    if (pago.qrImagen) {
      qrImage.src = pago.qrImagen;
      qrImage.alt = 'QR ' + nombreMetodo;
      qrContainer.classList.remove('hidden');
    } else {
      qrContainer.classList.add('hidden');
    }

    // Ocultar feedback de copiado
    document.getElementById('copyFeedback').classList.add('hidden');

    // Actualizar link de voucher
    actualizarLinkVoucher(datos);
  }

  function actualizarLinkVoucher(datos) {
    var metodoNombre = estadoPago.metodoSeleccionado === 'yape' ? 'Yape' : 'Plin';
    var btnVoucher = document.getElementById('btnSendVoucher');
    var mensaje = window.PiApp.mensajeWhatsApp('confirmacionPago', {
      metodo: metodoNombre,
      nombre: estadoPago.nombre,
      telefono: estadoPago.telefono,
      modalidad: estadoPago.modalidad,
      turno: estadoPago.turno,
      monto: String(estadoPago.montoFinal),
      codigo: estadoPago.codigoAplicado || 'Ninguno',
    });
    btnVoucher.setAttribute('href', N.urlWhatsApp(datos.contacto.whatsapp, mensaje));
  }

  function iniciarModalPago(datos) {
    var modal = document.getElementById('paymentModal');
    if (!modal) return;

    // Cerrar modal
    document.getElementById('paymentModalClose').addEventListener('click', function () {
      modal.classList.add('hidden');
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.classList.add('hidden');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) modal.classList.add('hidden');
    });

    // Botón volver
    document.getElementById('paymentModalBack').addEventListener('click', function () {
      modal.classList.add('hidden');
      // Reabrir modal de inscripción
      var enrollModal = document.getElementById('enrollModal');
      if (enrollModal) enrollModal.classList.remove('hidden');
    });

    // Tabs Yape / Plin
    document.querySelectorAll('.pay-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activarTab(btn.dataset.tab, datos);
      });
    });

    // Copiar número
    var btnCopy = document.getElementById('btnCopyNumber');
    var copyFeedback = document.getElementById('copyFeedback');
    var copyIcon = document.getElementById('copyIcon');
    var copyTextEl = document.getElementById('copyText');
    var feedbackTimer = null;

    btnCopy.addEventListener('click', function () {
      var pago = datos.pago[estadoPago.metodoSeleccionado];
      var numero = pago.numero;

      function mostrarCopiado() {
        copyFeedback.classList.remove('hidden');
        copyIcon.className = 'fa-solid fa-circle-check text-lg';
        if (copyTextEl) copyTextEl.textContent = '¡Copiado!';

        if (feedbackTimer) clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(function () {
          copyFeedback.classList.add('hidden');
          copyIcon.className = 'fa-regular fa-copy text-lg';
          if (copyTextEl) copyTextEl.textContent = 'Copiar';
        }, 3000);
      }

      // Intentar usar clipboard API moderna
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(numero).then(mostrarCopiado).catch(function () {
          // Fallback para navegadores sin soporte
          copiarFallback(numero);
          mostrarCopiado();
        });
      } else {
        copiarFallback(numero);
        mostrarCopiado();
      }
    });
  }

  // Fallback para copiar al portapapeles en navegadores antiguos
  function copiarFallback(texto) {
    var ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* silenciar */ }
    document.body.removeChild(ta);
  }

  window.PiApp.modulos.push(iniciarModalPago);

  // --- Matrícula: formulario + pago por Yape/Plin + WhatsApp (W8) ----------
  // El markup vive en index.html (#modalMatricula) y los precios en nucleo.js
  // (opcionesPago). Paso 1: datos del alumno(a) y forma de pago, que depende
  // de la fecha de hoy. Paso 2: Yape o Plin y un botón que abre WhatsApp con
  // los datos escritos, para que solo falte adjuntar la captura del pago.
  function iniciarMatricula(datos) {
    var modal = document.getElementById('modalMatricula');
    if (!modal) return;

    function el(id) { return document.getElementById(id); }
    var paso1 = el('matPaso1');
    var paso2 = el('matPaso2');
    var form = el('matForm');
    var selAula = el('matAula');
    var selGrado = el('matGrado');
    var lista = el('matFormasLista');
    var aviso = el('matFormasAviso');
    var resumen = el('matResumen');
    var error = el('matError');
    var botonContinuar = el('matContinuar');

    var METODOS = {
      yape: { nombre: 'Yape', qr: 'qr-yape.png' },
      plin: { nombre: 'Plin', qr: 'qr-plin.png' },
    };
    var metodo = 'yape';
    var ultimoFoco = null;
    var pedido = null;   // lo que se manda por WhatsApp

    function mostrarError(texto) {
      error.textContent = texto || '';
      error.classList.toggle('hidden', !texto);
    }

    function opcionElegida(opciones) {
      var radio = form.querySelector('input[name="matForma"]:checked');
      if (!radio) return null;
      for (var i = 0; i < opciones.length; i++) { if (opciones[i].id === radio.value) return opciones[i]; }
      return null;
    }

    var opcionesActuales = [];

    function mostrarMonto() {
      var opcion = opcionElegida(opcionesActuales);
      el('matMonto').textContent = opcion ? String(opcion.monto) : '0';
      resumen.classList.toggle('hidden', !opcion);
    }

    function poblarGrados() {
      var aula = N.AULAS[selAula.value];
      selGrado.innerHTML = '';
      var vacio = document.createElement('option');
      vacio.value = '';
      vacio.textContent = aula ? 'Elige el grado' : 'Primero elige el aula';
      selGrado.appendChild(vacio);
      if (aula) {
        aula.grados.forEach(function (g) {
          var o = document.createElement('option');
          o.value = g; o.textContent = g;
          selGrado.appendChild(o);
        });
      }
      selGrado.disabled = !aula;
    }

    function poblarFormas() {
      lista.innerHTML = '';
      opcionesActuales = N.opcionesPago(selAula.value, new Date());
      if (!N.AULAS[selAula.value]) {
        aviso.textContent = 'Elige el aula para ver las formas de pago y los montos.';
        aviso.classList.remove('hidden');
        botonContinuar.disabled = false;
        botonContinuar.classList.remove('opacity-50', 'cursor-not-allowed');
        mostrarMonto();
        return;
      }
      if (!opcionesActuales.length) {
        aviso.textContent = 'Las matrículas por la web cerraron el 5 de febrero. Escríbenos por WhatsApp y vemos si aún hay vacantes.';
        aviso.classList.remove('hidden');
        botonContinuar.disabled = true;
        botonContinuar.classList.add('opacity-50', 'cursor-not-allowed');
        mostrarMonto();
        return;
      }
      aviso.classList.add('hidden');
      botonContinuar.disabled = false;
      botonContinuar.classList.remove('opacity-50', 'cursor-not-allowed');

      opcionesActuales.forEach(function (op, i) {
        var etiqueta = document.createElement('label');
        etiqueta.className = 'flex items-start gap-3 border border-slate-200 rounded-xl p-3 cursor-pointer hover:bg-purple-50';
        var radio = document.createElement('input');
        radio.type = 'radio'; radio.name = 'matForma'; radio.value = op.id;
        radio.className = 'accent-brand-purple mt-1 shrink-0';
        radio.checked = i === 0;
        var texto = document.createElement('span');
        texto.className = 'block min-w-0';
        var titulo = document.createElement('span');
        titulo.className = 'block text-sm font-bold text-slate-900';
        titulo.textContent = op.etiqueta + ': S/ ' + op.monto;
        var detalle = document.createElement('span');
        detalle.className = 'block text-xs text-slate-600 mt-0.5';
        detalle.textContent = op.detalle;
        texto.appendChild(titulo); texto.appendChild(detalle);
        etiqueta.appendChild(radio); etiqueta.appendChild(texto);
        lista.appendChild(etiqueta);
      });
      mostrarMonto();
    }

    // El enlace "Continuar por WhatsApp" sigue al aula elegida.
    function actualizarConsulta() {
      el('matConsultar').setAttribute('href', N.urlWhatsApp(datos.contacto.whatsapp, N.mensajeConsulta(selAula.value)));
    }

    function irAPaso(numero) {
      paso1.classList.toggle('hidden', numero !== 1);
      paso2.classList.toggle('hidden', numero !== 2);
      modal.firstElementChild.scrollTop = 0;
    }

    function abrir(aulaId) {
      ultimoFoco = document.activeElement;
      if (aulaId && N.AULAS[aulaId] && selAula.value !== aulaId) {
        selAula.value = aulaId;
        poblarGrados();
      }
      poblarFormas();   // la fecha de hoy puede haber cambiado las opciones
      actualizarConsulta();
      mostrarError('');
      irAPaso(1);
      modal.classList.remove('hidden');
      var primero = !selAula.value ? selAula : (!selGrado.value ? selGrado : el('matAlumno'));
      primero.focus();
    }

    function cerrar() {
      modal.classList.add('hidden');
      if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
    }

    function actualizarEnlace() {
      if (!pedido) return;
      var mensaje = N.mensajeMatricula({
        alumno: pedido.alumno, aula: pedido.aula, grado: pedido.grado,
        apoderado: pedido.apoderado, telefono: pedido.telefono,
        forma: pedido.forma, monto: pedido.monto, metodo: METODOS[metodo].nombre,
      });
      el('matEnviar').setAttribute('href', N.urlWhatsApp(datos.contacto.whatsapp, mensaje));
    }

    function activarMetodo(nuevo) {
      metodo = nuevo;
      var m = METODOS[metodo];
      modal.querySelectorAll('.mat-tab').forEach(function (b) {
        var activo = b.dataset.metodo === metodo;
        b.dataset.activo = activo ? 'true' : 'false';
        b.setAttribute('aria-selected', activo ? 'true' : 'false');
      });
      el('matQr').src = m.qr;
      el('matQr').alt = 'Código QR de ' + m.nombre + ' de PiAcademy';
      el('matMetodoEtiqueta').textContent = 'Número ' + m.nombre;
      el('matPasoApp').textContent = m.nombre;
      actualizarEnlace();
    }

    // --- eventos ---
    document.addEventListener('click', function (e) {
      var disparador = e.target.closest ? e.target.closest('[data-matricula]') : null;
      if (!disparador) return;
      e.preventDefault();
      abrir(disparador.getAttribute('data-matricula'));
    });

    el('matCerrar').addEventListener('click', cerrar);
    modal.addEventListener('click', function (e) { if (e.target === modal) cerrar(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) cerrar();
    });

    selAula.addEventListener('change', function () { poblarGrados(); poblarFormas(); actualizarConsulta(); mostrarError(''); });
    lista.addEventListener('change', mostrarMonto);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      mostrarError('');
      var aula = N.AULAS[selAula.value];
      var opcion = opcionElegida(opcionesActuales);
      var telefono = el('matTelefono').value.trim();
      if (!aula || !opcion) { mostrarError('Elige el aula y la forma de pago.'); return; }
      if (N.normalizarNumero(telefono).length < 9) { mostrarError('Escribe un número de WhatsApp de 9 dígitos, por ejemplo 912 345 678.'); el('matTelefono').focus(); return; }

      pedido = {
        alumno: el('matAlumno').value.trim().replace(/\s+/g, ' '),
        apoderado: el('matApoderado').value.trim().replace(/\s+/g, ' '),
        telefono: telefono,
        aula: aula.nombre,
        grado: selGrado.value,
        forma: opcion.etiqueta + (opcion.id === 'cuotas' ? ' (pago de la 1.ª cuota)' : ''),
        monto: opcion.monto,
      };
      el('matPagoMonto').textContent = String(opcion.monto);
      el('matPasoMonto').textContent = String(opcion.monto);
      el('matPagoDetalle').textContent = aula.nombre + ' · ' + opcion.etiqueta;
      activarMetodo('yape');
      irAPaso(2);

      // Meta: llegó a la pantalla de pago. El Lead lo cuenta el clic en el
      // botón de WhatsApp (iniciarSeguimientoWhatsApp), no este paso.
      evento('InitiateCheckout', { content_name: aula.nombre, value: opcion.monto, currency: 'PEN' });
    });

    el('matVolver').addEventListener('click', function () { irAPaso(1); });

    modal.querySelectorAll('.mat-tab').forEach(function (b) {
      b.addEventListener('click', function () { activarMetodo(b.dataset.metodo); });
    });

    var temporizadorCopia = null;
    el('matCopiar').addEventListener('click', function () {
      var numero = N.normalizarNumero(datos.contacto.whatsapp).replace(/^51/, '');
      function listo() {
        el('matCopiarTexto').textContent = '¡Copiado!';
        clearTimeout(temporizadorCopia);
        temporizadorCopia = setTimeout(function () { el('matCopiarTexto').textContent = 'Copiar'; }, 2500);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(numero).then(listo).catch(function () { copiarFallback(numero); listo(); });
      } else { copiarFallback(numero); listo(); }
    });

    poblarGrados();
  }

  window.PiApp.modulos.push(iniciarMatricula);

  // --- Menú móvil (abre/cierra y se cierra al tocar un enlace) -----------

  function iniciarMenuMovil() {
    var boton = document.getElementById('mobileMenuBtn');
    var menu = document.getElementById('mobileMenu');
    if (!boton || !menu) return;

    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-controls', 'mobileMenu');
    boton.setAttribute('aria-label', 'Abrir menú de navegación');

    boton.addEventListener('click', function () {
      var abierto = !menu.classList.contains('hidden');
      menu.classList.toggle('hidden', abierto);
      boton.setAttribute('aria-expanded', abierto ? 'false' : 'true');
    });

    menu.querySelectorAll('a').forEach(function (enlace) {
      enlace.addEventListener('click', function () {
        menu.classList.add('hidden');
        boton.setAttribute('aria-expanded', 'false');
      });
    });
  }

  window.PiApp.modulos.push(iniciarMenuMovil);

  // --- Botones flotantes: se esconden al bajar para no tapar el contenido ---
  // En celular los flotantes se cruzan con títulos y textos. Se ocultan
  // mientras el usuario baja y reaparecen al subir o al detenerse.
  function iniciarFlotantes() {
    var flotantes = document.querySelectorAll('.flotante');
    if (!flotantes.length) return;

    var ultimoY = window.scrollY;
    var temporizador = null;

    function mostrar(ocultar) {
      flotantes.forEach(function (el) { el.classList.toggle('oculto', ocultar); });
    }

    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      // Bajando más de 8px y ya fuera del inicio de la página: esconder.
      if (y > ultimoY + 8 && y > 300) mostrar(true);
      else if (y < ultimoY - 8) mostrar(false);
      ultimoY = y;

      // Al dejar de hacer scroll, vuelven a aparecer.
      clearTimeout(temporizador);
      temporizador = setTimeout(function () { mostrar(false); }, 700);
    }, { passive: true });
  }

  window.PiApp.modulos.push(iniciarFlotantes);

  // --- Bloquea el scroll del fondo mientras un modal está abierto ----------
  // Sin esto, en celular el fondo se desplaza detrás del modal al hacer
  // scroll dentro de él (scroll chaining), y el usuario pierde su posición.
  function iniciarBloqueoScrollModales() {
    var modales = ['enrollModal', 'paymentModal', 'modalMatricula', 'modalComunidad']
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);
    if (!modales.length) return;

    function algunoAbierto() {
      return modales.some(function (m) { return !m.classList.contains('hidden'); });
    }

    function sincronizar() {
      document.body.style.overflow = algunoAbierto() ? 'hidden' : '';
    }

    modales.forEach(function (modal) {
      new MutationObserver(sincronizar)
        .observe(modal, { attributes: true, attributeFilter: ['class'] });
    });
  }

  window.PiApp.modulos.push(iniciarBloqueoScrollModales);

  // --- Marca los turnos llenos también en la sección de Inversión ----------
  // Antes solo el formulario avisaba "Cupos Llenos", así que el usuario elegía
  // un turno aquí y recién en el modal descubría que ya no había vacantes.
  function iniciarTurnosLlenos() {
    document.querySelectorAll('.js-turno-caja[data-disponible="false"]').forEach(function (caja) {
      caja.classList.add('opacity-60');
      if (caja.querySelector('.js-turno-lleno')) return;
      var badge = document.createElement('span');
      badge.className = 'js-turno-lleno mt-1 inline-block text-[10px] font-black uppercase text-rose-300 bg-rose-900/40 px-1.5 py-0.5 rounded';
      badge.textContent = 'Cupos Llenos';
      caja.appendChild(badge);
    });
  }

  window.PiApp.modulos.push(iniciarTurnosLlenos);

  // --- Píxel de Meta (Facebook / Instagram) -------------------------------
  // Se carga solo si hay un pixelId en datos.js. Sin ID no se pide nada a
  // Meta y la web queda igual, así que se puede dejar vacío sin romper nada.
  function iniciarPixelMeta(datos) {
    // El ID vive en config.js, no en datos.js: el panel de administrador
    // regenera datos.js desde una plantilla fija y borraría esta clave.
    // Se mantiene datos.meta como respaldo por si quedó configurado ahí.
    // index.html ya trae el código base en su <head>: no iniciar otra vez,
    // o cada visita contaría dos PageView.
    if (window.fbq) return;
    var id = (window.PI_CONFIG && window.PI_CONFIG.metaPixelId) ||
             (datos.meta && datos.meta.pixelId);
    if (!id) return;

    /* eslint-disable */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
      n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */

    // Sin PageView extra por cambios de URL (anclas, pushState).
    window.fbq.disablePushState = true;
    window.fbq('init', String(id));
    window.fbq('track', 'PageView');
  }

  window.PiApp.modulos.push(iniciarPixelMeta);

  // Envía un evento al píxel solo si está activo. Los eventos de abajo son
  // los que sirven para optimizar campañas: sin ellos Meta solo sabe quién
  // entró, no quién estuvo a punto de matricularse.
  function evento(nombre, extra) {
    if (window.fbq) window.fbq('track', nombre, extra || {});
  }

  window.PiApp.evento = evento;

  // --- Lead al tocar un enlace de WhatsApp (wa.me) o de la comunidad -------
  // Los enlaces ya vienen escritos en el HTML con el código de origen al
  // final del mensaje, por ejemplo "(W1)". Un solo oyente en el documento
  // cubre todos los botones, incluso los que se agreguen después. Solo
  // avisa al píxel: no cancela el clic, así el enlace se abre igual.
  // Es el ÚNICO lugar que dispara Lead por estos enlaces (el flyer y el
  // aviso de padres ya no lo hacen por su cuenta, para no contar doble).
  function iniciarSeguimientoWhatsApp() {
    document.addEventListener('click', function (e) {
      var enlace = e.target.closest ? e.target.closest('a[href*="wa.me/"], a[href*="chat.whatsapp.com/"]') : null;
      if (!enlace) return;
      var href = enlace.getAttribute('href') || '';

      if (href.indexOf('chat.whatsapp.com/') !== -1) {
        evento('Lead', { content_name: 'Comunidad WhatsApp', content_category: 'comunidad' });
        return;
      }

      var texto = '';
      try { texto = decodeURIComponent((href.split('text=')[1] || '')); } catch (err) { /* mensaje ilegible */ }
      var codigo = (texto.match(/\((W\d+)\)\s*$/) || [])[1] || 'sin_codigo';
      evento('Lead', { content_name: 'WhatsApp ' + codigo, content_category: codigo });
    });
  }

  window.PiApp.modulos.push(iniciarSeguimientoWhatsApp);

  // --- Preguntas Frecuentes (Acordeón) ---
  function iniciarFaq() {
    var botones = document.querySelectorAll('.faq-boton');
    if (!botones.length) return;

    botones.forEach(function (boton) {
      boton.addEventListener('click', function () {
        var expandido = boton.getAttribute('aria-expanded') === 'true';
        var respuesta = boton.nextElementSibling;
        var icono = boton.querySelector('.faq-icono');

        boton.setAttribute('aria-expanded', !expandido);
        if (!expandido) {
          respuesta.classList.remove('hidden');
          if (icono) {
            icono.classList.remove('fa-plus');
            icono.classList.add('fa-minus');
          }
        } else {
          respuesta.classList.add('hidden');
          if (icono) {
            icono.classList.remove('fa-minus');
            icono.classList.add('fa-plus');
          }
        }
      });
    });
  }

  window.PiApp.modulos.push(iniciarFaq);

  // --- Flyer de la comunidad ----------------------------------------------
  // Sale al centro de la pantalla apenas carga la portada, UNA VEZ AL DÍA
  // por persona: al cerrarlo no vuelve hasta el día siguiente, aunque el
  // visitante refresque o navegue por toda la web. La ÚNICA forma de
  // cerrarlo es la ✕: ni el clic en el fondo ni Escape lo cierran, a
  // propósito. A quien ya entró al grupo no se le muestra en un mes.
  //
  // Mientras esté abierto avisa a iniciarAvisos para que la tarjeta del
  // test espere su turno y no salgan las dos cosas encima.
  function iniciarModalComunidad() {
    var modal = document.getElementById('modalComunidad');
    if (!modal) return;

    var CLAVE = 'piModalComunidad';
    var DIA = 24 * 60 * 60 * 1000;
    var MES = 30 * DIA;
    // Espera a que el splash de bienvenida termine de irse (1.3 s + 0.7 s
    // de desvanecido); si sale antes, aparece detrás de la portada morada.
    var DEMORA = 2300;

    // localStorage puede lanzar error (modo privado, cookies bloqueadas):
    // si falla, el flyer se comporta como si fuera la primera visita.
    function silenciar(milisegundos) {
      try { localStorage.setItem(CLAVE, String(Date.now() + milisegundos)); } catch (e) { /* sin memoria */ }
    }

    var descansando = false;
    try { descansando = Date.now() < (Number(localStorage.getItem(CLAVE)) || 0); } catch (e) { /* sin memoria */ }
    if (descansando) { modal.remove(); return; }

    // Bandera que lee iniciarAvisos, que corre después de este módulo.
    window.PiApp.flyerPendiente = true;

    var cerrar = document.getElementById('modalComunidadCerrar');
    var cta = document.getElementById('modalComunidadCta');

    function abrir() {
      modal.classList.remove('hidden');
      // El foco arranca en la ✕: quien navega con teclado la cierra de una.
      if (cerrar) cerrar.focus();
    }

    function cerrarFlyer(silencio) {
      silenciar(silencio);
      modal.classList.add('hidden');
      window.PiApp.flyerPendiente = false;
      document.dispatchEvent(new CustomEvent('pi:flyerCerrado'));
    }

    // Si justo está abierta la matrícula, el flyer espera a que la cierren:
    // no debe taparle ni quedar escondido debajo del formulario.
    function abrirCuandoPueda() {
      var matricula = document.getElementById('modalMatricula');
      if (matricula && !matricula.classList.contains('hidden')) { setTimeout(abrirCuandoPueda, 3000); return; }
      abrir();
    }

    setTimeout(abrirCuandoPueda, DEMORA);

    // Con la ✕ descansa un día; si entró al grupo, ya no hay nada que
    // pedirle en un buen rato.
    if (cerrar) {
      cerrar.addEventListener('click', function () { cerrarFlyer(DIA); });
    }

    if (cta) {
      cta.addEventListener('click', function () {
        cerrarFlyer(MES);
        // El Lead de este enlace lo dispara el oyente general de
        // iniciarSeguimientoWhatsApp (chat.whatsapp.com).
      });
    }
  }

  window.PiApp.modulos.push(iniciarModalComunidad);

  // --- Avisos sugeridos (tarjeta del test en la esquina) ------------------
  // Tarjetas discretas en la esquina, de a una. Hoy solo la del test: la
  // invitación a la comunidad se mudó al flyer central de arriba. La lista
  // queda preparada por si mañana hay que sumar otra.
  //
  // Cada aviso: sale tras su demora (o antes, si el visitante ya bajó lo
  // suficiente), se aparta mientras su propia sección está a la vista —ahí
  // el mensaje sobra— y se retira solo pasado su tiempo en pantalla, para
  // ceder el turno al siguiente y para no quedarse tapando los botones de
  // la portada. Al cerrarlo no vuelve durante unos días; si el visitante
  // entra al enlace descansa mucho más, porque ya hizo lo que pedíamos.
  function iniciarAvisos() {
    var DIA = 24 * 60 * 60 * 1000;

    var definiciones = [
      {
        id: 'avisoTest',
        clave: 'piAvisoTest',
        demora: 5000,
        scrollMinimo: 500,
        enPantalla: 25000,
        seccion: 'diagnostico',
        silencioAlCerrar: DIA,
        silencioAlEntrar: 7 * DIA,
        evento: 'ViewContent',
        eventoExtra: { content_name: 'Test de nivel', content_category: 'Diagnostico' },
      },
    ];

    // localStorage puede lanzar error (modo privado, cookies bloqueadas):
    // si falla, los avisos se comportan como si fuera la primera visita.
    function silenciadoHasta(clave) {
      try { return Number(localStorage.getItem(clave)) || 0; } catch (e) { return 0; }
    }
    function silenciar(clave, milisegundos) {
      try { localStorage.setItem(clave, String(Date.now() + milisegundos)); } catch (e) { /* sin memoria */ }
    }

    var cola = [];
    definiciones.forEach(function (aviso) {
      aviso.elemento = document.getElementById(aviso.id);
      if (!aviso.elemento) return;                    // esta página no lo lleva
      if (Date.now() < silenciadoHasta(aviso.clave)) { aviso.elemento.remove(); return; }
      aviso.seccionEl = aviso.seccion ? document.getElementById(aviso.seccion) : null;
      aviso.listo = false;
      cola.push(aviso);
    });
    if (!cola.length) return;

    var activo = null;
    var PAUSA = 8000;        // respiro entre un aviso y el siguiente
    var descansarHasta = 0;

    function seccionALaVista(aviso) {
      if (!aviso.seccionEl) return false;
      var caja = aviso.seccionEl.getBoundingClientRect();
      return caja.top < window.innerHeight && caja.bottom > 0;
    }

    function mostrar(aviso) {
      if (activo || seccionALaVista(aviso)) return;
      activo = aviso;
      aviso.elemento.classList.remove('oculto');
      // Se retira solo: así el siguiente aviso llega aunque el visitante no
      // toque nada, y ninguna tarjeta se queda encima de los botones. Los
      // avisos sin enPantalla (p.ej. el de padres) se quedan hasta que los
      // cierren o hagan clic en el CTA.
      clearTimeout(aviso.relevo);
      if (aviso.enPantalla) {
        aviso.relevo = setTimeout(function () { retirar(aviso); }, aviso.enPantalla);
      }
    }

    // Saca el primero de la cola que ya cumplió su demora o su scroll.
    function siguienteEnLaCola() {
      if (activo || Date.now() < descansarHasta) return;
      for (var i = 0; i < cola.length; i++) {
        if (cola[i].listo) { mostrar(cola[i]); return; }
      }
    }

    // Lo baja y le pasa el turno al siguiente. Sin silenciar: si se fue solo,
    // el visitante ni lo miró, así que en la próxima visita vuelve a salir.
    function retirar(aviso) {
      clearTimeout(aviso.relevo);
      var puesto = cola.indexOf(aviso);
      if (puesto !== -1) cola.splice(puesto, 1);
      aviso.elemento.classList.add('oculto');
      if (activo === aviso) activo = null;
      // Deja respirar antes de proponer lo siguiente, aunque el visitante
      // siga haciendo scroll (el scroll también pide turno).
      descansarHasta = Date.now() + PAUSA;
      setTimeout(siguienteEnLaCola, PAUSA);
    }

    // Lo cierra el visitante (con la ✕ o entrando al enlace): además de
    // bajarlo, no vuelve a aparecer durante unos días.
    function despedir(aviso, milisegundos) {
      silenciar(aviso.clave, milisegundos);
      retirar(aviso);
    }

    function alHacerScroll() {
      // Si el visitante baja rápido, adelantamos el turno en vez de esperar.
      cola.forEach(function (aviso) {
        if (!aviso.listo && window.scrollY > aviso.scrollMinimo) aviso.listo = true;
      });
      // El aviso en pantalla se aparta mientras su sección está a la vista,
      // y vuelve al salir de ella. Sigue siendo el activo: no cede el turno.
      if (activo) {
        activo.elemento.classList.toggle('oculto', seccionALaVista(activo));
        return;
      }
      siguienteEnLaCola();
    }

    // Los botones se enganchan ya; los relojes recién cuando el flyer de la
    // comunidad se haya ido, para no tapar una cosa con la otra.
    function arrancarRelojes() {
      window.addEventListener('scroll', alHacerScroll, { passive: true });
      cola.forEach(function (aviso) {
        setTimeout(function () { aviso.listo = true; siguienteEnLaCola(); }, aviso.demora);
      });
    }

    if (window.PiApp.flyerPendiente) {
      document.addEventListener('pi:flyerCerrado', arrancarRelojes, { once: true });
    } else {
      arrancarRelojes();
    }

    cola.forEach(function (aviso) {
      var cerrar = document.getElementById(aviso.id + 'Cerrar');
      if (cerrar) {
        cerrar.addEventListener('click', function () { despedir(aviso, aviso.silencioAlCerrar); });
      }

      var cta = document.getElementById(aviso.id + 'Cta');
      if (cta) {
        cta.addEventListener('click', function () {
          despedir(aviso, aviso.silencioAlEntrar);
          if (aviso.evento && window.PiApp.evento) window.PiApp.evento(aviso.evento, aviso.eventoExtra);
        });
      }
    });
  }

  window.PiApp.modulos.push(iniciarAvisos);

  // --- Arranque ----------------------------------------------------------

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.DATOS) {
      mostrarAviso(['No se pudo leer el archivo <strong>datos.js</strong>. Suele ser una coma de más, una coma que falta o una comilla sin cerrar.']);
      return;
    }

    var problemas = N.validarDatos(window.DATOS);
    if (problemas.length) mostrarAviso(problemas);

    var datos = window.DATOS;
    bindCondicion(datos, document);
    bindLista(datos, document);
    datos.contacto.enlaceTelefono = N.enlaceTelefono(datos.contacto.whatsapp);
    bindTexto(datos, document);
    var ahorro = document.getElementById('ahorro');
    if (ahorro) ahorro.textContent = datos.precio.normal - datos.precio.promocional;
    bindAtributo(datos, document);
    bindWhatsApp(datos, document);

    // El título lo escribe cada página en su <title> (index.html lo lleva
    // estático para que Google y Meta lo lean sin ejecutar JavaScript).

    // Cada módulo va aislado: si uno falla (por ejemplo, un HTML guardado en
    // caché que pide una clave que datos.js ya no trae), los demás siguen.
    window.PiApp.modulos.forEach(function (iniciar) {
      try { iniciar(datos); } catch (error) { console.error('[PiApp] módulo con error:', iniciar.name, error); }
    });
  });
})();
