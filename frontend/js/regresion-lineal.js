// Lógica de interfaz del método de Regresión lineal.
// El cálculo se hace en el backend (metodos/regresion_lineal.py, que a su vez
// usa el motor común metodos/comun/aproximacion.py). Aquí se capturan los
// puntos, se llama a la API y se pintan los pasos del procedimiento:
// tabla de sumatorias, sistema, matrices A y b, la inversa y el producto A⁻¹·b.
// Las gráficas las dibuja GraficaRegresionLineal (js/graficas/).
// Orden de scripts: api.js -> tablas-y-recursos.js
//                   -> graficas/grafica-regresion-lineal.js -> regresion-lineal.js

document.addEventListener('DOMContentLoaded', function () {
    const { mostrarResultado } = TablasYRecursos;

    const botonCalcular = document.getElementById('calcular-regresion');
    const contenedorFilas = document.getElementById('puntos-filas');
    const cajaMetricas = document.getElementById('metricas');
    const tablaSumas = document.getElementById('tabla-sumas');
    const cajaSistema = document.getElementById('sistema-ecuaciones');
    const cajaMatrices = document.getElementById('matrices-flujo');
    const cajaProducto = document.getElementById('producto-detalle');
    const cajaVerificacion = document.getElementById('verificacion');
    const botonEvaluar = document.getElementById('evaluar-boton');
    const cajaEvaluar = document.getElementById('evaluar-resultado');

    const estado = { coeficientes: null };

    const SUBINDICES = '₀₁₂₃₄₅₆₇₈₉';
    const subindice = (n) => String(n).replace(/\d/g, (d) => SUBINDICES[d]);

    // ------------------------------------------------------------- formato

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

        // Enter en el último renglón agrega otro: se captura de corrido.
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

    // Pegado desde Excel: separa por espacios, tabuladores, comas o punto y coma.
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

    // ---------------------------------------------------------- ejemplos

    const EJEMPLOS = [
        {
            nombre: 'Ejemplo de clase (10 puntos)',
            pares: [[1, 1.3], [2, 3.5], [3, 4.2], [4, 5], [5, 7],
                    [6, 8.8], [7, 10.1], [8, 12.5], [9, 13], [10, 15.6]],
        },
        {
            nombre: 'Relación casi perfecta',
            pares: [[0, 1], [1, 3], [2, 5], [3, 7], [4, 9.1], [5, 11]],
        },
        {
            nombre: 'Datos con curvatura (residuos en U)',
            pares: [[1, 1], [2, 4], [3, 9], [4, 16], [5, 25], [6, 36], [7, 49]],
        },
        {
            nombre: 'Casi sin relación (r² bajo)',
            pares: [[1, 5], [2, 2], [3, 6], [4, 3], [5, 6.5], [6, 2.5], [7, 5]],
        },
    ];

    const cajaEjemplos = document.getElementById('ejemplos');
    EJEMPLOS.forEach(function (ejemplo) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'ejemplos__btn';
        boton.textContent = ejemplo.nombre;
        boton.addEventListener('click', function () { ponerPuntos(ejemplo.pares); });
        cajaEjemplos.appendChild(boton);
    });

    // ------------------------------------------- paso 1: tabla de sumas

    function pintarTabla(tabla) {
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

        tablaSumas.innerHTML =
            `<thead><tr>${encabezados.map(function (t) { return `<th>${t}</th>`; }).join('')}</tr></thead>` +
            `<tbody>${cuerpo}</tbody>` +
            `<tfoot><tr><td class="col-indice">Σ</td>${sumas}</tr></tfoot>`;
    }

    // --------------------------------- paso 2: ecuaciones normales

    function pintarSistema(ecuaciones) {
        cajaSistema.innerHTML = ecuaciones.map(function (ecuacion) {
            const terminos = ecuacion.terminos.map(function (termino, indice) {
                const coeficiente = numero(termino.coeficiente);
                const incognita = 'a' + subindice(indice);
                const signo = indice === 0 ? '' : ' + ';
                return `${signo}<span class="coef">${coeficiente}</span>·<span class="incognita">${incognita}</span>`;
            }).join('');
            return `<p class="ecuacion">${terminos} = <span class="coef">${numero(ecuacion.igual)}</span></p>`;
        }).join('');
    }

    // ------------------------- pasos 3 a 5: matrices, inversa, producto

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

    function pintarMatrices(resultado) {
        const incognitas = resultado.coeficientes.map(function (_, indice) {
            return 'a' + subindice(indice);
        });

        cajaMatrices.innerHTML =
            matrizHtml(resultado.A, 'A') +
            '<span class="matriz-operador">·</span>' +
            vectorHtml(incognitas, 'incógnitas', 'matriz-bloque--simbolica') +
            '<span class="matriz-operador">=</span>' +
            vectorHtml(resultado.b, 'b') +
            '<span class="matriz-operador matriz-operador--salto">⇒</span>' +
            matrizHtml(resultado.inversa, 'A⁻¹') +
            '<span class="matriz-operador">·</span>' +
            vectorHtml(resultado.b, 'b') +
            '<span class="matriz-operador">=</span>' +
            vectorHtml(resultado.coeficientes, 'solución', 'matriz-bloque--solucion');

        // El producto escrito como se hace a mano, renglón por renglón.
        const renglones = resultado.producto.map(function (paso, indice) {
            const sumandos = paso.sumandos.map(function (sumando) {
                return `(${numero(sumando.factorMatriz)})(${numero(sumando.factorVector)})`;
            }).join(' + ');
            return `<p class="producto-renglon">
                        <span class="incognita">a${subindice(indice)}</span> =
                        ${sumandos} = <strong>${numero(paso.total)}</strong>
                    </p>`;
        }).join('');

        cajaProducto.innerHTML =
            `<p class="subsection__title">Producto A⁻¹·b renglón por renglón</p>` +
            renglones +
            `<p class="producto-renglon producto-renglon--det">
                 det(A) = ${numero(resultado.determinante)}
                 ${resultado.numeroCondicion ? ` · número de condición ≈ ${numero(resultado.numeroCondicion, 4)}` : ''}
             </p>`;

        // Verificación: A·a tiene que devolver b. Si no, algo salió mal.
        const diferencias = resultado.verificacion.map(function (valor, indice) {
            return Math.abs(valor - resultado.b[indice]);
        });
        const peor = Math.max.apply(null, diferencias);
        const escala = Math.max.apply(null, resultado.b.map(Math.abs).concat([1]));
        const correcto = peor <= 1e-6 * escala;

        cajaVerificacion.className = 'verificacion ' + (correcto ? 'verificacion--ok' : 'verificacion--mal');
        cajaVerificacion.innerHTML = correcto
            ? `✓ Comprobación: A·a devuelve b (diferencia máxima ${peor.toExponential(2)}).`
            : `⚠ Comprobación: A·a no coincide con b (diferencia máxima ${peor.toExponential(2)}). ` +
              'La matriz puede estar mal condicionada.';
        cajaVerificacion.hidden = false;
    }

    // ------------------------------------------------------- métricas

    function pintarMetricas(resultado) {
        const m = resultado.metricas;

        const tarjetas = [
            { etiqueta: 'Polinomio', valor: resultado.polinomio, pie: `${resultado.m} puntos` },
            {
                etiqueta: 'Error cuadrático E',
                valor: numero(m.errorCuadratico, 6),
                pie: 'Σhᵢ², lo que el método minimiza',
            },
            {
                etiqueta: 'Coeficiente r²',
                valor: m.r2 !== null ? numero(m.r2, 6) : '—',
                pie: m.r2 !== null ? `explica el ${(m.r2 * 100).toFixed(2)}% de la variación` : '',
            },
            {
                etiqueta: 'Correlación r',
                valor: m.r !== null ? numero(m.r, 6) : '—',
                pie: m.r !== null && m.r < 0 ? 'relación inversa' : 'relación directa',
            },
            {
                etiqueta: 'Error estándar sᵧ/ₓ',
                valor: m.syx !== null ? numero(m.syx, 6) : '—',
                pie: `${m.gradosLibertad} grados de libertad`,
            },
            {
                etiqueta: 'Residuo mayor',
                valor: numero(m.residuoMaximo, 6),
                pie: 'en valor absoluto',
            },
        ];

        cajaMetricas.innerHTML = tarjetas.map(function (t) {
            return `<div class="resumen-card">
                        <p class="resumen-card__etiqueta">${t.etiqueta}</p>
                        <p class="resumen-card__valor">${t.valor}</p>
                        <p class="resumen-card__pie">${t.pie}</p>
                    </div>`;
        }).join('');
        cajaMetricas.hidden = false;
    }

    // -------------------------------------------------------- evaluar

    botonEvaluar.addEventListener('click', async function () {
        if (!estado.coeficientes) return;
        botonEvaluar.disabled = true;
        try {
            const datos = {
                coeficientes: estado.coeficientes,
                x: document.getElementById('evaluar-x').value,
            };
            const respuesta = await llamarApi('/api/regresion-lineal/evaluar', datos);
            cajaEvaluar.className = 'evaluar-resultado';
            cajaEvaluar.textContent = `P₁(${numero(respuesta.x)}) = ${numero(respuesta.y)}`;
        } catch (error) {
            cajaEvaluar.className = 'evaluar-resultado evaluar-resultado--error';
            cajaEvaluar.textContent = error.message;
        } finally {
            botonEvaluar.disabled = false;
        }
    });

    // --------------------------------------------------------- limpiar

    function limpiarSalida() {
        tablaSumas.innerHTML = '';
        cajaSistema.innerHTML = '<p class="sistema-vacio">Aparecerá aquí al calcular.</p>';
        cajaMatrices.innerHTML = '<p class="sistema-vacio">Aparecerán aquí al calcular.</p>';
        cajaProducto.innerHTML = '';
        cajaVerificacion.hidden = true;
        cajaMetricas.hidden = true;
        cajaEvaluar.textContent = '';
        botonEvaluar.disabled = true;
        estado.coeficientes = null;
    }

    // --------------------------------------------------------- calcular

    botonCalcular.addEventListener('click', async function () {
        botonCalcular.disabled = true;
        try {
            const resultado = await llamarApi('/api/regresion-lineal/calcular',
                                              { puntos: leerPuntos() });

            estado.coeficientes = resultado.coeficientes;
            botonEvaluar.disabled = false;

            mostrarResultado(resultado.mensaje);
            pintarMetricas(resultado);
            pintarTabla(resultado.tabla);
            pintarSistema(resultado.ecuaciones);
            pintarMatrices(resultado);
            GraficaRegresionLineal.mostrar(resultado);
        } catch (error) {
            limpiarSalida();
            mostrarResultado(error.message, true);
            GraficaRegresionLineal.limpiar();
        } finally {
            botonCalcular.disabled = false;
        }
    });

    // Estado inicial: el ejemplo de clase ya cargado.
    ponerPuntos(EJEMPLOS[0].pares);
});
