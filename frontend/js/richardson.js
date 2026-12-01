// Lógica de interfaz para la Extrapolación de Richardson.
// El cálculo real se hace en el backend (Python, metodos/richardson.py);
// este archivo lee los inputs (modo función o valores M(h)), llama a la API,
// pinta las sustituciones y la tabla triangular paso a paso, y dibuja con el
// módulo grafica.js la convergencia por fila y el error en escala log-log.
// Cárgalo después de api.js, tablas-y-recursos.js y grafica.js.

document.addEventListener('DOMContentLoaded', function () {
    const { formatearNumero, mostrarResultado } = TablasYRecursos;

    const COLOR_BASE = '#f2a4a0';
    const COLOR_DIAGONAL = '#4fd1c5';
    const COLOR_EXACTA = '#b892f0';
    const COLOR_FINAL = '#f6c177';

    const PISTAS_MODO = {
        funcion: 'Aproxima f′(x₀) aplicando Richardson a una fórmula de derivación de 2 puntos. La derivada exacta se calcula de forma simbólica para medir el error real.',
        valores: 'Escribe las aproximaciones de cualquier método calculadas con h, h/2, h/4, … (cada una con la mitad del paso anterior) e indica cómo es su error.',
    };

    const PISTAS_FORMULA = {
        progresiva: 'M(h) = [f(x₀ + h) − f(x₀)] / h. Error con potencias consecutivas (K₁h + K₂h² + …): denominadores 2ᵏ − 1 = 1, 3, 7, 15, …',
        regresiva: 'M(h) = [f(x₀) − f(x₀ − h)] / h. Error con potencias consecutivas (K₁h + K₂h² + …): denominadores 2ᵏ − 1 = 1, 3, 7, 15, …',
        centrada: 'M(h) = [f(x₀ + h) − f(x₀ − h)] / (2h). Error solo con potencias pares (K₁h² + K₂h⁴ + …): denominadores 4ᵏ − 1 = 3, 15, 63, …',
    };

    const PISTAS_TIPO = {
        consecutivas: 'E = K₁h + K₂h² + K₃h³ + … (p. ej. 2 puntos progresiva o regresiva): O(h) → O(h²) → O(h³) …, denominadores 2ᵏ − 1.',
        pares: 'E = K₁h² + K₂h⁴ + K₃h⁶ + … (p. ej. 2 puntos centrada o trapecio/Romberg): O(h²) → O(h⁴) → O(h⁶) …, denominadores 4ᵏ − 1.',
    };

    const PISTAS_CRITERIO = {
        fila: 'Se detiene cuando |R(k,k) − R(k,k−1)| ≤ ε: las dos últimas aproximaciones de la fila (como en el ejemplo resuelto).',
        diagonal: 'Se detiene cuando |R(k,k) − R(k−1,k−1)| ≤ ε: dos valores consecutivos de la diagonal principal (más conservador).',
    };

    // Ejemplo resuelto de los apuntes: f′(0.5) de f(x) = 3x·cos(x) con h = 0.1 y ε = 1e-5.
    const EJEMPLO = {
        funcion: { 'function-input': '3*x*cos(x)', 'point-x0': '0.5', 'step-h': '0.1', tolerance: '1e-5', 'max-rows': '10' },
        valores: { 'm-values': '1.692302, 1.805832, 1.860454, 1.887217', 'exact-value': '1.913609378', 'step-h': '0.1', tolerance: '1e-5' },
    };

    const estado = { modo: 'funcion', formula: 'progresiva', tipo: 'consecutivas', criterio: 'fila', hayResultado: false };

    const botonCalcular = document.getElementById('calcular-richardson');
    const botonEjemplo = document.getElementById('cargar-ejemplo');

    const grupoFuncion = document.getElementById('group-funcion');
    const grupoValores = document.getElementById('group-valores');
    const campoFilas = document.getElementById('max-rows-field');

    const bloqueDetalle = document.getElementById('richardson-detalle');
    const notaFormula = document.getElementById('note-formula');
    const notaExacta = document.getElementById('note-exacta');
    const notaAviso = document.getElementById('note-aviso');

    const panelPasos = document.getElementById('steps-panel');
    const tituloPasos = document.getElementById('steps-heading');
    const descripcionPasos = document.getElementById('steps-description');
    const seccionesPasos = document.getElementById('steps-sections');
    const cabeceraPasos = document.getElementById('steps-head');
    const cuerpoPasos = document.getElementById('steps-body');
    const resumenPasos = document.getElementById('steps-summary');

    const panelGrafica2 = document.getElementById('graph2-panel');
    const pistaGrafica = document.getElementById('graph-hint');

    const graficas = [
        { svg: 'graph-svg', marco: 'graph-frame', vacio: 'graph-empty', leyenda: 'graph-legend' },
        { svg: 'graph2-svg', marco: 'graph2-frame', vacio: null, leyenda: 'graph2-legend' },
    ].map((g) => ({
        grafica: GraficaSVG.montar(document.getElementById(g.svg)),
        marco: document.getElementById(g.marco),
        vacio: g.vacio ? document.getElementById(g.vacio) : null,
        leyenda: document.getElementById(g.leyenda),
    }));

    function valorDe(id) {
        return document.getElementById(id)?.value ?? '';
    }

    function leerDatos() {
        const datos = {
            modo: estado.modo,
            h: valorDe('step-h'),
            tolerancia: valorDe('tolerance'),
            criterio: estado.criterio,
        };
        if (estado.modo === 'funcion') {
            Object.assign(datos, {
                funcion: valorDe('function-input'),
                x0: valorDe('point-x0'),
                formula: estado.formula,
                maxFilas: valorDe('max-rows'),
            });
        } else {
            Object.assign(datos, {
                valores: valorDe('m-values'),
                tipoError: estado.tipo,
                exacta: valorDe('exact-value'),
            });
        }
        return datos;
    }

    function aproximado(valor) {
        return Number(valor.toPrecision(4));
    }

    // ---------------------------------------------------------------
    // Selectores (modo, fórmula, tipo de error y criterio)
    // ---------------------------------------------------------------
    function marcarActivo(selector, atributo, valor) {
        document.querySelectorAll(`${selector} [data-${atributo}]`).forEach((boton) => {
            const activo = boton.dataset[atributo] === valor;
            boton.classList.toggle('is-active', activo);
            boton.setAttribute('aria-pressed', String(activo));
        });
    }

    function aplicarModo(modo) {
        estado.modo = modo;
        marcarActivo('#mode-selector', 'modo', modo);
        document.getElementById('mode-hint').textContent = PISTAS_MODO[modo];
        grupoFuncion.hidden = modo !== 'funcion';
        grupoValores.hidden = modo !== 'valores';
        // En modo valores, las filas las fija la cantidad de aproximaciones escritas.
        campoFilas.hidden = modo !== 'funcion';
    }

    function aplicarFormula(formula) {
        estado.formula = formula;
        marcarActivo('#formula-selector', 'formula', formula);
        document.getElementById('formula-hint').textContent = PISTAS_FORMULA[formula];
    }

    function aplicarTipo(tipo) {
        estado.tipo = tipo;
        marcarActivo('#error-type-selector', 'tipo', tipo);
        document.getElementById('error-type-hint').textContent = PISTAS_TIPO[tipo];
    }

    function aplicarCriterio(criterio) {
        estado.criterio = criterio;
        marcarActivo('#criterion-selector', 'criterio', criterio);
        document.getElementById('criterion-hint').textContent = PISTAS_CRITERIO[criterio];
    }

    function conectarSelector(selector, atributo, aplicar, clave, recalcular) {
        document.querySelectorAll(`${selector} [data-${atributo}]`).forEach((boton) => {
            boton.addEventListener('click', function () {
                const valor = boton.dataset[atributo];
                if (valor === estado[clave]) {
                    return;
                }
                aplicar(valor);
                if (recalcular && estado.hayResultado) {
                    botonCalcular.click();
                } else if (!recalcular) {
                    limpiarSalida();
                }
            });
        });
    }

    // Cambiar de modo cambia los datos, así que se limpia el resultado;
    // cambiar fórmula, tipo o criterio recalcula si ya había un resultado.
    conectarSelector('#mode-selector', 'modo', aplicarModo, 'modo', false);
    conectarSelector('#formula-selector', 'formula', aplicarFormula, 'formula', true);
    conectarSelector('#error-type-selector', 'tipo', aplicarTipo, 'tipo', true);
    conectarSelector('#criterion-selector', 'criterio', aplicarCriterio, 'criterio', true);

    // ---------------------------------------------------------------
    // Pintado de resultados
    // ---------------------------------------------------------------
    function celda(valor) {
        const td = document.createElement('td');
        if (valor === null || valor === undefined) {
            td.className = 'is-empty';
        } else {
            td.textContent = formatearNumero(valor);
        }
        return td;
    }

    function pintarSecciones(secciones) {
        seccionesPasos.innerHTML = '';
        (secciones || []).forEach((seccion) => {
            const titulo = document.createElement('p');
            titulo.className = 'steps-description';
            const fuerte = document.createElement('strong');
            fuerte.textContent = seccion.titulo;
            titulo.appendChild(fuerte);

            const lista = document.createElement('ul');
            lista.className = 'steps-formulas';
            seccion.lineas.forEach((texto) => {
                const item = document.createElement('li');
                item.textContent = texto;
                lista.appendChild(item);
            });

            seccionesPasos.append(titulo, lista);
        });
    }

    function pintarPasos(pasos) {
        tituloPasos.textContent = pasos.titulo;
        descripcionPasos.textContent = pasos.descripcion;
        pintarSecciones(pasos.secciones);

        cabeceraPasos.innerHTML = '';
        const filaCabecera = document.createElement('tr');
        pasos.columnas.forEach((nombre) => {
            const th = document.createElement('th');
            th.textContent = nombre;
            filaCabecera.appendChild(th);
        });
        cabeceraPasos.appendChild(filaCabecera);

        const resaltadas = new Set((pasos.resaltar || []).map(([i, j]) => `${i},${j}`));
        cuerpoPasos.innerHTML = '';
        pasos.filas.forEach((fila, i) => {
            const tr = document.createElement('tr');
            fila.forEach((valor, j) => {
                const td = celda(valor);
                if (resaltadas.has(`${i},${j}`)) {
                    td.classList.add('is-highlight');
                }
                tr.appendChild(td);
            });
            cuerpoPasos.appendChild(tr);
        });

        resumenPasos.textContent = pasos.resumen || '';
        resumenPasos.hidden = !pasos.resumen;
        panelPasos.hidden = false;
    }

    function pintarNota(elemento, texto) {
        elemento.textContent = texto || '';
        elemento.hidden = !texto;
    }

    function pintarNotas(r) {
        if (r.modo === 'funcion') {
            pintarNota(notaFormula, `Método base: ${r.metodoBase}, ${r.formulaTexto}, con h = ${formatearNumero(r.h)}.`);
        } else {
            pintarNota(notaFormula, `Método base con error de ${r.metodoBase}, h inicial = ${formatearNumero(r.h)}.`);
        }

        if (r.exacta !== null && r.exacta !== undefined) {
            const etiqueta = r.modo === 'funcion' ? `f′(${formatearNumero(r.x0)}) exacta` : 'Valor real VR';
            pintarNota(notaExacta, `${etiqueta} = ${formatearNumero(r.exacta)}   ·   |error real| = ${aproximado(r.errorReal)}`);
        } else if (r.modo === 'funcion') {
            pintarNota(notaExacta, 'No se pudo derivar f(x) de forma simbólica, así que no se muestra el error real (el método funciona igual).');
        } else {
            pintarNota(notaExacta, '');
        }

        pintarNota(notaAviso, r.convergio ? '' : 'No se cumplió el criterio de paro: el valor mostrado es la mejor aproximación de la última fila calculada.');
    }

    function mostrarGrafica(g, config) {
        g.grafica.dibujar(config);
        GraficaSVG.pintarLeyenda(g.leyenda, g.grafica.leyenda());
        if (g.vacio) {
            g.vacio.hidden = true;
        }
        g.marco.hidden = false;
    }

    function dibujar(r) {
        const gr = r.grafica;
        const ultima = r.iteraciones.length - 1;

        // 1) Convergencia: columna base contra la diagonal (y el valor real si se conoce)
        const series1 = [
            { puntos: gr.convergencia.base, color: COLOR_BASE, ancho: 2.25, etiqueta: 'columna base M(h)' },
            { puntos: gr.convergencia.diagonal, color: COLOR_DIAGONAL, ancho: 2.5, etiqueta: 'diagonal R(k,k)' },
        ];
        if (gr.convergencia.exacta) {
            series1.push({ puntos: gr.convergencia.exacta, color: COLOR_EXACTA, ancho: 1.75, discontinua: true, etiqueta: 'valor real' });
        }
        mostrarGrafica(graficas[0], {
            series: series1,
            marcadores: [
                ...gr.convergencia.base.map((p) => ({ ...p, color: COLOR_BASE, radio: 3.5 })),
                ...gr.convergencia.diagonal.map((p) => ({ ...p, color: COLOR_DIAGONAL, radio: 3.5 })),
                { x: ultima, y: r.aproximacion, color: COLOR_FINAL, radio: 6, etiqueta: 'mejor aproximación' },
            ],
            xMin: 0,
            xMax: Math.max(ultima, 1),
            descripcion: 'Convergencia por fila de la columna base y de la diagonal de la tabla de Richardson',
        });
        pistaGrafica.hidden = false;

        // 2) Error en escala log-log (solo si se conoce el valor real)
        panelGrafica2.hidden = !gr.errores;
        if (gr.errores) {
            mostrarGrafica(graficas[1], {
                series: gr.errores.map((s) => ({ puntos: s.puntos, color: s.color, ancho: 2.25, etiqueta: s.etiqueta })),
                marcadores: gr.errores.flatMap((s) => s.puntos.filter(Boolean).map((p) => ({ ...p, color: s.color, radio: 3.5 }))),
                descripcion: 'Logaritmo del error de cada columna contra el logaritmo del paso h',
            });
        }
    }

    function limpiarSalida() {
        estado.hayResultado = false;
        mostrarResultado('');
        bloqueDetalle.hidden = true;
        panelPasos.hidden = true;
        panelGrafica2.hidden = true;
        pistaGrafica.hidden = true;
        graficas.forEach((g) => {
            g.grafica.limpiar();
            GraficaSVG.limpiarLeyenda(g.leyenda);
            g.marco.hidden = true;
            if (g.vacio) {
                g.vacio.hidden = false;
            }
        });
    }

    // ---------------------------------------------------------------
    // Eventos
    // ---------------------------------------------------------------
    botonCalcular?.addEventListener('click', async function () {
        botonCalcular.disabled = true;
        try {
            const resultado = await llamarApi('/api/richardson/calcular', leerDatos());

            mostrarResultado(resultado.mensaje);
            pintarNotas(resultado);
            bloqueDetalle.hidden = false;
            pintarPasos(resultado.pasos);
            dibujar(resultado);
            estado.hayResultado = true;
        } catch (error) {
            limpiarSalida();
            mostrarResultado(error.message, true);
        } finally {
            botonCalcular.disabled = false;
        }
    });

    botonEjemplo?.addEventListener('click', function () {
        Object.entries(EJEMPLO[estado.modo]).forEach(([id, valor]) => {
            document.getElementById(id).value = valor;
        });
        if (estado.modo === 'funcion') {
            aplicarFormula('progresiva');
        } else {
            aplicarTipo('consecutivas');
        }
        aplicarCriterio('fila');
        botonCalcular.click();
    });

    aplicarModo('funcion');
    aplicarFormula('progresiva');
    aplicarTipo('consecutivas');
    aplicarCriterio('fila');
    limpiarSalida();
});
