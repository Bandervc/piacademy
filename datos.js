/* ═══════════════════════════════════════════════════════════════
   datos.js — Datos que SÍ lee la web (Ciclo Verano 2027).

   Aquí solo viven el contacto (WhatsApp) y el test de nivel (tiempo y
   preguntas). Los textos, aulas, precios, fechas y enlaces de la página
   principal están escritos directamente en index.html, para que Google y
   Meta los lean sin ejecutar JavaScript. Para cambiarlos, edita index.html.
   La versión anterior (Ciclo Integral PUCP y Beca 18) está en el historial
   de git (commit 59c5aee).
   ═══════════════════════════════════════════════════════════════ */

window.DATOS = {
      "contacto": {
          "whatsapp": "51934894501",
          "telefonoVisible": "+51 934 894 501",
          "correo": ""
      },
      "test": {
          "tiempoSegundos": 1800,
          "preguntas": [
              {
                  "enunciado": "Reducir \n\n\n E = 8^{-1/3} + 9^{-1/2} + \\left(\\dfrac{27}{8}\\right)^{-1/3} - 32^{-1/5}",
                  "alternativas": [
                      "1",
                      "2",
                      "8",
                      "4"
                  ],
                  "correcta": 0
              },
              {
                  "enunciado": "En la figura calcular la longitud del segmento AB. Si CD = 3, BD = 5 y AD = 1.",
                  "alternativas": [
                      "2",
                      "3",
                      "4\\sqrt{2}",
                      "4"
                  ],
                  "correcta": 2,
                  "imagen": "preg-1788584963746.png"
              },
              {
                  "enunciado": "A un paseo van 53 personas entre adultos y niños.\nSi el precio del pasaje de un adulto es S/ 10, el de un niño es S/ 7.5 y el costo del paseo es S/ 480, calcule la diferencia entre la cantidad de adultos y niños.",
                  "alternativas": [
                      "11",
                      "12",
                      "13",
                      "14"
                  ],
                  "correcta": 2
              },
              {
                  "enunciado": "Las edades de un padre y sus dos hijos son 33 años, 17 años y 15 años respectivamente. ¿Cuál será la edad del padre en el momento que sea igual a la suma de las edades de sus hijos?",
                  "alternativas": [
                      "36",
                      "35",
                      "34",
                      "37"
                  ],
                  "correcta": 2
              },
              {
                  "enunciado": "En la figura calcular “x”.",
                  "alternativas": [
                      "2",
                      "3",
                      "\\sqrt{3}",
                      "2\\sqrt{3}"
                  ],
                  "correcta": 3,
                  "imagen": "preg-1788585340150.png"
              },
              {
                  "enunciado": "¿De cuántas formas se pueden ordenar 6 personas en una fila?",
                  "alternativas": [
                      "24",
                      "120",
                      "720",
                      "5760"
                  ],
                  "correcta": 2
              },
              {
                  "enunciado": "Un camión transporta 50 cajas que contienen botellas llenas de agua. Cada caja contiene 20 botellas de 1,5 litros cada una. Si cada caja vacía pesa 0,04 kg, cada botella vacía pesa 0,05 kg y 1 litro de agua pesa 1 kg, ¿cuánto pesa, en total, la carga que transporta el camión?",
                  "alternativas": [
                      "1552 kg",
                      "1570 kg",
                      "1582 kg",
                      "1590 kg"
                  ],
                  "correcta": 0
              },
              {
                  "enunciado": "Resuelve el siguiente sistema: \\[ \\begin{cases} 2(x-1)-5(1-y)=-1 \\\\ 2(2x-1)-3(4-y)=12 \\end{cases} \\]",
                  "alternativas": [
                      "x = 3, y = 2",
                      "x = 1, y = 2",
                      "x = 2, y = 3",
                      "x = 4, y = 1"
                  ],
                  "correcta": 0
              },
              {
                  "enunciado": "Halle el intervalo de todos los valores que puede tomar x si se cumple lo siguiente: \n\\[\n\\frac{3}{2}\\leq\\frac{2}{3x+1}+1<\\frac{5}{2}\n\\]",
                  "alternativas": [
                      "\\left[ \\frac{1}{3}; \\frac{2}{3} \\right[",
                      "\\left] \\frac{1}{3}; \\frac{2}{3} \\right]",
                      "\\left[ \\frac{1}{9}; 1 \\right[",
                      "\\left] \\frac{1}{9}; 1 \\right]"
                  ],
                  "correcta": 3
              },
              {
                  "enunciado": "\\text{Si: } A(x) = 2x^2 - 1 \\\\\nB(x) = 2x^2 + 1 \\\\\n\\text{halle } E(x) = A^2(x) - 2A(x)B(x) + B^2(x)",
                  "alternativas": [
                      "\\ 4x^2",
                      "\\ 4x^2 - 1",
                      "4",
                      "2"
                  ],
                  "correcta": 2
              }
          ]
      }
  };
