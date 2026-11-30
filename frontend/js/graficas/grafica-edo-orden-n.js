// Gráficas del método "EDO de orden n con valor inicial".
//
// Es un módulo autocontenido: dibuja SVG a mano, sin librerías externas y sin
// depender de los otros archivos de js/graficas/. Así, si algo falla aquí, el
// resultado numérico y la tabla siguen funcionando.
//
// Expone GraficaEdoOrdenN.mostrar(resultado) y GraficaEdoOrdenN.limpiar().
// Cárgalo ANTES de js/edo-orden-n.js.
//
// Cuatro vistas:
//   solucion     y(t) y sus derivadas, más la curva exacta si el usuario la dio
//   error        |y(t_i) - w₁,ᵢ| paso a paso, con escala lineal o logarítmica
//   convergencia error final contra h al ir partiendo el paso (n, 2n, 4n, 8n)
//   fase         y' contra y (sólo de orden 2 en adelante)

const GraficaEdoOrdenN = (function () {
    const NS = 'http://www.w3.org/2000/svg';

    const MARGEN = { arriba: 18, derecha: 20, abajo: 44, izquierda: 68 };
    const ANCHO = 900;
    const ALTO = 420;

    // Paleta: los mismos acentos neón del proyecto.
    const COLORES = ['#22d3ee', '#8b5cf6', '#f472b6', '#facc15', '#34d399'];
    const COLOR_EXACTA = '#e2e8f0';
    const COLOR_ERROR = '#f472b6';
    const COLOR_TEORICO = '#64748b';

    const estado = {
        datos: null,
        vista: 'solucion',
        paso: 0,
        logError: false,
        ocultas: new Set(),
        animando: false,
        temporizador: null,
    };

    // ---------------------------------------------------------------- DOM
    function el(id) {
        return document.getElementById(id);
    }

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
            const ajuste = Math.abs(min) > 1e-12 ? Math.abs(min) * 0.1 : 1;
            return [min - ajuste, max + ajuste];
        }
        const margen = (max - min) * 0.08;
        return [min - margen, max + margen];
    }

    function escala(dominio, rango) {
        const [d0, d1] = dominio;
        const [r0, r1] = rango;
        const factor = (d1 - d0) === 0 ? 0 : (r1 - r0) / (d1 - d0);
        return function (valor) {
            return r0 + (valor - d0) * factor;
        };
    }

    // Marcas "bonitas": 1, 2, 5 por década.
    function marcas(min, max, cantidad) {
        const bruto = (max - min) / Math.max(1, cantidad);
        if (!isFinite(bruto) || bruto <= 0) return [min, max];
        const magnitud = Math.pow(10, Math.floor(Math.log10(bruto)));
        const normalizado = bruto / magnitud;
        const paso = (normalizado >= 5 ? 10 : normalizado >= 2 ? 5 : normalizado >= 1 ? 2 : 1) * magnitud;
        const salida = [];
        for (let v = Math.ceil(min / paso) * paso; v <= max + paso * 1e-9; v += paso) {
            salida.push(Math.abs(v) < paso * 1e-9 ? 0 : v);
        }
        return salida.length >= 2 ? salida : [min, max];
    }

    function marcasLog(min, max) {
        // Sólo exponentes que caen DENTRO del dominio, para que ninguna
        // etiqueta quede fuera del área del eje.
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

    // ------------------------------------------------------------- dibujo
    //
    // config = {
    //   ejes:   { x: 'texto', y: 'texto' },
    //   logY:   bool,
    //   series: [{ clave, nombre, color, puntos: [[x, y], ...], estilo }]
    //   guias:  [{ nombre, color, puntos }]   líneas de referencia (no interactivas)
    // }
    function dibujar(config) {
        const svg = el('graph-svg');
        svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
        svg.setAttribute('preserveAspectRatio', 'none');
        while (svg.firstChild) svg.removeChild(svg.firstChild);

        const visibles = config.series.filter(function (serie) {
            return !estado.ocultas.has(serie.clave) && serie.puntos.length > 0;
        });
        const todas = visibles.concat(config.guias || []);

        if (todas.length === 0) {
            svg.appendChild(crear('text', {
                x: ANCHO / 2, y: ALTO / 2, 'text-anchor': 'middle', class: 'g-vacio',
            })).textContent = 'No hay series visibles.';
            return;
        }

        const xs = [];
        const ys = [];
        todas.forEach(function (serie) {
            serie.puntos.forEach(function (punto) {
                if (punto[1] === null || !isFinite(punto[1])) return;
                xs.push(punto[0]);
                ys.push(config.logY ? Math.log10(punto[1]) : punto[1]);
            });
        });

        const dominioX = extremos(xs);
        const dominioY = extremos(ys);
        const ex = escala(dominioX, [MARGEN.izquierda, ANCHO - MARGEN.derecha]);
        const ey = escala(dominioY, [ALTO - MARGEN.abajo, MARGEN.arriba]);

        // --- rejilla y ejes ---
        const rejilla = crear('g', { class: 'g-rejilla' });
        const marcasX = marcas(dominioX[0], dominioX[1], 8);
        const marcasY = config.logY
            ? marcasLog(dominioY[0], dominioY[1])
            : marcas(dominioY[0], dominioY[1], 6);

        marcasX.forEach(function (valor) {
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

        marcasY.forEach(function (valor) {
            const y = ey(valor);
            rejilla.appendChild(crear('line', {
                x1: MARGEN.izquierda, y1: y, x2: ANCHO - MARGEN.derecha, y2: y,
            }));
            const texto = crear('text', {
                x: MARGEN.izquierda - 10, y: y + 4, 'text-anchor': 'end', class: 'g-eje-texto',
            });
            texto.textContent = config.logY ? `1e${Math.round(valor)}` : formato(valor);
            svg.appendChild(texto);
        });
        svg.insertBefore(rejilla, svg.firstChild);

        // Eje y = 0 resaltado (sólo en escala lineal).
        if (!config.logY && dominioY[0] < 0 && dominioY[1] > 0) {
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

        const tituloX = crear('text', {
            x: (MARGEN.izquierda + ANCHO - MARGEN.derecha) / 2, y: ALTO - 8,
            'text-anchor': 'middle', class: 'g-eje-titulo',
        });
        tituloX.textContent = config.ejes.x;
        svg.appendChild(tituloX);

        const tituloY = crear('text', {
            x: 14, y: (MARGEN.arriba + ALTO - MARGEN.abajo) / 2,
            'text-anchor': 'middle', class: 'g-eje-titulo',
            transform: `rotate(-90 14 ${(MARGEN.arriba + ALTO - MARGEN.abajo) / 2})`,
        });
        tituloY.textContent = config.ejes.y;
        svg.appendChild(tituloY);

        // --- series ---
        function trazar(serie, esGuia) {
            const segmentos = [];
            let actual = [];
            serie.puntos.forEach(function (punto) {
                const valor = config.logY ? (punto[1] > 0 ? Math.log10(punto[1]) : null) : punto[1];
                if (valor === null || !isFinite(valor)) {
                    if (actual.length) segmentos.push(actual);
                    actual = [];
                    return;
                }
                actual.push(`${ex(punto[0]).toFixed(2)},${ey(valor).toFixed(2)}`);
            });
            if (actual.length) segmentos.push(actual);

            segmentos.forEach(function (segmento) {
                if (segmento.length < 2) return;
                svg.appendChild(crear('polyline', {
                    points: segmento.join(' '),
                    fill: 'none',
                    stroke: serie.color,
                    'stroke-width': esGuia ? 1.5 : (serie.estilo === 'exacta' ? 3 : 2.2),
                    'stroke-dasharray': serie.estilo === 'exacta' ? '7 5' : (esGuia ? '3 4' : null),
                    'stroke-linejoin': 'round',
                    'stroke-linecap': 'round',
                    opacity: esGuia ? 0.7 : 1,
                    class: 'g-linea',
                }));
            });

            // Nodos: sólo si no son demasiados, para que se vea el paso discreto.
            if (!esGuia && serie.estilo !== 'exacta' && serie.puntos.length <= 60) {
                serie.puntos.forEach(function (punto) {
                    const valor = config.logY ? (punto[1] > 0 ? Math.log10(punto[1]) : null) : punto[1];
                    if (valor === null || !isFinite(valor)) return;
                    svg.appendChild(crear('circle', {
                        cx: ex(punto[0]), cy: ey(valor), r: 3.2,
                        fill: serie.color, class: 'g-nodo',
                    }));
                });
            }
        }

        (config.guias || []).forEach(function (guia) { trazar(guia, true); });
        visibles.forEach(function (serie) { trazar(serie, false); });

        // --- cursor con valores ---
        const cursor = crear('g', { class: 'g-cursor', visibility: 'hidden' });
        const linea = crear('line', {
            y1: MARGEN.arriba, y2: ALTO - MARGEN.abajo, class: 'g-cursor-linea',
        });
        cursor.appendChild(linea);
        const caja = crear('rect', { class: 'g-cursor-caja', rx: 6, width: 10, height: 10 });
        cursor.appendChild(caja);
        const textos = [];
        for (let i = 0; i <= visibles.length; i++) {
            const texto = crear('text', { class: 'g-cursor-texto' });
            cursor.appendChild(texto);
            textos.push(texto);
        }
        svg.appendChild(cursor);

        const capa = crear('rect', {
            x: MARGEN.izquierda, y: MARGEN.arriba,
            width: ANCHO - MARGEN.izquierda - MARGEN.derecha,
            height: ALTO - MARGEN.arriba - MARGEN.abajo,
            fill: 'transparent',
        });
        svg.appendChild(capa);

        capa.addEventListener('mouseleave', function () {
            cursor.setAttribute('visibility', 'hidden');
        });

        capa.addEventListener('mousemove', function (evento) {
            const caja2 = svg.getBoundingClientRect();
            const proporcion = (evento.clientX - caja2.left) / caja2.width;
            const xPantalla = proporcion * ANCHO;
            const xDato = dominioX[0] + (xPantalla - MARGEN.izquierda) /
                (ANCHO - MARGEN.izquierda - MARGEN.derecha) * (dominioX[1] - dominioX[0]);

            const referencia = visibles[0];
            let mejor = 0;
            let distancia = Infinity;
            referencia.puntos.forEach(function (punto, indice) {
                const d = Math.abs(punto[0] - xDato);
                if (d < distancia) { distancia = d; mejor = indice; }
            });

            const xElegida = referencia.puntos[mejor][0];
            const px = ex(xElegida);
            linea.setAttribute('x1', px);
            linea.setAttribute('x2', px);

            const lineas = [`${config.ejes.x.split(' ')[0]} = ${formato(xElegida)}`];
            visibles.forEach(function (serie) {
                const punto = serie.puntos[mejor];
                lineas.push(`${serie.nombre}: ${punto ? formato(punto[1]) : '—'}`);
            });

            const ancho = 10 + Math.max.apply(null, lineas.map(function (t) { return t.length * 6.6; }));
            const alto = 14 + lineas.length * 16;
            const haciaIzquierda = px + ancho + 16 > ANCHO - MARGEN.derecha;
            const cajaX = haciaIzquierda ? px - ancho - 12 : px + 12;

            caja.setAttribute('x', cajaX);
            caja.setAttribute('y', MARGEN.arriba + 6);
            caja.setAttribute('width', ancho);
            caja.setAttribute('height', alto);

            lineas.forEach(function (contenido, indice) {
                const texto = textos[indice];
                texto.setAttribute('x', cajaX + 10);
                texto.setAttribute('y', MARGEN.arriba + 26 + indice * 16);
                texto.textContent = contenido;
            });
            for (let i = lineas.length; i < textos.length; i++) textos[i].textContent = '';

            cursor.setAttribute('visibility', 'visible');
        });
    }

    // -------------------------------------------------------------- vistas
    function recortar(lista, hasta) {
        return lista.slice(0, hasta + 1);
    }

    function vistaSolucion() {
        const g = estado.datos.grafica;
        const hasta = estado.paso;
        const series = g.series.map(function (serie, indice) {
            return {
                clave: serie.clave,
                nombre: serie.nombre,
                color: COLORES[indice % COLORES.length],
                puntos: recortar(g.t, hasta).map(function (t, i) { return [t, serie.valores[i]]; }),
            };
        });

        if (g.exacta) {
            series.unshift({
                clave: 'exacta',
                nombre: 'y(t) exacta',
                color: COLOR_EXACTA,
                estilo: 'exacta',
                puntos: g.exacta.t.map(function (t, i) { return [t, g.exacta.y[i]]; }),
            });
        }

        dibujar({ ejes: { x: 't', y: 'y(t) y sus derivadas' }, series: series, guias: [] });
        pintarLeyenda(series);
        nota(g.exacta
            ? 'Línea punteada clara: solución exacta. Los puntos son los nodos t_i donde el método realmente calcula.'
            : 'Los puntos son los nodos t_i donde el método realmente calcula; entre ellos sólo se interpola.');
    }

    function vistaError() {
        const g = estado.datos.grafica;
        if (!g.error) {
            vacia('No hay datos de error para esta corrida.');
            return;
        }
        const hasta = estado.paso;
        const serie = {
            clave: 'error',
            nombre: 'Error absoluto',
            color: COLOR_ERROR,
            puntos: recortar(g.error.t, hasta).map(function (t, i) { return [t, g.error.valores[i]]; }),
        };
        dibujar({
            ejes: { x: 't', y: estado.logError ? '|error| (log₁₀)' : '|error|' },
            series: [serie],
            logY: estado.logError,
            guias: [],
        });
        pintarLeyenda([serie]);
        nota(estado.datos.tipoReferencia === 'exacta'
            ? 'Error contra la solución exacta que escribiste: |y(t_i) − w₁,ᵢ|. Con RK-4 suele crecer suave; con Euler crece rápido.'
            : `Error contra una solución de referencia (RK-4 con ${estado.datos.nReferencia} pasos): |y_ref(t_i) − w₁,ᵢ|.`);
    }

    function vistaConvergencia() {
        const g = estado.datos.grafica;
        if (!g.convergencia || g.convergencia.h.length < 2) {
            vacia('Se necesitan al menos dos niveles de refinamiento para esta vista.');
            return;
        }
        const c = g.convergencia;
        const serie = {
            clave: 'convergencia',
            nombre: 'Error final',
            color: COLORES[0],
            puntos: c.h.map(function (h, i) { return [Math.log10(h), c.error[i]]; }),
        };

        // Pendiente teórica: error ∝ h^p, anclada en el primer punto.
        const guias = [];
        const primerError = c.error.find(function (valor) { return valor > 0; });
        if (primerError) {
            const h0 = c.h[c.error.indexOf(primerError)];
            guias.push({
                clave: 'teorico',
                nombre: `pendiente h^${c.ordenTeorico}`,
                color: COLOR_TEORICO,
                puntos: c.h.map(function (h) {
                    return [Math.log10(h), primerError * Math.pow(h / h0, c.ordenTeorico)];
                }),
            });
        }

        dibujar({
            ejes: { x: 'h (log₁₀)', y: '|error| en t = b (log₁₀)' },
            series: [serie],
            guias: guias,
            logY: true,
        });
        pintarLeyenda([serie].concat(guias));
        nota(`Al partir h a la mitad el error debe dividirse ≈ 2^${c.ordenTeorico}. ` +
             `Si los puntos quedan paralelos a la línea gris, el método se está comportando con su orden teórico (${c.ordenTeorico}).`);
    }

    function vistaFase() {
        const g = estado.datos.grafica;
        if (!g.fase) {
            vacia('El plano fase necesita una ecuación de orden 2 o mayor.');
            return;
        }
        const hasta = estado.paso;
        const serie = {
            clave: 'fase',
            nombre: "y' contra y",
            color: COLORES[2],
            puntos: recortar(g.fase.x, hasta).map(function (x, i) { return [x, g.fase.y[i]]; }),
        };
        dibujar({ ejes: { x: 'y(t)', y: "y'(t)" }, series: [serie], guias: [] });
        pintarLeyenda([serie]);
        nota('Trayectoria en el plano fase: cada punto es (y, y′) en un nodo t_i. Las espirales indican amortiguamiento; los lazos cerrados, oscilación sostenida.');
    }

    function vacia(texto) {
        const svg = el('graph-svg');
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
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

    function pintarLeyenda(series) {
        const leyenda = el('graph-legend');
        leyenda.innerHTML = '';
        series.forEach(function (serie) {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'graph-legend__item';
            if (estado.ocultas.has(serie.clave)) item.classList.add('is-oculta');
            item.innerHTML =
                `<span class="graph-legend__color" style="background:${serie.color}"></span>` +
                `<span>${serie.nombre}</span>`;
            item.addEventListener('click', function () {
                if (estado.ocultas.has(serie.clave)) estado.ocultas.delete(serie.clave);
                else estado.ocultas.add(serie.clave);
                render();
            });
            leyenda.appendChild(item);
        });
    }

    // ------------------------------------------------------------ control
    function render() {
        if (!estado.datos || !estado.datos.grafica) return;
        if (estado.vista === 'solucion') vistaSolucion();
        else if (estado.vista === 'error') vistaError();
        else if (estado.vista === 'convergencia') vistaConvergencia();
        else vistaFase();

        const animable = estado.vista !== 'convergencia';
        el('graph-controls').hidden = !animable;

        const total = estado.datos.grafica.t.length - 1;
        const texto = el('graph-iter-texto');
        if (texto) {
            const t = estado.datos.grafica.t[estado.paso];
            texto.textContent = `paso ${estado.paso} / ${total}  ·  t = ${formato(t)}`;
        }
    }

    function detener() {
        estado.animando = false;
        clearInterval(estado.temporizador);
        estado.temporizador = null;
        const boton = el('graph-play');
        if (boton) boton.textContent = '▶ Animar';
    }

    function alternarAnimacion() {
        if (estado.animando) { detener(); return; }
        const total = estado.datos.grafica.t.length - 1;
        if (estado.paso >= total) estado.paso = 0;

        estado.animando = true;
        el('graph-play').textContent = '❚❚ Pausar';
        const velocidad = Math.max(25, Math.min(220, Math.round(2600 / Math.max(1, total))));

        estado.temporizador = setInterval(function () {
            if (estado.paso >= total) { detener(); return; }
            estado.paso += 1;
            el('graph-iter').value = estado.paso;
            render();
        }, velocidad);
    }

    function conectarControles() {
        if (conectarControles.listo) return;
        conectarControles.listo = true;

        el('graph-tabs').addEventListener('click', function (evento) {
            const boton = evento.target.closest('.grafica-tabs__btn');
            if (!boton) return;
            detener();
            estado.vista = boton.dataset.vista;
            estado.ocultas.clear();
            el('graph-tabs').querySelectorAll('.grafica-tabs__btn').forEach(function (otro) {
                const activo = otro === boton;
                otro.classList.toggle('is-active', activo);
                otro.setAttribute('aria-selected', activo ? 'true' : 'false');
            });
            render();
        });

        el('graph-play').addEventListener('click', alternarAnimacion);

        el('graph-iter').addEventListener('input', function (evento) {
            detener();
            estado.paso = Number(evento.target.value);
            render();
        });

        el('graph-log').addEventListener('change', function (evento) {
            estado.logError = evento.target.checked;
            render();
        });
    }

    // --------------------------------------------------------------- API
    function mostrar(resultado) {
        detener();

        if (!resultado || !resultado.grafica) {
            limpiar();
            el('graph-empty').textContent = 'No se pudo generar la gráfica para esta corrida.';
            el('graph-empty').hidden = false;
            return;
        }

        estado.datos = resultado;
        estado.ocultas.clear();
        estado.logError = el('graph-log') ? el('graph-log').checked : false;

        const total = resultado.grafica.t.length - 1;
        estado.paso = total;

        // El plano fase sólo existe de orden 2 en adelante.
        const botonFase = el('graph-tabs').querySelector('[data-vista="fase"]');
        if (botonFase) botonFase.hidden = !resultado.grafica.fase;
        if (!resultado.grafica.fase && estado.vista === 'fase') estado.vista = 'solucion';

        const deslizador = el('graph-iter');
        deslizador.min = 0;
        deslizador.max = total;
        deslizador.value = total;

        el('graph-empty').hidden = true;
        el('graph-frame').hidden = false;
        el('graph-tabs').hidden = false;

        conectarControles();
        render();
    }

    function limpiar() {
        detener();
        estado.datos = null;
        const svg = el('graph-svg');
        if (svg) while (svg.firstChild) svg.removeChild(svg.firstChild);
        if (el('graph-frame')) el('graph-frame').hidden = true;
        if (el('graph-tabs')) el('graph-tabs').hidden = true;
        if (el('graph-controls')) el('graph-controls').hidden = true;
        if (el('graph-legend')) el('graph-legend').innerHTML = '';
        if (el('graph-empty')) {
            el('graph-empty').textContent = 'La gráfica aparecerá aquí al resolver la ecuación.';
            el('graph-empty').hidden = false;
        }
        nota('');
    }

    return { mostrar: mostrar, limpiar: limpiar };
})();
