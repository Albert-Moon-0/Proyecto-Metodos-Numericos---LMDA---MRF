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
    const SVG = 'http://www.w3.org/2000/svg';
    const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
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

    // ---------------------------------------------------- Gráfica de error

    // series: [{ nombre, color, punteada, puntos: [{ x, y, etiqueta }] }] con y > 0 (escala log).
    function graficaLog(series, { etiquetaX }) {
        const ANCHO = 640;
        const ALTO = 240;
        const M = { izq: 54, der: 96, arr: 14, aba: 34 };
        const piso = 1e-17;
        const todos = series.flatMap((s) => s.puntos);
        const xs = todos.map((p) => p.x);
        const logs = todos.map((p) => Math.log10(Math.max(p.y, piso)));
        const xMin = Math.min(...xs);
        const xMax = Math.max(...xs);
        let yMin = Math.floor(Math.min(...logs));
        let yMax = Math.ceil(Math.max(...logs));
        if (yMin === yMax) { yMin -= 1; yMax += 1; }
        const sx = (x) => M.izq + (xMax === xMin ? 0.5 : (x - xMin) / (xMax - xMin)) * (ANCHO - M.izq - M.der);
        const sy = (y) => M.arr + (yMax - Math.log10(Math.max(y, piso))) / (yMax - yMin) * (ALTO - M.arr - M.aba);

        const svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
        svg.setAttribute('class', 'exacto-grafica');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', `Error en escala logarítmica: ${series.map((s) => s.nombre).join(' y ')}`);
        const nodo = (tipo, atributos, texto) => {
            const n = document.createElementNS(SVG, tipo);
            Object.entries(atributos).forEach(([k, v]) => n.setAttribute(k, v));
            if (texto !== undefined) n.textContent = texto;
            svg.appendChild(n);
            return n;
        };

        // Rejilla y eje Y: una línea por potencia de 10 (como mucho ~7 etiquetas).
        const salto = Math.max(1, Math.ceil((yMax - yMin) / 6));
        for (let k = yMax; k >= yMin; k -= salto) {
            const y = sy(10 ** k);
            nodo('line', { x1: M.izq, x2: ANCHO - M.der, y1: y, y2: y, class: 'exacto-grafica__rejilla' });
            nodo('text', { x: M.izq - 8, y: y + 4, 'text-anchor': 'end', class: 'exacto-grafica__eje' },
                `10${String(k).replace(/[-0-9]/g, (c) => SUPER[c])}`);
        }
        // Eje X: iteraciones o valores de t.
        const enteros = xs.every(Number.isInteger) && xMax - xMin <= 30;
        const marcasX = enteros
            ? [...new Set(xs)].filter((x, i, arr) => arr.length <= 12 || i % Math.ceil(arr.length / 12) === 0)
            : Array.from({ length: 5 }, (_, i) => xMin + (i / 4) * (xMax - xMin));
        marcasX.forEach((x) => nodo('text', { x: sx(x), y: ALTO - M.aba + 18, 'text-anchor': 'middle', class: 'exacto-grafica__eje' },
            enteros ? String(x) : num(x, 3)));
        nodo('text', { x: (M.izq + ANCHO - M.der) / 2, y: ALTO - 2, 'text-anchor': 'middle', class: 'exacto-grafica__eje' }, etiquetaX);

        // Posición de las etiquetas directas: si dos quedan a menos de 13 px, se separan.
        const etiquetasY = series.map((serie) => sy(serie.puntos[serie.puntos.length - 1].y) + 4);
        const orden = etiquetasY.map((y, i) => i).sort((a, b) => etiquetasY[a] - etiquetasY[b]);
        for (let k = 1; k < orden.length; k++) {
            const previa = etiquetasY[orden[k - 1]];
            if (etiquetasY[orden[k]] - previa < 13) etiquetasY[orden[k]] = previa + 13;
        }

        series.forEach((serie, indiceSerie) => {
            const puntos = serie.puntos;
            nodo('polyline', {
                points: puntos.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' '),
                fill: 'none', stroke: serie.color, 'stroke-width': 2,
                'stroke-dasharray': serie.punteada ? '6 4' : 'none', 'stroke-linejoin': 'round',
            });
            if (puntos.length <= 40) {
                puntos.forEach((p) => nodo('circle', {
                    cx: sx(p.x), cy: sy(p.y), r: 4, fill: serie.color, stroke: '#12161f', 'stroke-width': 2,
                }));
            }
            // Etiqueta directa al final de la línea (además de la leyenda).
            const ultimo = puntos[puntos.length - 1];
            nodo('text', { x: sx(ultimo.x) + 10, y: etiquetasY[indiceSerie], class: 'exacto-grafica__etiqueta' }, serie.corto || serie.nombre);
        });

        // Capa de hover: una franja por cada x con su tooltip.
        const tooltip = crear('div', 'exacto-tooltip');
        tooltip.hidden = true;
        const guia = nodo('line', { y1: M.arr, y2: ALTO - M.aba, class: 'exacto-grafica__guia', visibility: 'hidden' });
        const columnas = [...new Set(xs)].sort((a, b) => a - b);
        columnas.forEach((x, i) => {
            const izquierda = i === 0 ? M.izq : (sx(columnas[i - 1]) + sx(x)) / 2;
            const derecha = i === columnas.length - 1 ? ANCHO - M.der : (sx(x) + sx(columnas[i + 1])) / 2;
            const franja = nodo('rect', { x: izquierda, y: M.arr, width: Math.max(1, derecha - izquierda), height: ALTO - M.arr - M.aba, fill: 'transparent' });
            franja.addEventListener('mouseenter', () => {
                guia.setAttribute('x1', sx(x));
                guia.setAttribute('x2', sx(x));
                guia.setAttribute('visibility', 'visible');
                tooltip.replaceChildren(crear('strong', null, `${etiquetaX} = ${num(x, 6)}`));
                series.forEach((serie) => {
                    const punto = serie.puntos.find((p) => p.x === x);
                    if (!punto) return;
                    const linea = crear('div', 'exacto-tooltip__linea');
                    const muestra = crear('span', 'exacto-tooltip__muestra');
                    muestra.style.background = serie.color;
                    linea.append(muestra, crear('span', null, `${serie.nombre}: ${num(punto.y, 4)}`));
                    tooltip.appendChild(linea);
                });
                tooltip.hidden = false;
                const caja = svg.getBoundingClientRect();
                const proporcion = caja.width / ANCHO;
                tooltip.style.left = `${Math.min(sx(x) * proporcion + 12, caja.width - 220)}px`;
                tooltip.style.top = '8px';
            });
        });
        svg.addEventListener('mouseleave', () => {
            tooltip.hidden = true;
            guia.setAttribute('visibility', 'hidden');
        });

        const contenedor = crear('div', 'exacto-grafica-marco');
        const leyenda = crear('div', 'exacto-leyenda');
        series.forEach((serie) => {
            const item = crear('span', 'exacto-leyenda__item');
            const muestra = crear('span', 'exacto-leyenda__muestra' + (serie.punteada ? ' exacto-leyenda__muestra--punteada' : ''));
            muestra.style.setProperty('--color', serie.color);
            item.append(muestra, crear('span', null, serie.nombre));
            leyenda.appendChild(item);
        });
        contenedor.append(leyenda, svg, tooltip);
        return contenedor;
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
