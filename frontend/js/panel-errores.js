// Panel "Comparación con la solución exacta".
//
// Después de que un método calcula, este panel pide al backend
// (metodos/referencia_exacta.py) el valor exacto con SymPy/mpmath y muestra:
//   - el valor exacto (forma cerrada si existe: √2, 2π, 1 − cos 1, y(t) = ...),
//   - el error REAL de la aproximación y cuántos dígitos son correctos,
//   - en raíces: el error real contra el error que ESTIMA el método, iteración
//     por iteración (gráfica logarítmica) y el orden de convergencia real,
//   - en EDO: el error en cada tᵢ.
//
// Se pide en segundo plano: el resultado del método se muestra al instante y
// el panel se llena cuando llega la referencia.
//
// Uso:
//   PanelErrores.raiz({ funcion, tipo: 'f' | 'g', aproximaciones, erroresEstimados, nombreEstimado })
//   PanelErrores.integral({ funcion, a, b, aproximacion })
//   PanelErrores.edo({ funcion, t0, w0, puntos: [{ t, w }] })
//   PanelErrores.limpiar()

(function (global) {
    const COLOR_REAL = '#338ced';      // serie 1 de la paleta categórica (modo oscuro)
    const COLOR_ESTIMADO = '#e76624';  // serie 2
    const num = (x, cifras) => PasoAPaso.num(x, cifras);

    let panel = null;
    let peticion = 0;

    function crear(etiqueta, clase, texto) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (texto !== undefined && texto !== null) nodo.textContent = texto;
        return nodo;
    }

    function asegurarPanel() {
        if (panel) return panel;
        // Algunas páginas (Runge-Kutta) no usan el layout .metodo-salida.
        const resultado = document.querySelector('.metodo-salida .result-panel') || document.querySelector('.result-panel');
        if (!resultado) return null;
        panel = crear('section', 'panel panel--exacto');
        panel.setAttribute('aria-labelledby', 'exacto-titulo');
        panel.setAttribute('aria-live', 'polite');
        panel.hidden = true;
        resultado.after(panel);
        return panel;
    }

    function encabezado(etiquetaFuente) {
        const caja = crear('div', 'exacto-encabezado');
        const titulo = crear('h2', null, 'Comparación con la solución exacta');
        titulo.id = 'exacto-titulo';
        caja.append(titulo, crear('span', 'exacto-chip', etiquetaFuente));
        return caja;
    }

    function estadoCargando() {
        panel.replaceChildren(encabezado('SymPy'), crear('p', 'exacto-nota', 'Calculando el valor exacto con SymPy…'));
        panel.hidden = false;
    }

    function estadoError(mensaje) {
        panel.replaceChildren(encabezado('SymPy'), crear('p', 'exacto-nota exacto-nota--aviso', mensaje));
        panel.hidden = false;
    }

    function tile(etiqueta, valor, detalle, destacado) {
        const caja = crear('div', 'exacto-tile' + (destacado ? ' exacto-tile--destacado' : ''));
        caja.append(crear('span', 'exacto-tile__etiqueta', etiqueta), crear('strong', 'exacto-tile__valor', valor));
        if (detalle) caja.appendChild(crear('span', 'exacto-tile__detalle', detalle));
        return caja;
    }

    function tilesComunes(datos, etiquetaExacto) {
        const exacta = datos.exacta;
        const principal = exacta.cerrada || exacta.solucion || num(exacta.valor, 12);
        const grilla = crear('div', 'exacto-tiles');
        grilla.append(
            tile(etiquetaExacto, principal, exacta.cerrada ? `= ${exacta.decimal}` : `${exacta.decimal}`),
            tile('Aproximación del método', num(datos.aproximacion, 12)),
            tile('Error real', num(datos.errorAbsoluto, 4),
                datos.errorRelativo !== null && datos.errorRelativo !== undefined
                    ? `Error relativo: ${num(datos.errorRelativo, 4)}` : null),
            tile('Dígitos correctos', datos.digitos === null || datos.digitos === undefined ? '—' : String(datos.digitos),
                'cifras significativas que coinciden con el valor exacto', true),
        );
        return grilla;
    }

    // La gráfica es el componente compartido js/grafica-lineas.js (cargarlo antes).
    function graficaLog(series, { etiquetaX }) {
        return GraficaLineas.crear({ series, etiquetaX, etiquetaY: 'Error', logY: true });
    }

    // ------------------------------------------------------------- Raíces

    function interpretarRaiz(datos, nombreEstimado) {
        const notas = [];
        const ultima = datos.iteraciones[datos.iteraciones.length - 1];
        if (ultima && ultima.errorEstimado !== undefined && ultima.errorAbsoluto > 0) {
            const razon = ultima.errorEstimado / ultima.errorAbsoluto;
            if (razon >= 1) {
                notas.push(`En la última iteración el error estimado (${nombreEstimado}) es ${num(razon, 3)} veces el error real: `
                    + 'el criterio de paro es conservador, la aproximación es mejor de lo que el método reporta.');
            } else {
                notas.push(`Ojo: en la última iteración el error real es ${num(1 / razon, 3)} veces mayor que el estimado (${nombreEstimado}). `
                    + 'El criterio de paro se cumplió antes de que la aproximación fuera tan buena como parece.');
            }
        } else if (ultima && ultima.errorAbsoluto === 0) {
            notas.push('La última aproximación coincide con la raíz exacta hasta la última cifra que guarda un double.');
        }
        if (datos.ordenReal !== null && datos.ordenReal !== undefined && datos.iteraciones.length >= 3) {
            notas.push(`Orden de convergencia medido con el error real: p ≈ ${num(datos.ordenReal, 3)} `
                + '(1 = lineal, ≈1.618 = Secante, 2 = cuadrático como Newton con raíz simple).');
        }
        return notas;
    }

    async function raiz({ funcion, tipo = 'f', aproximaciones, erroresEstimados, nombreEstimado = 'error estimado' }) {
        if (!asegurarPanel() || !aproximaciones?.length) return;
        const id = ++peticion;
        estadoCargando();
        try {
            const datos = await llamarApi('/api/referencia/raiz', { funcion, tipo, aproximaciones, erroresEstimados });
            if (id !== peticion) return;
            panel.replaceChildren(encabezado('SymPy · 30 dígitos'), tilesComunes(datos, 'Raíz exacta'));

            const series = [{
                nombre: 'Error real |pₙ − p*|', corto: 'real', color: COLOR_REAL,
                puntos: datos.iteraciones.map((f) => ({ x: f.n, y: f.errorAbsoluto })),
            }];
            const conEstimado = datos.iteraciones.filter((f) => typeof f.errorEstimado === 'number' && f.errorEstimado > 0);
            if (conEstimado.length) {
                series.push({
                    nombre: `Error estimado (${nombreEstimado})`, corto: 'estimado', color: COLOR_ESTIMADO, punteada: true,
                    puntos: conEstimado.map((f) => ({ x: f.n, y: f.errorEstimado })),
                });
            }
            if (datos.iteraciones.length >= 2) {
                panel.appendChild(graficaLog(series, { etiquetaX: 'Iteración' }));
            }
            interpretarRaiz(datos, nombreEstimado).forEach((nota) => panel.appendChild(crear('p', 'exacto-nota', nota)));
        } catch (error) {
            if (id === peticion) estadoError(error.message);
        }
    }

    // --------------------------------------------------------- Integrales

    async function integral({ funcion, a, b, aproximacion }) {
        if (!asegurarPanel()) return;
        const id = ++peticion;
        estadoCargando();
        try {
            const datos = await llamarApi('/api/referencia/integral', { funcion, a, b, aproximacion });
            if (id !== peticion) return;
            panel.replaceChildren(encabezado('SymPy · 30 dígitos'), tilesComunes(datos, 'Integral exacta'));
            if (datos.exacta.primitiva) {
                panel.appendChild(crear('p', 'exacto-formula', `Primitiva: F(x) = ${datos.exacta.primitiva},   ∫ f(x) dx = F(b) − F(a)`));
            } else if (!datos.exacta.cerrada) {
                panel.appendChild(crear('p', 'exacto-nota', 'SymPy no encontró una primitiva en forma cerrada; el valor exacto se calculó con integración numérica de 30 dígitos (mpmath).'));
            }
            if (!datos.exacta.confiable) {
                panel.appendChild(crear('p', 'exacto-nota exacto-nota--aviso', 'La integral de referencia tiene poca precisión (f puede tener una singularidad u oscilar mucho en el intervalo).'));
            }
        } catch (error) {
            if (id === peticion) estadoError(error.message);
        }
    }

    // ----------------------------------------------------------------- EDO

    async function edo({ funcion, t0, w0, puntos }) {
        if (!asegurarPanel() || !puntos?.length) return;
        const id = ++peticion;
        estadoCargando();
        try {
            const datos = await llamarApi('/api/referencia/edo', { funcion, t0, w0, puntos });
            if (id !== peticion) return;
            const exacta = datos.exacta;
            const fuente = exacta.fuente === 'sympy' ? 'SymPy · dsolve' : 'Referencia RK4 fina';
            const final = datos.puntos[datos.puntos.length - 1];
            const grilla = crear('div', 'exacto-tiles');
            grilla.append(
                tile('Solución exacta', exacta.solucion ? `y(t) = ${exacta.solucion}` : 'Sin forma cerrada',
                    exacta.solucion ? null : 'SymPy no pudo resolverla; se usa una referencia numérica'),
                tile(`y(${num(final.t, 6)}) exacto`, num(exacta.valor, 12), `Aproximación: ${num(datos.aproximacion, 12)}`),
                tile('Error en el último punto', num(datos.errorAbsoluto, 4), `Error máximo en la malla: ${num(datos.errorMaximo, 4)}`),
                tile('Dígitos correctos', datos.digitos === null ? '—' : String(datos.digitos), 'en el último punto', true),
            );
            panel.replaceChildren(encabezado(fuente), grilla);
            const conError = datos.puntos.filter((f) => f.errorAbsoluto > 0);
            if (conError.length >= 2) {
                panel.appendChild(graficaLog([{
                    nombre: 'Error real |y(tᵢ) − wᵢ|', corto: 'error', color: COLOR_REAL,
                    puntos: conError.map((f) => ({ x: f.t, y: f.errorAbsoluto })),
                }], { etiquetaX: 't' }));
                panel.appendChild(crear('p', 'exacto-nota',
                    'El error se acumula paso a paso: cada wᵢ parte de wᵢ₋₁, que ya traía error. Duplica el número de subintervalos: '
                    + 'en Euler el error final se reduce a la mitad (orden 1); en Taylor de orden p o RK-p, unas 2ᵖ veces.'));
            }
            if (exacta.fuente === 'rk4') {
                panel.appendChild(crear('p', 'exacto-nota',
                    `Referencia: RK4 con 2000 pasos por unidad de t (error estimado de la referencia ≈ ${num(exacta.errorReferencia, 2)}).`));
            }
        } catch (error) {
            if (id === peticion) estadoError(error.message);
        }
    }

    function limpiar() {
        peticion++;
        if (panel) {
            panel.hidden = true;
            panel.replaceChildren();
        }
    }

    global.PanelErrores = { raiz, integral, edo, limpiar };
})(typeof window !== 'undefined' ? window : globalThis);
