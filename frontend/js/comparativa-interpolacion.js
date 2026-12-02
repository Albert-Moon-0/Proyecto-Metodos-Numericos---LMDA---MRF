// Comparativa de interpolación (backend: metodos/comparativa_interpolacion.py).

document.addEventListener('DOMContentLoaded', async function () {
    const { mostrarResultado } = TablasYRecursos;
    const C = ComparativaModulo;
    const el = (id) => document.getElementById(id);
    const valor = (id) => el(id)?.value ?? '';
    const selector = C.crearSelector(el('metodos-lista'));
    const boton = el('comparar-metodos');
    const COLOR_F = '#e6e9ef';

    try {
        const datos = await C.obtener('/api/comparativa-interpolacion/metodos');
        selector.pintar(datos.metodos, { nota: (m) => `${m.nota} (de ${m.minimo} a ${m.maximo} nodos)` });
    } catch (error) {
        mostrarResultado(error.message, true);
    }

    function conclusiones(resultado, validos) {
        const textos = [];
        const lagrange = validos.find((r) => r.clave === 'lagrange');
        const hermite = validos.find((r) => r.clave === 'hermite');
        const spline = validos.find((r) => r.clave === 'spline');
        if (resultado.runge && lagrange) {
            const conv = lagrange.convergencia;
            const mejor = conv.reduce((m, p) => (p.error < m.error ? p : m));
            textos.push(`Fenómeno de Runge: el error máximo de Lagrange baja hasta ${C.num(mejor.error)} con N = ${mejor.n} y luego CRECE `
                + `(${C.num(conv[conv.length - 1].error)} con N = ${conv[conv.length - 1].n}). Con nodos equiespaciados, un polinomio de grado alto `
                + 'oscila cerca de los extremos: agregar puntos empeora la aproximación.');
        }
        if (spline && lagrange && spline.errorMaximo < lagrange.errorMaximo) {
            textos.push(`El spline cúbico, con los mismos ${spline.nodos} valores de f, tiene un error máximo ${C.num(lagrange.errorMaximo / spline.errorMaximo, 3)} `
                + 'veces menor que Lagrange: usa cúbicas por tramos, así que no necesita un grado alto y no oscila.');
        }
        if (hermite && lagrange && hermite.nodos === lagrange.nodos) {
            const razon = lagrange.errorMaximo / hermite.errorMaximo;
            textos.push(razon > 1
                ? `Hermite, con los mismos nodos pero usando también f′, reduce el error máximo ${C.num(razon, 3)} veces: el doble de información por nodo.`
                : 'Hermite no mejoró a Lagrange aquí: igualar también la pendiente sube el grado del polinomio, y con nodos equiespaciados eso puede agravar las oscilaciones.');
        }
        validos.filter((r) => r.ajuste).forEach((r) => textos.push(`${r.nombre}: ${r.ajuste}`));
        const evaluados = validos.filter((r) => r.evaluacion && r.evaluacion.error !== null);
        if (evaluados.length) {
            const mejor = evaluados.reduce((m, r) => (r.evaluacion.error < m.evaluacion.error ? r : m));
            textos.push(`En x = ${C.num(mejor.evaluacion.x, 6)} el más cercano a f(x) = ${C.num(mejor.evaluacion.f, 8)} fue ${mejor.nombre} `
                + `(error ${C.num(mejor.evaluacion.error)}).`);
        }
        return textos;
    }

    boton.addEventListener('click', async function () {
        boton.disabled = true;
        try {
            const datos = {
                funcion: valor('function-input'), a: valor('point-a'), b: valor('point-b'),
                puntos: valor('point-count'), xEvaluar: valor('evaluate-x'), metodos: selector.seleccionados(),
            };
            if (!datos.metodos.length) throw new Error('Elige al menos un método.');
            const resultado = await llamarApi('/api/comparativa-interpolacion/comparar', datos);
            const validos = resultado.resultados.filter((r) => r.disponible);

            mostrarResultado(`${resultado.nodos.length} nodos equiespaciados en [${datos.a}, ${datos.b}]`
                + (resultado.runge ? '  ·  Lagrange muestra el fenómeno de Runge' : ''));

            const g = resultado.ganadores;
            const buscar = (clave) => validos.find((r) => r.clave === clave);
            C.pintarGanadores(el('ganadores'), [
                { etiqueta: 'Menor error máximo', clave: g.masPreciso, pie: g.masPreciso && `max |f − P| = ${C.num(buscar(g.masPreciso).errorMaximo)}` },
                { etiqueta: 'Mejor al aumentar N', clave: g.masEstable, pie: 'menor error con el mayor N probado' },
            ], selector);

            // Rango vertical: el de f con margen, para que las oscilaciones no aplasten la gráfica.
            const valoresF = resultado.curva.f.filter((v) => v !== null);
            const minF = Math.min(...valoresF);
            const maxF = Math.max(...valoresF);
            const margen = Math.max(maxF - minF, 1e-9) * 0.6;
            const xs = resultado.curva.x;

            C.pintarPestanas(el('graph-tabs'), el('grafica-comparativa'), el('graph-nota'), [
                {
                    clave: 'curvas', titulo: 'Curvas',
                    dibujar: () => GraficaLineas.crear({
                        series: [
                            { nombre: 'f(x)', corto: 'f', color: COLOR_F, punteada: true, marcadores: false,
                              puntos: xs.map((x, i) => ({ x, y: resultado.curva.f[i] })) },
                            ...validos.map((r) => ({
                                nombre: r.nombre, color: selector.color(r.clave), marcadores: false,
                                puntos: xs.map((x, i) => ({ x, y: r.curva[i] })),
                            })),
                            { nombre: 'Nodos', corto: 'nodos', color: COLOR_F, sinLinea: true,
                              puntos: resultado.nodos.map((n) => ({ x: n.x, y: n.fx })) },
                        ],
                        etiquetaX: 'x', etiquetaY: 'y', logY: false, rangoY: [minF - margen, maxF + margen], alto: 320,
                    }),
                    nota: 'El eje vertical se recorta al rango de f con margen: si una curva se sale, está oscilando lejos de f.',
                },
                {
                    clave: 'error-x', titulo: 'Error |f − P| en x',
                    dibujar: () => GraficaLineas.crear({
                        series: validos.map((r) => ({
                            nombre: r.nombre, color: selector.color(r.clave), marcadores: false,
                            puntos: xs.map((x, i) => ({
                                x, y: r.curva[i] !== null && resultado.curva.f[i] !== null ? Math.abs(resultado.curva.f[i] - r.curva[i]) : null,
                            })),
                        })),
                        etiquetaX: 'x', etiquetaY: '|f(x) − P(x)|', logY: true, alto: 280,
                    }),
                    nota: 'El error es cero en los nodos (ahí P coincide con f) y crece entre ellos.',
                },
                {
                    clave: 'convergencia', titulo: 'Error máximo contra N',
                    dibujar: () => GraficaLineas.crear({
                        series: validos.map((r) => ({
                            nombre: r.nombre, color: selector.color(r.clave),
                            puntos: r.convergencia.map((p) => ({ x: p.n, y: p.error })),
                        })),
                        etiquetaX: 'Número de nodos N', etiquetaY: 'Error máximo', logY: true, alto: 300,
                    }),
                    nota: 'Si una curva sube al aumentar N, más puntos están empeorando la aproximación (fenómeno de Runge).',
                },
            ]);

            C.pintarTabla(el('tabla-head'), el('tabla-body'), [
                { titulo: 'Método', valor: (r) => r.nombre },
                { titulo: 'Nodos', valor: (r) => r.nodos },
                { titulo: 'Usa', valor: (r) => r.datos },
                { titulo: 'Forma', valor: (r) => r.forma },
                { titulo: 'Error máximo', valor: (r) => r.errorMaximo, formato: (v) => C.num(v), mejor: 'min' },
                { titulo: 'P(x̄)', valor: (r) => r.evaluacion?.p ?? null, formato: (v) => C.num(v, 10) },
                { titulo: 'Error en x̄', valor: (r) => r.evaluacion?.error ?? null, formato: (v) => C.num(v), mejor: 'min' },
                { titulo: 'Tiempo', valor: (r) => r.tiempoMs, formato: C.ms },
            ], validos, selector);
            C.pintarNoDisponibles(el('no-disponibles'), resultado.resultados);
            C.pintarConclusiones(el('conclusiones'), conclusiones(resultado, validos));
            Pipeline.ofrecer({ resumen: `${validos.length} métodos comparados` });
        } catch (error) {
            mostrarResultado(error.message, true);
        } finally {
            boton.disabled = false;
        }
    });
});
