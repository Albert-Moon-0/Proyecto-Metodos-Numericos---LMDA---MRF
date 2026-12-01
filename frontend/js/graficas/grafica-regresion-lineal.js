// Gráficas del método de Regresión lineal.
//
// Módulo autocontenido: dibuja SVG a mano, sin librerías externas y sin
// depender de los otros archivos de js/graficas/. Si algo falla aquí, la tabla
// de sumatorias, las matrices y el polinomio siguen funcionando.
//
// Expone GraficaRegresionLineal.mostrar(resultado) y .limpiar().
// Cárgalo ANTES de js/regresion-lineal.js.
//
// Dos vistas:
//   ajuste    los puntos (xᵢ, yᵢ), la recta P₁(x) y los segmentos hᵢ que van
//             de cada punto a la recta. Esos segmentos son justo lo que el
//             método minimiza (E = Σhᵢ²), así que verlos es media explicación.
//   residuos  hᵢ contra xᵢ. Si quedan repartidos al azar arriba y abajo del
//             cero, la recta es un buen modelo; si forman una curva, los datos
//             piden un polinomio de grado mayor.

const GraficaRegresionLineal = (function () {
    const NS = 'http://www.w3.org/2000/svg';

    const MARGEN = { arriba: 20, derecha: 24, abajo: 46, izquierda: 72 };
    const ANCHO = 920;
    const ALTO = 430;

    const COLOR_PUNTOS = '#22d3ee';
    const COLOR_RECTA = '#f472b6';
    const COLOR_RESIDUO = '#facc15';
    const COLOR_MEDIA = '#8b5cf6';

    const estado = { datos: null, vista: 'ajuste', verResiduos: true, verMedia: false };

    function el(id) { return document.getElementById(id); }

    function crear(tag, atributos) {
        const nodo = document.createElementNS(NS, tag);
        for (const clave in atributos) {
            if (atributos[clave] !== null && atributos[clave] !== undefined) {
                nodo.setAttribute(clave, atributos[clave]);
            }
        }
        return nodo;
    }

    // ------------------------------------------------------------ escalas
    function extremos(valores) {
        let min = Infinity;
        let max = -Infinity;
        valores.forEach(function (valor) {
            if (valor === null || !isFinite(valor)) return;
            if (valor < min) min = valor;
            if (valor > max) max = valor;
        });
        if (!isFinite(min) || !isFinite(max)) return [0, 1];
        if (min === max) {
            const ajuste = Math.abs(min) > 1e-12 ? Math.abs(min) * 0.2 : 1;
            return [min - ajuste, max + ajuste];
        }
        const margen = (max - min) * 0.1;
        return [min - margen, max + margen];
    }

    function escala(dominio, rango) {
        const factor = (dominio[1] - dominio[0]) === 0
            ? 0 : (rango[1] - rango[0]) / (dominio[1] - dominio[0]);
        return function (valor) { return rango[0] + (valor - dominio[0]) * factor; };
    }

    function marcas(min, max, cantidad) {
        const bruto = (max - min) / Math.max(1, cantidad);
        if (!isFinite(bruto) || bruto <= 0) return [min, max];
        const magnitud = Math.pow(10, Math.floor(Math.log10(bruto)));
        const normal = bruto / magnitud;
        const paso = (normal >= 5 ? 10 : normal >= 2 ? 5 : normal >= 1 ? 2 : 1) * magnitud;
        const salida = [];
        for (let v = Math.ceil(min / paso) * paso; v <= max + paso * 1e-9; v += paso) {
            salida.push(Math.abs(v) < paso * 1e-9 ? 0 : v);
        }
        return salida.length >= 2 ? salida : [min, max];
    }

    function formato(valor) {
        if (valor === null || valor === undefined || !isFinite(valor)) return '—';
        const absoluto = Math.abs(valor);
        if (absoluto !== 0 && (absoluto < 1e-3 || absoluto >= 1e5)) return valor.toExponential(2);
        return Number(valor.toPrecision(6)).toString();
    }

    function limpiarSvg() {
        const svg = el('graph-svg');
        svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
        svg.setAttribute('preserveAspectRatio', 'none');
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        return svg;
    }

    function marco(svg, dominioX, dominioY, titulos) {
        const ex = escala(dominioX, [MARGEN.izquierda, ANCHO - MARGEN.derecha]);
        const ey = escala(dominioY, [ALTO - MARGEN.abajo, MARGEN.arriba]);

        const rejilla = crear('g', { class: 'g-rejilla' });

        marcas(dominioX[0], dominioX[1], 8).forEach(function (valor) {
            const x = ex(valor);
            rejilla.appendChild(crear('line', {
                x1: x, y1: MARGEN.arriba, x2: x, y2: ALTO - MARGEN.abajo,
            }));
            const texto = crear('text', {
                x: x, y: ALTO - MARGEN.abajo + 18, 'text-anchor': 'middle', class: 'g-eje-texto',
            });
            texto.textContent = formato(valor);
            svg.appendChild(texto);
        });

        marcas(dominioY[0], dominioY[1], 6).forEach(function (valor) {
            const y = ey(valor);
            rejilla.appendChild(crear('line', {
                x1: MARGEN.izquierda, y1: y, x2: ANCHO - MARGEN.derecha, y2: y,
            }));
            const texto = crear('text', {
                x: MARGEN.izquierda - 10, y: y + 4, 'text-anchor': 'end', class: 'g-eje-texto',
            });
            texto.textContent = formato(valor);
            svg.appendChild(texto);
        });

        svg.insertBefore(rejilla, svg.firstChild);

        if (dominioY[0] < 0 && dominioY[1] > 0) {
            svg.appendChild(crear('line', {
                x1: MARGEN.izquierda, y1: ey(0), x2: ANCHO - MARGEN.derecha, y2: ey(0),
                class: 'g-cero',
            }));
        }

        svg.appendChild(crear('line', {
            x1: MARGEN.izquierda, y1: MARGEN.arriba,
            x2: MARGEN.izquierda, y2: ALTO - MARGEN.abajo, class: 'g-eje',
        }));
        svg.appendChild(crear('line', {
            x1: MARGEN.izquierda, y1: ALTO - MARGEN.abajo,
            x2: ANCHO - MARGEN.derecha, y2: ALTO - MARGEN.abajo, class: 'g-eje',
        }));

        const tx = crear('text', {
            x: (MARGEN.izquierda + ANCHO - MARGEN.derecha) / 2, y: ALTO - 8,
            'text-anchor': 'middle', class: 'g-eje-titulo',
        });
        tx.textContent = titulos.x;
        svg.appendChild(tx);

        const centroY = (MARGEN.arriba + ALTO - MARGEN.abajo) / 2;
        const ty = crear('text', {
            x: 16, y: centroY, 'text-anchor': 'middle', class: 'g-eje-titulo',
            transform: `rotate(-90 16 ${centroY})`,
        });
        ty.textContent = titulos.y;
        svg.appendChild(ty);

        return { ex: ex, ey: ey };
    }

    // ------------------------------------------------------- vista: ajuste
    function vistaAjuste() {
        const g = estado.datos.grafica;
        const svg = limpiarSvg();

        const xs = g.puntos.map(function (p) { return p.x; }).concat(g.recta.x);
        const ys = g.puntos.map(function (p) { return p.y; }).concat(g.recta.y);
        if (estado.verMedia) ys.push(g.promedioY);

        const { ex, ey } = marco(svg, extremos(xs), extremos(ys), { x: 'x', y: 'y' });

        // Promedio de y: la referencia contra la que se compara r².
        if (estado.verMedia) {
            svg.appendChild(crear('line', {
                x1: MARGEN.izquierda, y1: ey(g.promedioY),
                x2: ANCHO - MARGEN.derecha, y2: ey(g.promedioY),
                stroke: COLOR_MEDIA, 'stroke-width': 1.6, 'stroke-dasharray': '6 5',
                opacity: 0.85,
            }));
            const etiqueta = crear('text', {
                x: ANCHO - MARGEN.derecha - 6, y: ey(g.promedioY) - 7,
                'text-anchor': 'end', class: 'g-marca-texto',
            });
            etiqueta.textContent = `ȳ = ${formato(g.promedioY)}`;
            svg.appendChild(etiqueta);
        }

        // Segmentos hᵢ: del punto a la recta. Es lo que el método minimiza.
        if (estado.verResiduos) {
            g.residuos.forEach(function (r) {
                svg.appendChild(crear('line', {
                    x1: ex(r.x), y1: ey(r.yDato), x2: ex(r.x), y2: ey(r.yRecta),
                    stroke: COLOR_RESIDUO, 'stroke-width': 1.6, 'stroke-dasharray': '3 3',
                    opacity: 0.85,
                }));
            });
        }

        // La recta de regresión.
        const puntosRecta = g.recta.x.map(function (x, i) {
            return `${ex(x).toFixed(2)},${ey(g.recta.y[i]).toFixed(2)}`;
        }).join(' ');
        svg.appendChild(crear('polyline', {
            points: puntosRecta, fill: 'none', stroke: COLOR_RECTA,
            'stroke-width': 2.6, 'stroke-linecap': 'round',
        }));

        // Los datos, hasta arriba para que no los tape nada.
        g.puntos.forEach(function (p) {
            svg.appendChild(crear('circle', {
                cx: ex(p.x), cy: ey(p.y), r: 5,
                fill: COLOR_PUNTOS, stroke: '#0b1120', 'stroke-width': 1.5,
            }));
        });

        pintarLeyenda([
            { color: COLOR_PUNTOS, texto: 'Datos (xᵢ, yᵢ)' },
            { color: COLOR_RECTA, texto: estado.datos.polinomio },
            estado.verResiduos ? { color: COLOR_RESIDUO, texto: 'Residuos hᵢ' } : null,
            estado.verMedia ? { color: COLOR_MEDIA, texto: 'Promedio ȳ' } : null,
        ].filter(Boolean));

        nota('Los segmentos punteados son los hᵢ = yᵢ − P₁(xᵢ). La recta que ves es la que hace ' +
             'mínima la suma de sus cuadrados: ninguna otra da un E más chico.');
    }

    // ----------------------------------------------------- vista: residuos
    function vistaResiduos() {
        const g = estado.datos.grafica;
        const svg = limpiarSvg();

        const xs = g.residuos.map(function (r) { return r.x; });
        const rs = g.residuos.map(function (r) { return r.residuo; });

        // Se fuerza el cero dentro del rango: sin él la gráfica no se lee.
        const dominioY = extremos(rs.concat([0]));
        const { ex, ey } = marco(svg, extremos(xs), dominioY, { x: 'x', y: 'residuo hᵢ' });

        g.residuos.forEach(function (r) {
            svg.appendChild(crear('line', {
                x1: ex(r.x), y1: ey(0), x2: ex(r.x), y2: ey(r.residuo),
                stroke: COLOR_RESIDUO, 'stroke-width': 1.8, opacity: 0.7,
            }));
            svg.appendChild(crear('circle', {
                cx: ex(r.x), cy: ey(r.residuo), r: 5,
                fill: r.residuo >= 0 ? COLOR_PUNTOS : COLOR_RECTA,
                stroke: '#0b1120', 'stroke-width': 1.5,
            }));
        });

        pintarLeyenda([
            { color: COLOR_PUNTOS, texto: 'Residuo positivo (el dato queda arriba)' },
            { color: COLOR_RECTA, texto: 'Residuo negativo (el dato queda abajo)' },
        ]);

        nota('Si los residuos se reparten al azar arriba y abajo del cero, la recta es un buen ' +
             'modelo. Si dibujan una curva o un embudo, los datos están pidiendo otra cosa: ' +
             'un polinomio de mayor grado o un ajuste no lineal.');
    }

    // ------------------------------------------------------------ comunes
    function nota(texto) {
        const nodo = el('graph-nota');
        if (!nodo) return;
        nodo.textContent = texto;
        nodo.hidden = !texto;
    }

    function pintarLeyenda(entradas) {
        const leyenda = el('graph-legend');
        leyenda.innerHTML = entradas.map(function (entrada) {
            return `<span class="graph-legend__item graph-legend__item--fijo">
                        <span class="graph-legend__color" style="background:${entrada.color}"></span>
                        <span>${entrada.texto}</span>
                    </span>`;
        }).join('');
    }

    function render() {
        if (!estado.datos || !estado.datos.grafica) return;
        if (estado.vista === 'ajuste') vistaAjuste();
        else vistaResiduos();

        const controles = el('graph-controls');
        if (controles) controles.hidden = estado.vista !== 'ajuste';
    }

    function conectar() {
        if (conectar.listo) return;
        conectar.listo = true;

        el('graph-tabs').addEventListener('click', function (evento) {
            const boton = evento.target.closest('.grafica-tabs__btn');
            if (!boton) return;
            estado.vista = boton.dataset.vista;
            el('graph-tabs').querySelectorAll('.grafica-tabs__btn').forEach(function (otro) {
                const activo = otro === boton;
                otro.classList.toggle('is-active', activo);
                otro.setAttribute('aria-selected', activo ? 'true' : 'false');
            });
            render();
        });

        el('ver-residuos')?.addEventListener('change', function (evento) {
            estado.verResiduos = evento.target.checked;
            render();
        });

        el('ver-media')?.addEventListener('change', function (evento) {
            estado.verMedia = evento.target.checked;
            render();
        });
    }

    // --------------------------------------------------------------- API
    function mostrar(resultado) {
        if (!resultado || !resultado.grafica) {
            limpiar();
            el('graph-empty').textContent = 'No se pudo generar la gráfica para estos datos.';
            el('graph-empty').hidden = false;
            return;
        }

        estado.datos = resultado;
        el('graph-empty').hidden = true;
        el('graph-frame').hidden = false;
        el('graph-tabs').hidden = false;

        conectar();
        render();
    }

    function limpiar() {
        estado.datos = null;
        const svg = el('graph-svg');
        if (svg) while (svg.firstChild) svg.removeChild(svg.firstChild);
        if (el('graph-frame')) el('graph-frame').hidden = true;
        if (el('graph-tabs')) el('graph-tabs').hidden = true;
        if (el('graph-controls')) el('graph-controls').hidden = true;
        if (el('graph-legend')) el('graph-legend').innerHTML = '';
        if (el('graph-nota')) el('graph-nota').hidden = true;
        if (el('graph-empty')) {
            el('graph-empty').textContent = 'La gráfica aparecerá aquí al calcular la regresión.';
            el('graph-empty').hidden = false;
        }
    }

    return { mostrar: mostrar, limpiar: limpiar };
})();
