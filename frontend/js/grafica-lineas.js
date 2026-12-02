// Gráfica de líneas en SVG, compartida por el panel de errores y las comparativas.
//
//   const nodo = GraficaLineas.crear({
//       series: [{ nombre, corto, color, punteada, puntos: [{ x, y }] }],
//       etiquetaX: 'Evaluaciones de f', etiquetaY: 'Error',
//       logX: true, logY: true,        // escalas logarítmicas (errores, costos)
//       rangoY: [min, max],            // opcional, solo en escala lineal
//   });
//   contenedor.appendChild(nodo);
//
// Reglas de la guía de visualización del proyecto: líneas de 2 px, marcadores
// de 8 px, rejilla tenue, una sola escala en Y, leyenda siempre que haya 2 o más
// series y etiquetas directas al final de la línea cuando son 4 o menos. Un
// y = null corta la línea (huecos donde f no existe). Al pasar el mouse se
// resalta la x más cercana y el tooltip muestra el valor de cada serie ahí.
//
// Paleta categórica (modo oscuro) en orden fijo; el color lo decide quien llama
// para que cada método conserve el suyo aunque cambie la selección.

(function (global) {
    const PALETA = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
    const SVG = 'http://www.w3.org/2000/svg';
    const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
    const PISO_LOG = 1e-17;

    function crearEl(etiqueta, clase, texto) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (texto !== undefined && texto !== null) nodo.textContent = texto;
        return nodo;
    }

    function numero(x, cifras = 4) {
        if (global.PasoAPaso) return global.PasoAPaso.num(x, cifras);
        return Number(x.toPrecision(cifras)).toString();
    }

    function potencia(k) {
        return `10${String(k).replace(/[-0-9]/g, (c) => SUPER[c])}`;
    }

    function pasoBonito(rango, marcas) {
        const bruto = rango / Math.max(1, marcas);
        const magnitud = 10 ** Math.floor(Math.log10(bruto));
        const normal = bruto / magnitud;
        return (normal < 1.5 ? 1 : normal < 3 ? 2 : normal < 7 ? 5 : 10) * magnitud;
    }

    function eje(minimo, maximo, logaritmico) {
        if (logaritmico) {
            let a = Math.floor(Math.log10(minimo));
            let b = Math.ceil(Math.log10(maximo));
            if (a === b) { a -= 1; b += 1; }
            const salto = Math.max(1, Math.ceil((b - a) / 6));
            const marcas = [];
            for (let k = a; k <= b; k += salto) marcas.push({ valor: 10 ** k, texto: potencia(k) });
            return { a, b, marcas, f: (v) => Math.log10(v) };
        }
        if (minimo === maximo) { minimo -= 1; maximo += 1; }
        const paso = pasoBonito(maximo - minimo, 5);
        const a = Math.floor(minimo / paso) * paso;
        const b = Math.ceil(maximo / paso) * paso;
        const marcas = [];
        for (let v = a; v <= b + paso / 2; v += paso) marcas.push({ valor: v, texto: numero(Math.abs(v) < paso / 1e6 ? 0 : v, 3) });
        return { a, b, marcas, f: (v) => v };
    }

    function crear({ series, etiquetaX = 'x', etiquetaY = '', logX = false, logY = true, rangoY = null, alto = 260 }) {
        const ANCHO = 640;
        const M = { izq: 58, der: series.length <= 4 ? 96 : 20, arr: 14, aba: 36 };

        const valida = (p) => p.y !== null && p.y !== undefined && Number.isFinite(p.y)
            && Number.isFinite(p.x) && (!logX || p.x > 0);
        const ajustarY = (y) => (logY ? Math.max(y, PISO_LOG) : y);
        const todos = series.flatMap((s) => s.puntos.filter(valida));
        if (todos.length === 0) return crearEl('p', 'exacto-nota', 'No hay datos que graficar.');

        const xs = todos.map((p) => p.x);
        let ys = todos.map((p) => ajustarY(p.y));
        if (rangoY && !logY) ys = ys.map((y) => Math.min(rangoY[1], Math.max(rangoY[0], y)));
        const ejeX = eje(Math.min(...xs), Math.max(...xs), logX);
        const ejeY = eje(rangoY && !logY ? rangoY[0] : Math.min(...ys), rangoY && !logY ? rangoY[1] : Math.max(...ys), logY);

        const sx = (x) => M.izq + (ejeX.f(x) - ejeX.a) / (ejeX.b - ejeX.a) * (ANCHO - M.izq - M.der);
        const sy = (y) => {
            let v = ajustarY(y);
            if (rangoY && !logY) v = Math.min(rangoY[1], Math.max(rangoY[0], v));
            return M.arr + (ejeY.b - ejeY.f(v)) / (ejeY.b - ejeY.a) * (alto - M.arr - M.aba);
        };

        const svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('viewBox', `0 0 ${ANCHO} ${alto}`);
        svg.setAttribute('class', 'exacto-grafica');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', `${etiquetaY || 'Valor'} contra ${etiquetaX}: ${series.map((s) => s.nombre).join(', ')}`);
        const nodo = (tipo, atributos, texto) => {
            const n = document.createElementNS(SVG, tipo);
            Object.entries(atributos).forEach(([k, v]) => n.setAttribute(k, v));
            if (texto !== undefined) n.textContent = texto;
            svg.appendChild(n);
            return n;
        };

        ejeY.marcas.forEach((m) => {
            const y = M.arr + (ejeY.b - ejeY.f(m.valor)) / (ejeY.b - ejeY.a) * (alto - M.arr - M.aba);
            nodo('line', { x1: M.izq, x2: ANCHO - M.der, y1: y, y2: y, class: 'exacto-grafica__rejilla' });
            nodo('text', { x: M.izq - 8, y: y + 4, 'text-anchor': 'end', class: 'exacto-grafica__eje' }, m.texto);
        });
        const marcasX = logX ? ejeX.marcas : ejeX.marcas.filter((m, i, arr) => arr.length <= 8 || i % 2 === 0);
        marcasX.forEach((m) => {
            const x = M.izq + (ejeX.f(m.valor) - ejeX.a) / (ejeX.b - ejeX.a) * (ANCHO - M.izq - M.der);
            nodo('text', { x, y: alto - M.aba + 18, 'text-anchor': 'middle', class: 'exacto-grafica__eje' }, m.texto);
        });
        nodo('text', { x: (M.izq + ANCHO - M.der) / 2, y: alto - 2, 'text-anchor': 'middle', class: 'exacto-grafica__eje' }, etiquetaX);
        if (etiquetaY) {
            nodo('text', { x: 12, y: (M.arr + alto - M.aba) / 2, 'text-anchor': 'middle', class: 'exacto-grafica__eje',
                transform: `rotate(-90 12 ${(M.arr + alto - M.aba) / 2})` }, etiquetaY);
        }

        // Etiquetas directas (≤ 4 series), separadas si quedan encimadas.
        const conEtiqueta = series.length <= 4;
        // La etiqueta va junto al punto más a la derecha (con h decreciente, el
        // último punto de la serie queda a la izquierda).
        const extremo = (s) => s.puntos.filter(valida).reduce((m, p) => (!m || p.x > m.x ? p : m), null);
        const finales = series.map((s) => {
            const p = extremo(s);
            return p ? sy(p.y) + 4 : null;
        });
        const orden = finales.map((y, i) => i).filter((i) => finales[i] !== null).sort((a, b) => finales[a] - finales[b]);
        for (let k = 1; k < orden.length; k++) {
            if (finales[orden[k]] - finales[orden[k - 1]] < 13) finales[orden[k]] = finales[orden[k - 1]] + 13;
        }

        series.forEach((serie, i) => {
            // Una polilínea por tramo continuo: un y nulo corta la línea.
            let tramo = [];
            const cerrar = () => {
                if (tramo.length > 1) {
                    nodo('polyline', {
                        points: tramo.join(' '), fill: 'none', stroke: serie.color, 'stroke-width': 2,
                        'stroke-dasharray': serie.punteada ? '6 4' : 'none', 'stroke-linejoin': 'round',
                    });
                }
                tramo = [];
            };
            if (!serie.sinLinea) {
                serie.puntos.forEach((p) => {
                    if (valida(p)) tramo.push(`${sx(p.x)},${sy(p.y)}`);
                    else cerrar();
                });
                cerrar();
            }
            const validos = serie.puntos.filter(valida);
            if (serie.marcadores !== false && (validos.length <= 40 || serie.sinLinea)) {
                validos.forEach((p) => nodo('circle', { cx: sx(p.x), cy: sy(p.y), r: 4, fill: serie.color, stroke: '#12161f', 'stroke-width': 2 }));
            }
            if (conEtiqueta && validos.length && finales[i] !== null) {
                nodo('text', { x: sx(extremo(serie).x) + 10, y: finales[i], class: 'exacto-grafica__etiqueta' }, serie.corto || serie.nombre);
            }
        });

        // Hover: la x más cercana al cursor y el valor de cada serie en ella.
        const tooltip = crearEl('div', 'exacto-tooltip');
        tooltip.hidden = true;
        const guia = nodo('line', { y1: M.arr, y2: alto - M.aba, class: 'exacto-grafica__guia', visibility: 'hidden' });
        const zona = nodo('rect', { x: M.izq, y: M.arr, width: ANCHO - M.izq - M.der, height: alto - M.arr - M.aba, fill: 'transparent' });
        zona.addEventListener('mousemove', (evento) => {
            const caja = svg.getBoundingClientRect();
            const escala = caja.width / ANCHO;
            const px = (evento.clientX - caja.left) / escala;
            let mejor = null;
            todos.forEach((p) => {
                const d = Math.abs(sx(p.x) - px);
                if (!mejor || d < mejor.d) mejor = { d, x: p.x };
            });
            if (!mejor) return;
            guia.setAttribute('x1', sx(mejor.x));
            guia.setAttribute('x2', sx(mejor.x));
            guia.setAttribute('visibility', 'visible');
            tooltip.replaceChildren(crearEl('strong', null, `${etiquetaX} = ${numero(mejor.x, 6)}`));
            series.forEach((serie) => {
                const cercano = serie.puntos.filter(valida)
                    .reduce((m, p) => (!m || Math.abs(sx(p.x) - sx(mejor.x)) < Math.abs(sx(m.x) - sx(mejor.x)) ? p : m), null);
                if (!cercano || Math.abs(sx(cercano.x) - sx(mejor.x)) > 14) return;
                const linea = crearEl('div', 'exacto-tooltip__linea');
                const muestra = crearEl('span', 'exacto-tooltip__muestra');
                muestra.style.background = serie.color;
                linea.append(muestra, crearEl('span', null, `${serie.nombre}: ${numero(cercano.y, 4)}`));
                tooltip.appendChild(linea);
            });
            tooltip.hidden = false;
            tooltip.style.left = `${Math.min(sx(mejor.x) * escala + 12, caja.width - 230)}px`;
            tooltip.style.top = '8px';
        });
        zona.addEventListener('mouseleave', () => {
            tooltip.hidden = true;
            guia.setAttribute('visibility', 'hidden');
        });

        const contenedor = crearEl('div', 'exacto-grafica-marco');
        if (series.length >= 2) {
            const leyenda = crearEl('div', 'exacto-leyenda');
            series.forEach((serie) => {
                const item = crearEl('span', 'exacto-leyenda__item');
                const muestra = crearEl('span', 'exacto-leyenda__muestra' + (serie.punteada ? ' exacto-leyenda__muestra--punteada' : ''));
                muestra.style.setProperty('--color', serie.color);
                item.append(muestra, crearEl('span', null, serie.nombre));
                leyenda.appendChild(item);
            });
            contenedor.appendChild(leyenda);
        }
        contenedor.append(svg, tooltip);
        return contenedor;
    }

    // Un valor por categoría (método). Con escala log se dibuja como puntos
    // (una barra en escala log insinúa un cero que no existe); con escala
    // lineal, como barras horizontales desde 0.
    //   items: [{ nombre, color, valor }]  (valor null = no aplica, se omite)
    function categorias({ items, etiqueta, log = false, formato = (v) => numero(v, 3) }) {
        const validos = items.filter((it) => typeof it.valor === 'number' && Number.isFinite(it.valor) && (!log || it.valor > 0));
        if (!validos.length) return crearEl('p', 'exacto-nota', 'No hay datos que graficar.');
        const ANCHO = 640;
        const FILA = 34;
        const M = { izq: 190, der: 90, arr: 10, aba: 34 };
        const alto = M.arr + M.aba + FILA * validos.length;
        const maximo = Math.max(...validos.map((it) => it.valor));
        const minimo = Math.min(...validos.map((it) => it.valor));
        const ejeV = log ? eje(minimo, maximo, true) : eje(0, maximo, false);
        const sx = (v) => M.izq + (ejeV.f(Math.max(v, log ? PISO_LOG : 0)) - ejeV.a) / (ejeV.b - ejeV.a) * (ANCHO - M.izq - M.der);

        const svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('viewBox', `0 0 ${ANCHO} ${alto}`);
        svg.setAttribute('class', 'exacto-grafica');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', `${etiqueta} por método`);
        const nodo = (tipo, atributos, texto) => {
            const n = document.createElementNS(SVG, tipo);
            Object.entries(atributos).forEach(([k, v]) => n.setAttribute(k, v));
            if (texto !== undefined) n.textContent = texto;
            svg.appendChild(n);
            return n;
        };
        ejeV.marcas.forEach((m) => {
            const x = sx(m.valor);
            nodo('line', { x1: x, x2: x, y1: M.arr, y2: alto - M.aba, class: 'exacto-grafica__rejilla' });
            nodo('text', { x, y: alto - M.aba + 18, 'text-anchor': 'middle', class: 'exacto-grafica__eje' }, m.texto);
        });
        nodo('text', { x: (M.izq + ANCHO - M.der) / 2, y: alto - 2, 'text-anchor': 'middle', class: 'exacto-grafica__eje' }, etiqueta);

        validos.forEach((it, i) => {
            const y = M.arr + FILA * i + FILA / 2;
            nodo('text', { x: M.izq - 10, y: y + 4, 'text-anchor': 'end', class: 'exacto-grafica__etiqueta' }, it.nombre);
            const titulo = `${it.nombre}: ${formato(it.valor)}`;
            if (log) {
                nodo('line', { x1: M.izq, x2: sx(it.valor), y1: y, y2: y, class: 'exacto-grafica__rejilla' });
                nodo('circle', { cx: sx(it.valor), cy: y, r: 6, fill: it.color, stroke: '#12161f', 'stroke-width': 2 })
                    .appendChild(document.createElementNS(SVG, 'title')).textContent = titulo;
            } else {
                const ancho = Math.max(2, sx(it.valor) - M.izq);
                nodo('rect', { x: M.izq, y: y - 9, width: ancho, height: 18, rx: 4, fill: it.color })
                    .appendChild(document.createElementNS(SVG, 'title')).textContent = titulo;
            }
            nodo('text', { x: sx(it.valor) + 10, y: y + 4, class: 'exacto-grafica__eje' }, formato(it.valor));
        });

        const contenedor = crearEl('div', 'exacto-grafica-marco');
        contenedor.appendChild(svg);
        return contenedor;
    }

    global.GraficaLineas = { crear, categorias, PALETA };
})(typeof window !== 'undefined' ? window : globalThis);
