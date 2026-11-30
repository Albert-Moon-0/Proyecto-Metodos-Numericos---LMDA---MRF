// Gráfica de Punto Fijo: g(x), |g'(x)|, y = x, el intervalo [a, b] y la
// "telaraña" de las iteraciones pₙ → g(pₙ) = pₙ₊₁.
// Datos: d.grafica = { dominio, puntos (g), derivada (|g'|), pasos: [{p, gp}], a, b }

const GraficaPuntoFijo = GraficaIterativa.crear({
    total: (d) => d.grafica.pasos.length,
    etiqueta: (k, d) => `Iteración ${k + 1} de ${d.grafica.pasos.length}`,

    escena(k, d) {
        const { COLOR, recta, historial } = GraficaComun;
        const g = d.grafica;
        const s = g.pasos[k];
        const { a, b } = g;

        // Telaraña: pasos anteriores en gris, el actual en color de acento
        const telarana = [];
        g.pasos.slice(0, k + 1).forEach((paso, i) => {
            const color = i === k ? COLOR.acento : COLOR.gris;
            telarana.push(
                { x1: paso.p, y1: paso.p, x2: paso.p, y2: paso.gp, color, ancho: 1.5 },
                { x1: paso.p, y1: paso.gp, x2: paso.gp, y2: paso.gp, color, ancho: 1.5 },
            );
        });

        return {
            dominio: g.dominio,
            curvas: [
                { puntos: g.puntos, color: COLOR.acento },
                { puntos: g.derivada, color: '#b892f0', ancho: 2 },
            ],
            rectas: [{ ...recta(0, 0, 1, 1), color: '#8b96a8' }],
            horizontales: [{ y: 1, color: '#f2a4a0', discontinua: true }],
            poligonos: [{
                puntos: [{ x: a, y: a }, { x: a, y: b }, { x: b, y: b }, { x: b, y: a }],
                color: '#e6e9ef', opacidad: 0.04, borde: '#e6e9ef', anchoBorde: 1,
            }],
            segmentos: telarana,
            puntos: [
                ...historial(g.pasos.slice(0, k).map((paso) => paso.gp)),
                { x: s.p, y: s.p, color: COLOR.blanco, radio: 5, etiqueta: 'pₙ', dx: 8, dy: 18 },
                { x: s.p, y: s.gp, color: COLOR.acento, hueco: true, radio: 5, etiqueta: 'g(pₙ)', dx: 8, dy: -8 },
                { x: s.gp, y: s.gp, color: COLOR.acento, forma: 'rombo', radio: 4, etiqueta: 'pₙ₊₁', dx: 0, dy: 26, ancla: 'middle' },
            ],
        };
    },

    leyenda(k, d) {
        const { COLOR, num, chip, linea } = GraficaComun;
        const s = d.grafica.pasos[k];
        const ultimo = k === d.grafica.pasos.length - 1;

        return [
            linea(
                chip(COLOR.blanco, `pₙ = ${num(s.p)}`), ' ', chip(COLOR.acento, `g(pₙ) = ${num(s.gp)}`),
                '  Se sube hasta g(x) y se refleja sobre y = x para obtener pₙ₊₁.',
            ),
            linea(
                chip('#8b96a8', 'y = x'), ' ', chip('#b892f0', "|g'(x)|"), ' ', chip('#f2a4a0', "|g'(x)| = 1"), '  ',
                ultimo ? 'Última iteración: pₙ₊₁ es el punto fijo aproximado.' : 'Con pₙ₊₁ se repite el proceso.',
            ),
        ];
    },
});