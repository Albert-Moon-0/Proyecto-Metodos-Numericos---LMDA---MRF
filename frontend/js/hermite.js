// Lógica de interfaz para la Interpolación de Hermite (Diferencias divididas
// con nodos repetidos y Forma de Lagrange).
// El cálculo real se hace en el backend (Python, metodos/hermite.py);
// este archivo lee los inputs, llama a la API, pinta las formas del
// polinomio, la tabla del procedimiento paso a paso y dibuja las gráficas de
// f(x), H(x) y las rectas tangentes en los nodos con el módulo grafica.js.
// Cárgalo después de api.js, tablas-y-recursos.js y grafica.js.

document.addEventListener('DOMContentLoaded', function () {
    const { formatearNumero, mostrarResultado } = TablasYRecursos;

    const COLOR_F = '#4fd1c5';
    const COLOR_H = '#b892f0';
    const COLOR_NODOS = '#f2a4a0';
    const COLOR_TANGENTES = '#f5b971';
    const COLOR_EVALUACION = '#f6c177';

    const PISTAS = {
        diferencias: 'Duplica cada nodo (z₂ᵢ = z₂ᵢ₊₁ = xᵢ) y usa f[z₂ᵢ, z₂ᵢ₊₁] = f′(xᵢ). H(x) = f[z₀] + Σ f[z₀,…,zₖ]·Π (x − zⱼ), j < k.',
        lagrange: 'H(x) = Σ f(xⱼ)·Hⱼ(x) + Σ f′(xⱼ)·Ĥⱼ(x), con Hⱼ = [1 − 2(x − xⱼ)L′ⱼ(xⱼ)]·Lⱼ(x)² y Ĥⱼ = (x − xⱼ)·Lⱼ(x)².',
    };

    // Ejemplo resuelto de los apuntes: nodos −1 y 2 con f = −9, 12 y f′ = 10, 13.
    const EJEMPLO = { funcion: 'x^3 - x^2 + 5*x - 2', a: '-1', b: '2', puntos: '2', xEvaluar: '0.5' };

    const estado = { metodo: 'diferencias', hayResultado: false };

    const botonCalcular = document.getElementById('calcular-hermite');
    const botonEjemplo = document.getElementById('usar-ejemplo');
    const botonCopiar = document.getElementById('copiar-polinomio');
    const botonesMetodo = document.querySelectorAll('#method-selector [data-metodo]');
    const pistaMetodo = document.getElementById('method-hint');

    const bloqueResultado = document.getElementById('hermite-detalle');
    const bloqueForma = document.getElementById('method-form');
    const tituloForma = document.getElementById('method-form-title');
    const formaEl = document.getElementById('method-form-output');
    const polinomioEl = document.getElementById('polynomial-output');
    const evaluacionEl = document.getElementById('evaluation-output');
    const errorMaxEl = document.getElementById('max-error-output');
    const comparacionEl = document.getElementById('comparison-output');

    const graficaVacia = document.getElementById('graph-empty');
    const marcoGrafica = document.getElementById('graph-frame');
    const leyenda = document.getElementById('graph-legend');

    const panelPasos = document.getElementById('steps-panel');
    const tituloPasos = document.getElementById('steps-heading');
    const descripcionPasos = document.getElementById('steps-description');
    const formulasPasos = document.getElementById('steps-formulas');
    const cabeceraPasos = document.getElementById('steps-head');
    const cuerpoPasos = document.getElementById('steps-body');
    const resumenPasos = document.getElementById('steps-summary');

    const grafica = GraficaSVG.montar(document.getElementById('graph-svg'));

    function valorDe(id) {
        return document.getElementById(id)?.value ?? '';
    }

    function leerDatos() {
        return {
            metodo: estado.metodo,
            funcion: valorDe('function-input'),
            a: valorDe('point-a'),
            b: valorDe('point-b'),
            puntos: valorDe('point-count'),
            xEvaluar: valorDe('evaluate-x'),
        };
    }

    function aproximado(valor) {
        return Number(valor.toPrecision(4));
    }

    // ---------------------------------------------------------------
    // Selector de método
    // ---------------------------------------------------------------
    function aplicarMetodo(metodo) {
        estado.metodo = metodo;

        botonesMetodo.forEach((boton) => {
            const activo = boton.dataset.metodo === metodo;
            boton.classList.toggle('is-active', activo);
            boton.setAttribute('aria-pressed', String(activo));
        });

        pistaMetodo.textContent = PISTAS[metodo];
    }

    botonesMetodo.forEach((boton) => {
        boton.addEventListener('click', function () {
            if (boton.dataset.metodo === estado.metodo) {
                return;
            }
            aplicarMetodo(boton.dataset.metodo);

            // Si ya había un resultado en pantalla, se recalcula con el nuevo método.
            if (estado.hayResultado) {
                botonCalcular.click();
            }
        });
    });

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

    function pintarPasos(pasos) {
        tituloPasos.textContent = pasos.titulo;
        descripcionPasos.textContent = pasos.descripcion;

        formulasPasos.innerHTML = '';
        (pasos.formulas || []).forEach((texto) => {
            const item = document.createElement('li');
            item.textContent = texto;
            formulasPasos.appendChild(item);
        });
        formulasPasos.hidden = !(pasos.formulas || []).length;

        cabeceraPasos.innerHTML = '';
        const filaCabecera = document.createElement('tr');
        pasos.columnas.forEach((nombre) => {
            const th = document.createElement('th');
            th.textContent = nombre;
            filaCabecera.appendChild(th);
        });
        cabeceraPasos.appendChild(filaCabecera);

        const resaltadas = new Set((pasos.resaltar || []).map(([i, j]) => `${i},${j}`));
        // Celdas donde la división 0/0 se sustituyó por f′(xᵢ).
        const conDerivada = new Set((pasos.derivadas || []).map(([i, j]) => `${i},${j}`));

        cuerpoPasos.innerHTML = '';
        pasos.filas.forEach((fila, i) => {
            const tr = document.createElement('tr');
            fila.forEach((valor, j) => {
                const td = celda(valor);
                const clave = `${i},${j}`;
                if (resaltadas.has(clave)) {
                    td.classList.add('is-highlight');
                }
                if (conDerivada.has(clave)) {
                    td.classList.add('is-derivative');
                    td.title = 'f′(xᵢ): nodos repetidos, se usa la derivada en lugar de 0/0';
                }
                tr.appendChild(td);
            });
            cuerpoPasos.appendChild(tr);
        });

        resumenPasos.textContent = pasos.resumen || '';
        resumenPasos.hidden = !pasos.resumen;
        panelPasos.hidden = false;
    }

    function textoEvaluacion(ev) {
        if (!ev) {
            return '';
        }

        let texto = `H(${formatearNumero(ev.x)}) = ${formatearNumero(ev.p)}`;
        if (ev.f !== null && ev.f !== undefined) {
            texto += `   ·   f(${formatearNumero(ev.x)}) = ${formatearNumero(ev.f)}`;
            texto += `   ·   |error| = ${aproximado(ev.error)}`;
        }
        if (ev.fueraDeIntervalo) {
            texto += '   (fuera de [a, b]: es una extrapolación, el error suele crecer)';
        }
        return texto;
    }

    function textoComparacion(resultado) {
        const hermite = resultado.errorMaximo;
        const lagrange = resultado.errorMaximoLagrange;
        if (hermite === null || hermite === undefined || lagrange === null || lagrange === undefined) {
            return '';
        }
        return `Comparación: Lagrange con los mismos ${resultado.cantidad} nodos (sin usar f′, grado ${resultado.cantidad - 1}) `
            + `tiene un error máximo de ${aproximado(lagrange)}.`;
    }

    function dibujar(resultado) {
        const marcadores = resultado.nodos.map((n) => ({
            x: n.x, y: n.fx, color: COLOR_NODOS, etiqueta: 'nodos (xᵢ, f(xᵢ))',
        }));

        const ev = resultado.evaluacion;
        if (ev) {
            marcadores.push({
                x: ev.x, y: ev.p, color: COLOR_EVALUACION, radio: 6, etiqueta: `H(${formatearNumero(ev.x)})`,
            });
        }

        grafica.dibujar({
            series: [
                { puntos: resultado.grafica.puntosF, color: COLOR_F, ancho: 2.5, etiqueta: 'f(x) original' },
                // defineEscala: false -> si H(x) se dispara entre nodos, no aplasta la gráfica de f(x)
                { puntos: resultado.grafica.puntosH, color: COLOR_H, ancho: 2.25, discontinua: true, etiqueta: 'H(x) polinomio de Hermite', defineEscala: false },
                { puntos: resultado.grafica.tangentes, color: COLOR_TANGENTES, ancho: 1.75, etiqueta: 'tangentes con pendiente f′(xᵢ)', defineEscala: false },
            ],
            marcadores,
            xMin: resultado.a,
            xMax: resultado.b,
            descripcion: 'Gráfica de la función original, de su polinomio de Hermite y de las rectas tangentes en los nodos',
        });

        GraficaSVG.pintarLeyenda(leyenda, grafica.leyenda());
        graficaVacia.hidden = true;
        marcoGrafica.hidden = false;
    }

    function limpiarSalida() {
        estado.hayResultado = false;
        mostrarResultado('');
        bloqueResultado.hidden = true;
        panelPasos.hidden = true;
        marcoGrafica.hidden = true;
        graficaVacia.hidden = false;
        grafica.limpiar();
        GraficaSVG.limpiarLeyenda(leyenda);
    }

    // ---------------------------------------------------------------
    // Eventos
    // ---------------------------------------------------------------
    botonCalcular?.addEventListener('click', async function () {
        botonCalcular.disabled = true;
        try {
            const datos = leerDatos();
            const resultado = await llamarApi('/api/hermite/calcular', datos);

            mostrarResultado(resultado.mensaje);
            Pipeline.ofrecer(Pipelines.hermite(resultado, datos));

            if (resultado.formaMetodo) {
                tituloForma.textContent = resultado.formaMetodo.etiqueta;
                formaEl.textContent = resultado.formaMetodo.texto;
                bloqueForma.hidden = false;
            } else {
                bloqueForma.hidden = true;
            }

            polinomioEl.textContent = `H(x) = ${resultado.polinomio}`;
            polinomioEl.dataset.expresion = resultado.polinomio;
            evaluacionEl.textContent = textoEvaluacion(resultado.evaluacion);
            evaluacionEl.hidden = !resultado.evaluacion;

            const errorMax = resultado.errorMaximo;
            errorMaxEl.textContent = errorMax === null || errorMax === undefined
                ? ''
                : `Error máximo observado |f(x) − H(x)| en [a, b]: ${aproximado(errorMax)}`;
            comparacionEl.textContent = textoComparacion(resultado);
            comparacionEl.hidden = !comparacionEl.textContent;

            bloqueResultado.hidden = false;
            pintarPasos(resultado.pasos);
            dibujar(resultado);
            estado.hayResultado = true;
        } catch (error) {
            Pipeline.limpiar();
            limpiarSalida();
            mostrarResultado(error.message, true);
        } finally {
            botonCalcular.disabled = false;
        }
    });

    botonEjemplo?.addEventListener('click', function () {
        document.getElementById('function-input').value = EJEMPLO.funcion;
        document.getElementById('point-a').value = EJEMPLO.a;
        document.getElementById('point-b').value = EJEMPLO.b;
        document.getElementById('point-count').value = EJEMPLO.puntos;
        document.getElementById('evaluate-x').value = EJEMPLO.xEvaluar;
        botonCalcular.click();
    });

    botonCopiar?.addEventListener('click', async function () {
        const expresion = polinomioEl.dataset.expresion;
        if (!expresion) {
            return;
        }

        const textoOriginal = botonCopiar.textContent;
        try {
            await navigator.clipboard.writeText(expresion);
            botonCopiar.textContent = 'Copiado';
        } catch (error) {
            botonCopiar.textContent = 'No se pudo copiar';
        }
        setTimeout(() => { botonCopiar.textContent = textoOriginal; }, 1500);
    });

    aplicarMetodo('diferencias');
    limpiarSalida();
});
