// Gráficas de la comparativa de métodos para raíces.
//
// Módulo autocontenido: dibuja SVG a mano, sin librerías externas y sin
// depender de los otros archivos de js/graficas/. Si algo falla aquí, la
// tabla comparativa y los ganadores siguen funcionando.
//
// Expone GraficaComparativaRaices.mostrar(resultado) y .limpiar().
// Cárgalo ANTES de js/comparativa-raices.js.
//
// Seis vistas:
//   convergencia  |x_n − raíz| por iteración (log). La gráfica principal:
//                 la pendiente ES la velocidad de convergencia.
//   residuo       |f(x_n)| por iteración (log).
//   iteraciones   barras: pasos hasta la tolerancia.
//   evaluaciones  barras: cuántas veces se evaluó f (el costo real).
//   tiempo        barras: mediana del tiempo de ejecución.
//   costo         dispersión: evaluaciones contra error final.

const GraficaComparativaRaices = (function () {
    const NS = 'http://www.w3.org/2000/svg';

    const MARGEN = { arriba: 18, derecha: 20, abajo: 46, izquierda: 76 };
    const ANCHO = 940;
    const ALTO = 430;

    // Un color fijo por método, para que el mismo método se vea igual en todas
    // las vistas y en la tabla.
    // Siete tonos bien separados en el círculo cromático: bisección y falsa
    // posición son los que más se confunden en la gráfica, así que se les dan
    // cian y azul puro en vez de dos cianes parecidos.
    const COLORES = {
        biseccion: '#22d3ee',       // cian
        falsa_posicion: '#3b82f6',  // azul
        secante: '#a78bfa',         // violeta
        newton_raphson: '#f472b6',  // rosa
        punto_fijo: '#facc15',      // amarillo
        steffensen: '#34d399',      // verde
        muller: '#fb923c',          // naranja
    };
    const COLOR_POR_DEFECTO = '#94a3b8';

    const VISTAS = {
        convergencia: {
            tipo: 'lineas', serie: 'error', logY: true,
            ejes: { x: 'iteración', y: '|x_n − raíz| (log₁₀)' },
            nota: 'Entre más empinada la caída, más rápido converge el método. ' +
                  'Una recta en esta escala es convergencia lineal; una curva que se desploma es cuadrática.',
        },
        residuo: {
            tipo: 'lineas', serie: 'residuo', logY: true,
            ejes: { x: 'iteración', y: '|f(x_n)| (log₁₀)' },
            nota: 'Qué tan cerca de cero quedó f. Un método puede cumplir su criterio de paro ' +
                  'y aun así dejar un residuo grande: aquí se nota.',
        },
        iteraciones: {
            tipo: 'barras', campo: 'numIteraciones', logY: false,
            ejes: { x: '', y: 'iteraciones' },
            nota: 'Pasos hasta la tolerancia. Ojo: no es el costo real, porque una iteración ' +
                  'de Müller evalúa f tres veces y una de Bisección sólo una.',
        },
        evaluaciones: {
            tipo: 'barras', campo: 'evaluaciones', logY: false,
            ejes: { x: '', y: 'evaluaciones de f' },
            nota: 'El costo honesto: cuántas veces se evaluó la función. Es lo que de verdad ' +
                  'se paga cuando f es cara de calcular.',
        },
        tiempo: {
            tipo: 'barras', campo: 'tiempoMs', logY: false,
            ejes: { x: '', y: 'milisegundos (mediana)' },
            nota: 'Mediana de varias corridas. En Python el tiempo lo domina el parser al evaluar f, ' +
                  'así que esta gráfica sigue de cerca a la de evaluaciones.',
        },
        costo: {
            tipo: 'dispersion', logY: true,
            ejes: { x: 'evaluaciones de f', y: 'error final (log₁₀)' },
            nota: 'Costo contra precisión. Lo bueno está abajo a la izquierda: pocas evaluaciones ' +
                  'y poco error.',
        },
    };

    const estado = { datos: null, vista: 'convergencia', ocultos: new Set() };

    // ---------------------------------------------------------------- DOM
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

    function color(clave) { return COLORES[clave] || COLOR_POR_DEFECTO; }

    // ------------------------------------------------------------ escalas
    function extremos(valores, desdeCero) {
        let min = Infinity;
        let max = -Infinity;
        valores.forEach(function (valor) {
            if (valor === null || !isFinite(valor)) return;
            if (valor < min) min = valor;
            if (valor > max) max = valor;
        });
        if (!isFinite(min) || !isFinite(max)) return [0, 1];
        if (desdeCero) min = Math.min(0, min);
        if (min === max) {
            const ajuste = Math.abs(min) > 1e-12 ? Math.abs(min) * 0.2 : 1;
            return [min - ajuste, max + ajuste];
        }
        const margen = (max - min) * 0.08;
        return [desdeCero ? min : min - margen, max + margen];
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

    function marcasLog(min, max) {
        const salida = [];
        for (let e = Math.ceil(min); e <= Math.floor(max); e++) salida.push(e);
        return salida.length ? salida : [min, max];
    }

    function formato(valor) {
        if (valor === null || valor === undefined || !isFinite(valor)) return '—';
        const absoluto = Math.abs(valor);
        if (absoluto !== 0 && (absoluto < 1e-3 || absoluto >= 1e5)) return valor.toExponential(2);
        return Number(valor.toPrecision(6)).toString();
    }

    // ------------------------------------------------------------- marco
    function marco(svg, dominioX, dominioY, config, etiquetasX) {
        const ex = escala(dominioX, [MARGEN.izquierda, ANCHO - MARGEN.derecha]);
        const ey = escala(dominioY, [ALTO - MARGEN.abajo, MARGEN.arriba]);

        const rejilla = crear('g', { class: 'g-rejilla' });

        if (etiquetasX) {
            // Barras: una etiqueta por método, centrada bajo su barra.
            etiquetasX.forEach(function (etiqueta, indice) {
                const x = ex(indice + 0.5);
                const texto = crear('text', {
                    x: x, y: ALTO - MARGEN.abajo + 18,
                    'text-anchor': 'middle', class: 'g-eje-texto',
                });
                texto.textContent = etiqueta;
                svg.appendChild(texto);
            });
        } else {
            marcas(dominioX[0], dominioX[1], 8).forEach(function (valor) {
                const x = ex(valor);
                rejilla.appendChild(crear('line', {
                    x1: x, y1: MARGEN.arriba, x2: x, y2: ALTO - MARGEN.abajo,
                }));
                const texto = crear('text', {
                    x: x, y: ALTO - MARGEN.abajo + 18,
                    'text-anchor': 'middle', class: 'g-eje-texto',
                });
                texto.textContent = formato(valor);
                svg.appendChild(texto);
            });
        }

        const marcasY = config.logY
            ? marcasLog(dominioY[0], dominioY[1])
            : marcas(dominioY[0], dominioY[1], 6);

        marcasY.forEach(function (valor) {
            const y = ey(valor);
            rejilla.appendChild(crear('line', {
                x1: MARGEN.izquierda, y1: y, x2: ANCHO - MARGEN.derecha, y2: y,
            }));
            const texto = crear('text', {
                x: MARGEN.izquierda - 10, y: y + 4,
                'text-anchor': 'end', class: 'g-eje-texto',
            });
            texto.textContent = config.logY ? `1e${Math.round(valor)}` : formato(valor);
            svg.appendChild(texto);
        });

        svg.insertBefore(rejilla, svg.firstChild);

        svg.appendChild(crear('line', {
            x1: MARGEN.izquierda, y1: MARGEN.arriba,
            x2: MARGEN.izquierda, y2: ALTO - MARGEN.abajo, class: 'g-eje',
        }));
        svg.appendChild(crear('line', {
            x1: MARGEN.izquierda, y1: ALTO - MARGEN.abajo,
            x2: ANCHO - MARGEN.derecha, y2: ALTO - MARGEN.abajo, class: 'g-eje',
        }));

        if (config.ejes.x) {
            const tx = crear('text', {
                x: (MARGEN.izquierda + ANCHO - MARGEN.derecha) / 2, y: ALTO - 8,
                'text-anchor': 'middle', class: 'g-eje-titulo',
            });
            tx.textContent = config.ejes.x;
            svg.appendChild(tx);
        }

        const centroY = (MARGEN.arriba + ALTO - MARGEN.abajo) / 2;
        const ty = crear('text', {
            x: 16, y: centroY, 'text-anchor': 'middle', class: 'g-eje-titulo',
            transform: `rotate(-90 16 ${centroY})`,
        });
        ty.textContent = config.ejes.y;
        svg.appendChild(ty);

        return { ex: ex, ey: ey };
    }

    function limpiarSvg() {
        const svg = el('graph-svg');
        svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
        svg.setAttribute('preserveAspectRatio', 'none');
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        return svg;
    }

    function vacia(texto) {
        const svg = limpiarSvg();
        const nodo = crear('text', {
            x: ANCHO / 2, y: ALTO / 2, 'text-anchor': 'middle', class: 'g-vacio',
        });
        nodo.textContent = texto;
        svg.appendChild(nodo);
    }

    // ------------------------------------------------------- vista: líneas
    function dibujarLineas(config) {
        const visibles = estado.datos.resultados.filter(function (r) {
            return r.ok && !estado.ocultos.has(r.clave)
                && r.curva && r.curva[config.serie].some(function (v) { return v !== null; });
        });

        if (!visibles.length) { vacia('No hay métodos visibles con datos para esta vista.'); return; }

        const svg = limpiarSvg();

        const xs = [];
        const ys = [];
        visibles.forEach(function (r) {
            r.curva.iteracion.forEach(function (it, i) {
                const valor = r.curva[config.serie][i];
                if (valor === null || !isFinite(valor) || valor <= 0) return;
                xs.push(it);
                ys.push(Math.log10(valor));
            });
        });

        const dominioX = extremos(xs);
        const dominioY = extremos(ys);
        const { ex, ey } = marco(svg, dominioX, dominioY, config, null);

        visibles.forEach(function (r) {
            const puntos = [];
            r.curva.iteracion.forEach(function (it, i) {
                const valor = r.curva[config.serie][i];
                if (valor === null || !isFinite(valor) || valor <= 0) {
                    puntos.push(null);
                    return;
                }
                puntos.push([ex(it), ey(Math.log10(valor))]);
            });

            let tramo = [];
            puntos.forEach(function (punto) {
                if (punto === null) {
                    if (tramo.length > 1) trazar(svg, tramo, r.clave);
                    tramo = [];
                    return;
                }
                tramo.push(punto);
            });
            if (tramo.length > 1) trazar(svg, tramo, r.clave);

            if (r.curva.iteracion.length <= 60) {
                puntos.forEach(function (punto) {
                    if (!punto) return;
                    svg.appendChild(crear('circle', {
                        cx: punto[0], cy: punto[1], r: 3,
                        fill: color(r.clave), class: 'g-nodo',
                    }));
                });
            }
        });

        pintarLeyenda(visibles);
    }

    function trazar(svg, puntos, clave) {
        svg.appendChild(crear('polyline', {
            points: puntos.map(function (p) { return `${p[0].toFixed(2)},${p[1].toFixed(2)}`; }).join(' '),
            fill: 'none', stroke: color(clave), 'stroke-width': 2.4,
            'stroke-linejoin': 'round', 'stroke-linecap': 'round',
        }));
    }

    // ------------------------------------------------------- vista: barras
    function dibujarBarras(config) {
        const visibles = estado.datos.resultados.filter(function (r) {
            return r.ok && !estado.ocultos.has(r.clave)
                && r[config.campo] !== null && isFinite(r[config.campo]);
        });

        if (!visibles.length) { vacia('No hay métodos visibles con datos para esta vista.'); return; }

        const svg = limpiarSvg();
        const dominioX = [0, visibles.length];
        const dominioY = extremos(visibles.map(function (r) { return r[config.campo]; }), true);
        const etiquetas = visibles.map(function (r) { return r.nombre; });
        const { ex, ey } = marco(svg, dominioX, dominioY, config, etiquetas);

        const anchoBarra = (ex(1) - ex(0)) * 0.56;
        const mejor = Math.min.apply(null, visibles.map(function (r) { return r[config.campo]; }));

        visibles.forEach(function (r, indice) {
            const valor = r[config.campo];
            const centro = ex(indice + 0.5);
            const y = ey(valor);
            const base = ey(Math.max(0, dominioY[0]));

            svg.appendChild(crear('rect', {
                x: centro - anchoBarra / 2, y: Math.min(y, base),
                width: anchoBarra, height: Math.max(1, Math.abs(base - y)),
                rx: 5, fill: color(r.clave),
                opacity: valor === mejor ? 1 : 0.68,
                class: 'g-barra',
            }));

            const texto = crear('text', {
                x: centro, y: Math.min(y, base) - 7,
                'text-anchor': 'middle', class: 'g-barra-texto',
            });
            texto.textContent = formato(valor);
            svg.appendChild(texto);
        });

        pintarLeyenda(visibles);
    }

    // --------------------------------------------------- vista: dispersión
    function dibujarDispersion(config) {
        const visibles = estado.datos.resultados.filter(function (r) {
            return r.ok && !estado.ocultos.has(r.clave)
                && r.evaluaciones && r.errorFinal !== null && r.errorFinal > 0;
        });

        if (visibles.length < 1) {
            vacia('Se necesita al menos un método con error final mayor que cero.');
            return;
        }

        const svg = limpiarSvg();
        const dominioX = extremos(visibles.map(function (r) { return r.evaluaciones; }), true);
        const dominioY = extremos(visibles.map(function (r) { return Math.log10(r.errorFinal); }));
        const { ex, ey } = marco(svg, dominioX, dominioY, config, null);

        visibles.forEach(function (r) {
            const x = ex(r.evaluaciones);
            const y = ey(Math.log10(r.errorFinal));
            svg.appendChild(crear('circle', {
                cx: x, cy: y, r: 8, fill: color(r.clave),
                stroke: '#0b1120', 'stroke-width': 1.5,
            }));
            const texto = crear('text', {
                x: x, y: y - 14, 'text-anchor': 'middle', class: 'g-barra-texto',
            });
            texto.textContent = r.nombre;
            svg.appendChild(texto);
        });

        pintarLeyenda(visibles);
    }

    // ------------------------------------------------------------ leyenda
    function pintarLeyenda() {
        const leyenda = el('graph-legend');
        leyenda.innerHTML = '';

        estado.datos.resultados.filter(function (r) { return r.ok; }).forEach(function (r) {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'graph-legend__item';
            if (estado.ocultos.has(r.clave)) item.classList.add('is-oculta');
            item.innerHTML =
                `<span class="graph-legend__color" style="background:${color(r.clave)}"></span>` +
                `<span>${r.nombre}</span>`;
            item.addEventListener('click', function () {
                if (estado.ocultos.has(r.clave)) estado.ocultos.delete(r.clave);
                else estado.ocultos.add(r.clave);
                render();
            });
            leyenda.appendChild(item);
        });
    }

    // ------------------------------------------------------------ control
    function render() {
        if (!estado.datos) return;
        const config = VISTAS[estado.vista];

        if (config.tipo === 'lineas') dibujarLineas(config);
        else if (config.tipo === 'barras') dibujarBarras(config);
        else dibujarDispersion(config);

        const nota = el('graph-nota');
        if (nota) { nota.textContent = config.nota; nota.hidden = false; }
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
    }

    // --------------------------------------------------------------- API
    function mostrar(resultado) {
        if (!resultado || !resultado.resultados || !resultado.resultados.some(function (r) { return r.ok; })) {
            limpiar();
            el('graph-empty').textContent = 'Ningún método produjo datos para graficar.';
            el('graph-empty').hidden = false;
            return;
        }

        estado.datos = resultado;
        estado.ocultos.clear();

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
        if (el('graph-legend')) el('graph-legend').innerHTML = '';
        if (el('graph-nota')) el('graph-nota').hidden = true;
        if (el('graph-empty')) {
            el('graph-empty').textContent = 'La gráfica aparecerá aquí al comparar los métodos.';
            el('graph-empty').hidden = false;
        }
    }

    return { mostrar: mostrar, limpiar: limpiar, color: color };
})();
