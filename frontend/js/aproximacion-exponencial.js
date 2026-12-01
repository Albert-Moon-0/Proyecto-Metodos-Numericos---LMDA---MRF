// Lógica de interfaz del método de Aproximación exponencial.
// El cálculo se hace en el backend (metodos/aproximacion_exponencial.py, que usa
// metodos/comun/linealizacion.py y metodos/comun/aproximacion.py). Aquí se
// capturan los puntos, se eligen los casos y se pintan los pasos de cada uno:
// tabla transformada, ecuaciones normales, matrices, producto A⁻¹·b y el
// despeje de a y b. Las gráficas las dibuja GraficaAproximacionExponencial.
// Orden de scripts: api.js -> tablas-y-recursos.js
//                   -> graficas/grafica-aproximacion-exponencial.js
//                   -> aproximacion-exponencial.js

document.addEventListener('DOMContentLoaded', function () {
    const { mostrarResultado } = TablasYRecursos;

    const botonCalcular = document.getElementById('calcular-exponencial');
    const contenedorFilas = document.getElementById('puntos-filas');
    const listaCasos = document.getElementById('casos-lista');
    const cajaModelos = document.getElementById('modelos');
    const casoTabs = document.getElementById('caso-tabs');
    const cajaProcedimiento = document.getElementById('procedimiento');
    const selectorEvaluar = document.getElementById('evaluar-caso');
    const botonEvaluar = document.getElementById('evaluar-boton');
    const cajaEvaluar = document.getElementById('evaluar-resultado');

    const estado = { casos: [], ultimo: null, casoActivo: null };

    const SUBINDICES = '₀₁₂₃₄₅₆₇₈₉';
    const subindice = (n) => String(n).replace(/\d/g, (d) => SUBINDICES[d]);

    function numero(valor, digitos) {
        if (valor === null || valor === undefined || !isFinite(valor)) return '—';
        const absoluto = Math.abs(valor);
        if (absoluto !== 0 && (absoluto < 1e-4 || absoluto >= 1e7)) return valor.toExponential(4);
        return Number(valor.toPrecision(digitos ?? 8)).toString();
    }

    // ------------------------------------------------ captura de puntos

    function filaPunto(x, y) {
        const fila = document.createElement('div');
        fila.className = 'punto-fila';
        fila.innerHTML =
            '<span class="punto-fila__indice"></span>' +
            `<input type="text" class="punto-x" value="${x ?? ''}" placeholder="x">` +
            `<input type="text" class="punto-y" value="${y ?? ''}" placeholder="y">` +
            '<button type="button" class="punto-quitar" title="Quitar este punto">×</button>';

        fila.querySelector('.punto-quitar').addEventListener('click', function () {
            fila.remove();
            renumerar();
        });

        fila.querySelectorAll('input').forEach(function (input) {
            input.addEventListener('keydown', function (evento) {
                if (evento.key !== 'Enter') return;
                evento.preventDefault();
                const filas = Array.from(contenedorFilas.children);
                if (fila === filas[filas.length - 1]) agregarPunto();
                else filas[filas.indexOf(fila) + 1].querySelector('.punto-x').focus();
            });
        });

        return fila;
    }

    function renumerar() {
        Array.from(contenedorFilas.children).forEach(function (fila, indice) {
            fila.querySelector('.punto-fila__indice').textContent = indice + 1;
        });
    }

    function agregarPunto(x, y, enfocar) {
        const fila = filaPunto(x, y);
        contenedorFilas.appendChild(fila);
        renumerar();
        if (enfocar !== false && x === undefined) fila.querySelector('.punto-x').focus();
        return fila;
    }

    function ponerPuntos(pares) {
        contenedorFilas.innerHTML = '';
        pares.forEach(function (par) { agregarPunto(par[0], par[1], false); });
        if (!pares.length) agregarPunto(undefined, undefined, false);
    }

    function leerPuntos() {
        return Array.from(contenedorFilas.children).map(function (fila) {
            return {
                x: fila.querySelector('.punto-x').value.trim(),
                y: fila.querySelector('.punto-y').value.trim(),
            };
        }).filter(function (punto) { return punto.x !== '' || punto.y !== ''; });
    }

    document.getElementById('agregar-punto').addEventListener('click', function () {
        agregarPunto();
    });

    document.getElementById('limpiar-puntos').addEventListener('click', function () {
        ponerPuntos([]);
    });

    document.getElementById('cargar-pegados').addEventListener('click', function () {
        const texto = document.getElementById('pegar-datos').value;
        const pares = [];
        texto.split(/\r?\n/).forEach(function (renglon) {
            const limpio = renglon.trim();
            if (!limpio) return;
            const partes = limpio.split(/[\s,;]+/).filter(Boolean);
            if (partes.length >= 2) pares.push([partes[0], partes[1]]);
        });
        if (!pares.length) {
            mostrarResultado('No se encontraron pares (x, y) en el texto pegado.', true);
            return;
        }
        ponerPuntos(pares);
        mostrarResultado(`Se cargaron ${pares.length} puntos.`);
    });

    // -------------------------------------------------- casos a ajustar

    async function cargarCasos() {
        try {
            const respuesta = await fetch('/api/aproximacion-exponencial/casos');
            const datos = await respuesta.json();
            estado.casos = datos.casos || [];
        } catch (error) {
            // Si el endpoint no responde, se usa el catálogo que ya conocemos:
            // la página sigue sirviendo.
            estado.casos = [
                { clave: 'exponencial', nombre: 'Exponencial', modelo: 'y = b·e^(ax)',
                  linealizacion: 'ln y = ln b + a·x',
                  requiere: 'Todos los valores de y deben ser mayores que cero.' },
                { clave: 'potencial', nombre: 'Potencial', modelo: 'y = b·xᵃ',
                  linealizacion: 'ln y = ln b + a·ln x',
                  requiere: 'Todos los valores de x y de y deben ser mayores que cero.' },
            ];
        }
        pintarCasos();
    }

    function pintarCasos() {
        listaCasos.innerHTML = '';
        estado.casos.forEach(function (caso, indice) {
            const fila = document.createElement('label');
            fila.className = 'caso-check';
            fila.innerHTML =
                `<input type="checkbox" value="${caso.clave}" ${indice === 0 ? 'checked' : ''}>` +
                `<span class="caso-check__cuerpo">
                    <span class="caso-check__nombre">
                        <span class="caso-check__punto" style="background:${GraficaAproximacionExponencial.color(caso.clave)}"></span>
                        ${caso.modelo}
                    </span>
                    <span class="caso-check__nota">${caso.linealizacion}</span>
                    <span class="caso-check__nota caso-check__nota--requisito">${caso.requiere}</span>
                </span>`;
            listaCasos.appendChild(fila);
        });
    }

    function casosSeleccionados() {
        return Array.from(listaCasos.querySelectorAll('input:checked'))
            .map(function (caja) { return caja.value; });
    }

    // ---------------------------------------------------------- ejemplos

    const EJEMPLOS = [
        {
            nombre: 'Ejemplo a) de clase · exponencial',
            casos: ['exponencial'],
            pares: [[1, 5.1], [1.25, 5.79], [1.5, 6.53], [1.75, 7.45], [2, 8.46]],
        },
        {
            nombre: 'Ejemplo b) de clase · potencial',
            casos: ['potencial'],
            pares: [[1, 1.8], [1.4, 3], [1.8, 5.4], [2.2, 6], [2.6, 9], [3, 8.7],
                    [3.4, 11], [3.8, 12], [4.2, 16], [4.6, 20], [5, 20]],
        },
        {
            nombre: 'Los dos a la vez (mismos datos)',
            casos: ['exponencial', 'potencial'],
            pares: [[1, 1.8], [1.4, 3], [1.8, 5.4], [2.2, 6], [2.6, 9], [3, 8.7],
                    [3.4, 11], [3.8, 12], [4.2, 16], [4.6, 20], [5, 20]],
        },
        {
            nombre: 'Crecimiento puro · y = 2e^(0.8x)',
            casos: ['exponencial', 'potencial'],
            pares: [[0.5, 2.98], [1, 4.45], [1.5, 6.64], [2, 9.91], [2.5, 14.78],
                    [3, 22.05], [3.5, 32.9]],
        },
    ];

    const cajaEjemplos = document.getElementById('ejemplos');
    EJEMPLOS.forEach(function (ejemplo) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'ejemplos__btn';
        boton.textContent = ejemplo.nombre;
        boton.addEventListener('click', function () {
            ponerPuntos(ejemplo.pares);
            listaCasos.querySelectorAll('input').forEach(function (caja) {
                caja.checked = ejemplo.casos.includes(caja.value);
            });
        });
        cajaEjemplos.appendChild(boton);
    });

    // ------------------------------------------------- tarjetas de modelo

    function pintarModelos(resultado) {
        const tarjetas = resultado.casos.map(function (caso) {
            const colorCaso = GraficaAproximacionExponencial.color(caso.clave);

            if (!caso.ok) {
                return `<div class="modelo-card modelo-card--fallo">
                            <p class="modelo-card__etiqueta">${caso.modeloTexto}</p>
                            <p class="modelo-card__valor">No se pudo ajustar</p>
                            <p class="modelo-card__pie">${caso.error}</p>
                        </div>`;
            }

            const original = caso.metricas.original;
            const esMejor = resultado.mejor === caso.clave;

            return `<div class="modelo-card${esMejor ? ' modelo-card--mejor' : ''}"
                         style="border-left:3px solid ${colorCaso}">
                        <p class="modelo-card__etiqueta">
                            ${caso.nombre}${esMejor ? ' <span class="medalla" title="Menor error sobre los datos originales">★</span>' : ''}
                        </p>
                        <p class="modelo-card__valor">${caso.modelo}</p>
                        <p class="modelo-card__pie">
                            a = ${numero(caso.a, 6)} · b = ${numero(caso.b_modelo, 6)}<br>
                            r² sobre los datos = ${original ? numero(original.r2, 6) : '—'} ·
                            E = ${original ? numero(original.Sr, 5) : '—'}<br>
                            r² de la recta linealizada = ${numero(caso.metricas.lineal.r2, 6)}
                        </p>
                    </div>`;
        }).join('');

        cajaModelos.innerHTML = tarjetas;
        cajaModelos.hidden = false;
    }

    // ------------------------------------------- procedimiento por caso

    function tablaHtml(tabla) {
        const encabezados = ['i'].concat(tabla.columnas.map(function (c) { return c.titulo; }));

        const cuerpo = tabla.filas.map(function (fila) {
            const celdas = tabla.columnas.map(function (columna) {
                return `<td>${numero(fila[columna.clave])}</td>`;
            }).join('');
            return `<tr><td class="col-indice">${fila.i}</td>${celdas}</tr>`;
        }).join('');

        const sumas = tabla.columnas.map(function (columna) {
            return `<td>${numero(tabla.sumas[columna.clave])}</td>`;
        }).join('');

        return `<div class="table-wrap"><table class="tabla-sumas">
                    <thead><tr>${encabezados.map(function (t) { return `<th>${t}</th>`; }).join('')}</tr></thead>
                    <tbody>${cuerpo}</tbody>
                    <tfoot><tr><td class="col-indice">Σ</td>${sumas}</tr></tfoot>
                </table></div>`;
    }

    function ecuacionesHtml(ecuaciones) {
        return '<div class="sistema-ecuaciones">' + ecuaciones.map(function (ecuacion) {
            const terminos = ecuacion.terminos.map(function (termino, indice) {
                const signo = indice === 0 ? '' : ' + ';
                return `${signo}<span class="coef">${numero(termino.coeficiente)}</span>` +
                       `·<span class="incognita">a${subindice(indice)}</span>`;
            }).join('');
            return `<p class="ecuacion">${terminos} = <span class="coef">${numero(ecuacion.igual)}</span></p>`;
        }).join('') + '</div>';
    }

    function matrizHtml(M, titulo, clase) {
        const filas = M.map(function (fila) {
            return '<tr>' + fila.map(function (valor) {
                return `<td>${numero(valor)}</td>`;
            }).join('') + '</tr>';
        }).join('');
        return `<div class="matriz-bloque ${clase || ''}">
                    <p class="matriz-titulo">${titulo}</p>
                    <table class="matriz"><tbody>${filas}</tbody></table>
                </div>`;
    }

    function vectorHtml(v, titulo, clase) {
        return matrizHtml(v.map(function (valor) { return [valor]; }), titulo, clase);
    }

    function matricesHtml(caso) {
        const incognitas = caso.coeficientes.map(function (_, i) { return 'a' + subindice(i); });

        const flujo =
            '<div class="matrices-flujo">' +
            matrizHtml(caso.A, 'A') +
            '<span class="matriz-operador">·</span>' +
            vectorHtml(incognitas, 'incógnitas', 'matriz-bloque--simbolica') +
            '<span class="matriz-operador">=</span>' +
            vectorHtml(caso.b, 'b') +
            '<span class="matriz-operador matriz-operador--salto">⇒</span>' +
            matrizHtml(caso.inversa, 'A⁻¹') +
            '<span class="matriz-operador">·</span>' +
            vectorHtml(caso.b, 'b') +
            '<span class="matriz-operador">=</span>' +
            vectorHtml(caso.coeficientes, 'solución', 'matriz-bloque--solucion') +
            '</div>';

        const renglones = caso.producto.map(function (paso, indice) {
            const sumandos = paso.sumandos.map(function (s) {
                return `(${numero(s.factorMatriz)})(${numero(s.factorVector)})`;
            }).join(' + ');
            return `<p class="producto-renglon">
                        <span class="incognita">a${subindice(indice)}</span> =
                        ${sumandos} = <strong>${numero(paso.total)}</strong>
                    </p>`;
        }).join('');

        const diferencias = caso.verificacion.map(function (valor, indice) {
            return Math.abs(valor - caso.b[indice]);
        });
        const peor = Math.max.apply(null, diferencias);
        const escala = Math.max.apply(null, caso.b.map(Math.abs).concat([1]));
        const correcto = peor <= 1e-6 * escala;

        return flujo +
            '<div class="producto-detalle">' +
            '<p class="subsection__title">Producto A⁻¹·b renglón por renglón</p>' +
            renglones +
            `<p class="producto-renglon producto-renglon--det">det(A) = ${numero(caso.determinante)}</p>` +
            '</div>' +
            `<p class="verificacion ${correcto ? 'verificacion--ok' : 'verificacion--mal'}">` +
            (correcto
                ? `✓ Comprobación: A·a devuelve b (diferencia máxima ${peor.toExponential(2)}).`
                : `⚠ Comprobación: A·a no coincide con b (diferencia máxima ${peor.toExponential(2)}).`) +
            '</p>';
    }

    // El paso que pidió el usuario: cómo salen a y b de a₀ y a₁.
    function despejeHtml(caso) {
        const pasos = caso.despeje.pasos.map(function (paso, indice) {
            return `<div class="despeje-paso">
                        <span class="despeje-paso__numero">${indice + 1}</span>
                        <div class="despeje-paso__cuerpo">
                            <p class="despeje-paso__titulo">${paso.titulo}</p>
                            <p class="despeje-paso__formula">${paso.formula}</p>
                            <p class="despeje-paso__nota">${paso.nota}</p>
                        </div>
                    </div>`;
        }).join('');

        return `<div class="despeje">${pasos}</div>
                <p class="despeje-final">${caso.modelo}</p>`;
    }

    function procedimientoHtml(caso) {
        if (!caso.ok) {
            return `<p class="caso-error">No se pudo ajustar el caso ${caso.modeloTexto}: ${caso.error}</p>`;
        }

        return `
            <p class="caso-encabezado">
                <span class="caso-encabezado__modelo">${caso.modeloTexto}</span>
                <span class="caso-encabezado__flecha">se linealiza como</span>
                <span class="caso-encabezado__lineal">${caso.linealizacion}</span>
            </p>

            <h3 class="paso-titulo">1. Tabla con los datos transformados</h3>
            <p class="steps-description">
                Se dejan xᵢ y yᵢ a la vista para que se vea de dónde sale cada logaritmo.
                Las últimas columnas son las que arman la matriz.
            </p>
            ${tablaHtml(caso.tabla)}

            <h3 class="paso-titulo">2. Sistema de ecuaciones normales</h3>
            <p class="steps-description">
                Igual que en regresión lineal, pero con los datos ya transformados
                (${caso.cambio}).
            </p>
            ${ecuacionesHtml(caso.ecuaciones)}

            <h3 class="paso-titulo">3. Matrices, inversa y solución</h3>
            ${matricesHtml(caso)}

            <h3 class="paso-titulo">4. Despeje de a y b</h3>
            <p class="steps-description">
                La regresión devolvió a₀ y a₁, que no son todavía los parámetros del modelo.
                Hay que regresar del cambio de variable.
            </p>
            ${despejeHtml(caso)}
        `;
    }

    function pintarProcedimiento(resultado) {
        const casos = resultado.casos;

        // Con un solo caso no hacen falta pestañas; con dos, sí.
        if (casos.length > 1) {
            if (!casos.some(function (c) { return c.clave === estado.casoActivo; })) {
                estado.casoActivo = casos[0].clave;
            }
            casoTabs.innerHTML = casos.map(function (caso) {
                const activo = caso.clave === estado.casoActivo;
                return `<button class="grafica-tabs__btn${activo ? ' is-active' : ''}" type="button"
                                data-caso="${caso.clave}" role="tab"
                                aria-selected="${activo}">${caso.modeloTexto}</button>`;
            }).join('');
            casoTabs.hidden = false;
        } else {
            estado.casoActivo = casos[0].clave;
            casoTabs.innerHTML = '';
            casoTabs.hidden = true;
        }

        const activo = casos.find(function (c) { return c.clave === estado.casoActivo; }) || casos[0];
        cajaProcedimiento.innerHTML = procedimientoHtml(activo);
    }

    casoTabs.addEventListener('click', function (evento) {
        const boton = evento.target.closest('.grafica-tabs__btn');
        if (!boton || !estado.ultimo) return;
        estado.casoActivo = boton.dataset.caso;
        pintarProcedimiento(estado.ultimo);
    });

    // --------------------------------------------------------- evaluar

    function prepararEvaluar(resultado) {
        const exitosos = resultado.casos.filter(function (c) { return c.ok; });
        selectorEvaluar.innerHTML = exitosos.map(function (caso) {
            return `<option value="${caso.clave}">${caso.modelo}</option>`;
        }).join('');
        selectorEvaluar.disabled = exitosos.length === 0;
        botonEvaluar.disabled = exitosos.length === 0;
    }

    botonEvaluar.addEventListener('click', async function () {
        if (!estado.ultimo) return;
        const clave = selectorEvaluar.value;
        const caso = estado.ultimo.casos.find(function (c) { return c.clave === clave; });
        if (!caso) return;

        botonEvaluar.disabled = true;
        try {
            const respuesta = await llamarApi('/api/aproximacion-exponencial/evaluar', {
                caso: clave, a: caso.a, b: caso.b_modelo,
                x: document.getElementById('evaluar-x').value,
            });
            cajaEvaluar.className = 'evaluar-resultado';
            cajaEvaluar.textContent = `y(${numero(respuesta.x)}) = ${numero(respuesta.y)}`;
        } catch (error) {
            cajaEvaluar.className = 'evaluar-resultado evaluar-resultado--error';
            cajaEvaluar.textContent = error.message;
        } finally {
            botonEvaluar.disabled = false;
        }
    });

    // --------------------------------------------------------- calcular

    function limpiarSalida() {
        cajaModelos.hidden = true;
        cajaModelos.innerHTML = '';
        casoTabs.hidden = true;
        casoTabs.innerHTML = '';
        cajaProcedimiento.innerHTML = '<p class="sistema-vacio">Aparecerá aquí al calcular.</p>';
        cajaEvaluar.textContent = '';
        selectorEvaluar.innerHTML = '';
        selectorEvaluar.disabled = true;
        botonEvaluar.disabled = true;
        estado.ultimo = null;
    }

    botonCalcular.addEventListener('click', async function () {
        botonCalcular.disabled = true;
        try {
            const resultado = await llamarApi('/api/aproximacion-exponencial/calcular', {
                puntos: leerPuntos(),
                casos: casosSeleccionados(),
            });

            estado.ultimo = resultado;
            mostrarResultado(resultado.mensaje);
            pintarModelos(resultado);
            pintarProcedimiento(resultado);
            prepararEvaluar(resultado);
            GraficaAproximacionExponencial.mostrar(resultado);
        } catch (error) {
            limpiarSalida();
            mostrarResultado(error.message, true);
            GraficaAproximacionExponencial.limpiar();
        } finally {
            botonCalcular.disabled = false;
        }
    });

    // Estado inicial: el ejemplo a) de la clase.
    ponerPuntos(EJEMPLOS[0].pares);
    cargarCasos();
});
