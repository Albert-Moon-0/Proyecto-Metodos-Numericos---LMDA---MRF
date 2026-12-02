// Lógica de interfaz para Punto Fijo.
// El cálculo real (iteraciones, derivada simbólica g'(x) y el muestreo
// de puntos para graficar) se hace en el backend (Python); este archivo
// lee los inputs, llama a la API, pinta la tabla (usando
// comun/tablas-y-recursos.js), pinta el panel de criterios de
// existencia/unicidad y dibuja la gráfica SVG de g(x), |g'(x)| y y = x.

document.addEventListener('DOMContentLoaded', function () {
    const botonCalcular = document.getElementById('calcular-punto-fijo');
    const { pintarTabla, limpiarTabla, mostrarResultado, formatearNumero } = TablasYRecursos;

    function leerDatos() {
        return {
            funcion: document.getElementById('function-input')?.value ?? '',
            p0: document.getElementById('p0-input')?.value ?? '',
            tolerancia: document.getElementById('tolerance')?.value ?? '',
            maxIteraciones: document.getElementById('max-iterations')?.value ?? '',
            a: document.getElementById('point-a')?.value ?? '',
            b: document.getElementById('point-b')?.value ?? '',
        };
    }

    // ---------- Panel de criterios de existencia / unicidad ----------

    function limpiarAnalisis() {
        const lista = document.getElementById('criteria-list');
        const resumen = document.getElementById('analysis-summary');
        if (lista) lista.innerHTML = '';
        if (resumen) {
            resumen.textContent = '';
            resumen.className = '';
        }
    }

    function pintarCriterios(analisis) {
        const lista = document.getElementById('criteria-list');
        const resumen = document.getElementById('analysis-summary');
        if (!lista || !resumen) return;

        lista.innerHTML = '';

        const itemMapeo = document.createElement('div');
        itemMapeo.className = `criteria-item ${analisis.cumpleMapeo ? 'criteria-item--ok' : 'criteria-item--fail'}`;
        const rangoTexto = (analisis.gMin !== null && analisis.gMax !== null)
            ? `g(x) toma valores entre ${formatearNumero(analisis.gMin)} y ${formatearNumero(analisis.gMax)} en [a, b].`
            : 'g(x) no pudo evaluarse en todo el intervalo.';
        itemMapeo.innerHTML = `
            <span class="criteria-item__icon">${analisis.cumpleMapeo ? '✓' : '✕'}</span>
            <span class="criteria-item__text"><strong>Existencia (mapeo):</strong> g(x) ∈ [a, b] para todo x ∈ [a, b]. ${rangoTexto}</span>
        `;
        lista.appendChild(itemMapeo);

        const itemContraccion = document.createElement('div');
        itemContraccion.className = `criteria-item ${analisis.cumpleContraccion ? 'criteria-item--ok' : 'criteria-item--fail'}`;
        const kTexto = analisis.kMax !== null
            ? `máximo de |g'(x)| en [a, b] ≈ ${formatearNumero(analisis.kMax)}.`
            : 'no se pudo calcular |g\'(x)| en el intervalo.';
        itemContraccion.innerHTML = `
            <span class="criteria-item__icon">${analisis.cumpleContraccion ? '✓' : '✕'}</span>
            <span class="criteria-item__text"><strong>Unicidad (contracción):</strong> |g'(x)| ≤ k &lt; 1 para todo x ∈ [a, b]; ${kTexto}</span>
        `;
        lista.appendChild(itemContraccion);

        resumen.textContent = analisis.mensaje;
        resumen.className = `analysis-summary ${analisis.cumpleAmbos ? 'analysis-summary--ok' : 'analysis-summary--fail'}`;
    }

    

    // ---------- Envío del formulario ----------

    botonCalcular?.addEventListener('click', async function () {
    botonCalcular.disabled = true;
    try {
        const datos = leerDatos();
        const resultado = await llamarApi('/api/punto-fijo/calcular', datos);

        pintarTabla(resultado.iteraciones, (fila) => [
            fila.iteracion,
            fila.p0,
            fila.gp0,
            fila.p1,
            fila.errorAbsoluto,
            fila.errorAproximado,
        ]);
        mostrarResultado(resultado.mensaje);
        PasoAPaso.mostrar(Explicaciones.puntoFijo(resultado, datos));
        Pipeline.ofrecer(Pipelines.puntoFijo(resultado, datos));
        PanelErrores.raiz({
            funcion: datos.funcion,
            tipo: 'g',
            aproximaciones: resultado.iteraciones.map((fila) => fila.p1),
            erroresEstimados: resultado.iteraciones.map((fila) => fila.errorAbsoluto),
            nombreEstimado: '|pₙ₊₁ − pₙ|',
        });
        const an = resultado.analisisIntervalo;

        // 1) Criterios: independientes de la gráfica
        if (an) {
            pintarCriterios(an);
        } else {
            limpiarAnalisis();
        }

        // 2) Gráfica: si falla, no afecta a lo anterior
        try {
            GraficaPuntoFijo.mostrar({
                mensaje: resultado.mensaje,
                grafica: {
                    dominio: an.grafica.dominio,
                    puntos: an.grafica.puntosG,
                    derivada: an.grafica.puntosDerivadaAbs,
                    pasos: resultado.iteraciones.map((f) => ({ p: Number(f.p0), gp: Number(f.gp0) })),
                    a: Number(an.a),
                    b: Number(an.b),
                },
            });
        } catch (errorGrafica) {
            console.error('Error al dibujar la gráfica de Punto Fijo:', errorGrafica);
        }
    } catch (error) {
        limpiarTabla();
        limpiarAnalisis();
        PasoAPaso.limpiar();
        Pipeline.limpiar();
        PanelErrores.limpiar();
        // Nombre del método de limpieza: usa el mismo que en secante.js
        if (typeof GraficaPuntoFijo?.limpiar === 'function') GraficaPuntoFijo.limpiar();
        mostrarResultado(error.message, true);
    } finally {
        botonCalcular.disabled = false;
    }
});
});
