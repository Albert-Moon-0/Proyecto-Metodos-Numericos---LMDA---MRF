// Gráficas del método de Aproximación exponencial.
//
// Módulo autocontenido: SVG a mano, sin librerías y sin depender de los otros
// archivos de js/graficas/. Si algo falla aquí, las tablas, las matrices y el
// despeje siguen funcionando.
//
// Expone GraficaAproximacionExponencial.mostrar(resultado), .limpiar() y
// .color(clave). Cárgalo ANTES de js/aproximacion-exponencial.js.
//
// Las pestañas se arman solas según los casos que hayan corrido:
//   Ajuste            los datos y la curva (o las dos curvas) en el espacio real
//   Linealizado       los datos transformados y la recta ajustada. Ésta es la
//                     vista que explica el método: los mismos puntos que se
//                     veían curvos caen sobre una recta.
//   Residuos          y_i − modelo(x_i), en el espacio original

const GraficaAproximacionExponencial = (function () {
    const NS = 'http://www.w3.org/2000/svg';

    const MARGEN = { arriba: 20, derecha: 26, abajo: 46, izquierda: 74 };
    const ANCHO = 920;
    const ALTO = 430;

    const COLORES = { exponencial: '#f472b6', potencial: '#88fb3c' };
    const COLOR_DATOS = '#22d3ee';
    const COLOR_RESIDUO = '#facc15';

    const estado = { datos: null, vista: 'ajuste', verResiduos: true };

    function el(id) { return document.getElementById(id); }
    function color(clave) { return COLORES[clave] || '#94a3b8'; }

    function crear(tag, atributos) {
        const nodo = document.createElementNS(NS, tag);
        for (const clave in atributos) {
            if (atributos[clave] !== null && atributos[clave] !== undefined) {
                nodo.setAttribute(clave, atributos[clave]);
            }
        }
        return nodo;
    }

    function casosOk() {
        return (estado.datos?.casos || []).filter(function (caso) {
            return caso.ok && caso.grafica;
        });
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

    function trazarCurva(svg, xs, ys, ex, ey, trazo) {
        // Los huecos (null) cortan la línea en vez de unirla con una recta falsa.
        let tramo = [];
        const cerrar = function () {
            if (tramo.length > 1) {
                svg.appendChild(crear('polyline', Object.assign({
                    points: tramo.join(' '), fill: 'none',
                    'stroke-linejoin': 'round', 'stroke-linecap': 'round',
                }, trazo)));
            }
            tramo = [];
        };

        xs.forEach(function (x, i) {
            const y = ys[i];
            if (y === null || !isFinite(y)) { cerrar(); return; }
            tramo.push(`${ex(x).toFixed(2)},${ey(y).toFixed(2)}`);
        });
        cerrar();
    }

    // ------------------------------------------------------- vista: ajuste
    function vistaAjuste() {
        const casos = casosOk();
        const svg = limpiarSvg();

        const puntos = estado.datos.puntos;
        const xs = puntos.map(function (p) { return p.x; });
        const ys = puntos.map(function (p) { return p.y; });

        const todasY = ys.slice();
        casos.forEach(function (caso) {
            caso.grafica.original.curva.y.forEach(function (valor) {
                if (valor !== null && isFinite(valor)) todasY.push(valor);
            });
        });

        const dominioY = extremos(todasY);
        const { ex, ey } = marco(svg, extremos(xs), dominioY, { x: 'x', y: 'y' });

        if (estado.verResiduos) {
            casos.forEach(function (caso) {
                caso.grafica.original.residuos.forEach(function (r) {
                    if (!isFinite(r.yModelo)) return;
                    svg.appendChild(crear('line', {
                        x1: ex(r.x), y1: ey(r.yDato), x2: ex(r.x), y2: ey(r.yModelo),
                        stroke: color(caso.clave), 'stroke-width': 1.4,
                        'stroke-dasharray': '3 3', opacity: 0.6,
                    }));
                });
            });
        }

        casos.forEach(function (caso) {
            trazarCurva(svg, caso.grafica.original.curva.x, caso.grafica.original.curva.y,
                        ex, ey, { stroke: color(caso.clave), 'stroke-width': 2.6 });
        });

        puntos.forEach(function (p) {
            svg.appendChild(crear('circle', {
                cx: ex(p.x), cy: ey(p.y), r: 5,
                fill: COLOR_DATOS, stroke: '#0b1120', 'stroke-width': 1.5,
            }));
        });

        pintarLeyenda([{ color: COLOR_DATOS, texto: 'Datos (xᵢ, yᵢ)' }].concat(
            casos.map(function (caso) {
                return { color: color(caso.clave), texto: caso.modelo };
            })));

        nota(casos.length > 1
            ? 'Las dos curvas sobre los mismos datos. La que pase más cerca de los puntos es la ' +
              'que mejor describe el comportamiento; abajo, en la tabla de modelos, está el ' +
              'número exacto (error cuadrático sobre los datos originales).'
            : 'La curva no es una recta, pero se obtuvo resolviendo una: ésa es toda la idea de ' +
              'la linealización. Mira la pestaña "Linealizado" para verlo.');
    }

    // --------------------------------------------------- vista: linealizado
    function vistaLinealizada(clave) {
        const caso = casosOk().find(function (c) { return c.clave === clave; });
        if (!caso) { vacia('Ese caso no se pudo ajustar.'); return; }

        const svg = limpiarSvg();
        const lineal = caso.grafica.lineal;

        const xs = lineal.puntos.map(function (p) { return p.x; }).concat(lineal.recta.x);
        const ys = lineal.puntos.map(function (p) { return p.y; }).concat(lineal.recta.y);

        const { ex, ey } = marco(svg, extremos(xs), extremos(ys),
                                 { x: lineal.tituloX, y: lineal.tituloY });

        // Residuos de la RECTA (en el espacio transformado).
        lineal.puntos.forEach(function (p) {
            const enRecta = caso.coeficientes[0] + caso.coeficientes[1] * p.x;
            svg.appendChild(crear('line', {
                x1: ex(p.x), y1: ey(p.y), x2: ex(p.x), y2: ey(enRecta),
                stroke: COLOR_RESIDUO, 'stroke-width': 1.5,
                'stroke-dasharray': '3 3', opacity: 0.8,
            }));
        });

        trazarCurva(svg, lineal.recta.x, lineal.recta.y, ex, ey,
                    { stroke: color(caso.clave), 'stroke-width': 2.6 });

        lineal.puntos.forEach(function (p) {
            svg.appendChild(crear('circle', {
                cx: ex(p.x), cy: ey(p.y), r: 5,
                fill: COLOR_DATOS, stroke: '#0b1120', 'stroke-width': 1.5,
            }));
        });

        pintarLeyenda([
            { color: COLOR_DATOS, texto: `Datos transformados (${lineal.tituloX}, ${lineal.tituloY})` },
            { color: color(caso.clave), texto: `Recta z = ${formato(caso.coeficientes[0])} + ${formato(caso.coeficientes[1])}·x'` },
            { color: COLOR_RESIDUO, texto: 'Residuos de la recta' },
        ]);

        nota(`Éstos son los mismos datos de arriba, pero con el cambio de variable ${caso.cambio}. ` +
             'Lo que allá era una curva aquí es una recta, y sobre esta recta es donde ' +
             'realmente trabajan los mínimos cuadrados.');
    }

    // ----------------------------------------------------- vista: residuos
    function vistaResiduos() {
        const casos = casosOk().filter(function (caso) {
            return caso.grafica.original.residuos.length;
        });

        if (!casos.length) { vacia('No hay residuos que mostrar.'); return; }

        const svg = limpiarSvg();

        const xs = [];
        const rs = [0];
        casos.forEach(function (caso) {
            caso.grafica.original.residuos.forEach(function (r) {
                xs.push(r.x);
                if (isFinite(r.residuo)) rs.push(r.residuo);
            });
        });

        const { ex, ey } = marco(svg, extremos(xs), extremos(rs),
                                 { x: 'x', y: 'residuo  yᵢ − modelo(xᵢ)' });

        casos.forEach(function (caso) {
            caso.grafica.original.residuos.forEach(function (r) {
                if (!isFinite(r.residuo)) return;
                svg.appendChild(crear('line', {
                    x1: ex(r.x), y1: ey(0), x2: ex(r.x), y2: ey(r.residuo),
                    stroke: color(caso.clave), 'stroke-width': 1.6, opacity: 0.55,
                }));
                svg.appendChild(crear('circle', {
                    cx: ex(r.x), cy: ey(r.residuo), r: 4.5,
                    fill: color(caso.clave), stroke: '#0b1120', 'stroke-width': 1.4,
                }));
            });
        });

        pintarLeyenda(casos.map(function (caso) {
            return { color: color(caso.clave), texto: caso.nombre };
        }));

        nota('Residuos medidos sobre los datos ORIGINALES, no sobre los logaritmos. ' +
             'Si se reparten al azar alrededor del cero, el modelo le queda bien a los datos; ' +
             'si forman un patrón, el comportamiento es otro.');
    }

    // ------------------------------------------------------------ comunes
    function vacia(texto) {
        const svg = limpiarSvg();
        const nodo = crear('text', {
            x: ANCHO / 2, y: ALTO / 2, 'text-anchor': 'middle', class: 'g-vacio',
        });
        nodo.textContent = texto;
        svg.appendChild(nodo);
        pintarLeyenda([]);
        nota('');
    }

    function nota(texto) {
        const nodo = el('graph-nota');
        if (!nodo) return;
        nodo.textContent = texto;
        nodo.hidden = !texto;
    }

    function pintarLeyenda(entradas) {
        el('graph-legend').innerHTML = entradas.map(function (entrada) {
            return `<span class="graph-legend__item graph-legend__item--fijo">
                        <span class="graph-legend__color" style="background:${entrada.color}"></span>
                        <span>${entrada.texto}</span>
                    </span>`;
        }).join('');
    }

    function construirPestanas() {
        const casos = casosOk();
        const contenedor = el('graph-tabs');

        const vistas = [{ clave: 'ajuste', titulo: 'Ajuste' }];
        casos.forEach(function (caso) {
            vistas.push({
                clave: 'lineal:' + caso.clave,
                titulo: casos.length > 1 ? `Linealizado · ${caso.nombre}` : 'Linealizado',
            });
        });
        vistas.push({ clave: 'residuos', titulo: 'Residuos' });

        if (!vistas.some(function (v) { return v.clave === estado.vista; })) {
            estado.vista = 'ajuste';
        }

        contenedor.innerHTML = vistas.map(function (vista) {
            const activo = vista.clave === estado.vista;
            return `<button class="grafica-tabs__btn${activo ? ' is-active' : ''}" type="button"
                            data-vista="${vista.clave}" role="tab"
                            aria-selected="${activo}">${vista.titulo}</button>`;
        }).join('');
        contenedor.hidden = false;
    }

    function render() {
        if (!estado.datos) return;

        if (estado.vista === 'ajuste') vistaAjuste();
        else if (estado.vista === 'residuos') vistaResiduos();
        else vistaLinealizada(estado.vista.split(':')[1]);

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
    }

    // --------------------------------------------------------------- API
    function mostrar(resultado) {
        if (!resultado || !(resultado.casos || []).some(function (c) { return c.ok && c.grafica; })) {
            limpiar();
            el('graph-empty').textContent = 'No se pudo generar la gráfica para estos datos.';
            el('graph-empty').hidden = false;
            return;
        }

        estado.datos = resultado;
        el('graph-empty').hidden = true;
        el('graph-frame').hidden = false;

        construirPestanas();
        conectar();
        render();
    }

    function limpiar() {
        estado.datos = null;
        const svg = el('graph-svg');
        if (svg) while (svg.firstChild) svg.removeChild(svg.firstChild);
        if (el('graph-frame')) el('graph-frame').hidden = true;
        if (el('graph-tabs')) { el('graph-tabs').hidden = true; el('graph-tabs').innerHTML = ''; }
        if (el('graph-controls')) el('graph-controls').hidden = true;
        if (el('graph-legend')) el('graph-legend').innerHTML = '';
        if (el('graph-nota')) el('graph-nota').hidden = true;
        if (el('graph-empty')) {
            el('graph-empty').textContent = 'La gráfica aparecerá aquí al calcular.';
            el('graph-empty').hidden = false;
        }
    }

    return { mostrar: mostrar, limpiar: limpiar, color: color };
})();
