// Comparativa de integración numérica (backend: metodos/comparativa_integracion.py).

document.addEventListener('DOMContentLoaded', async function () {
    const { mostrarResultado } = TablasYRecursos;
    const C = ComparativaModulo;
    const el = (id) => document.getElementById(id);
    const valor = (id) => el(id)?.value ?? '';
    const selector = C.crearSelector(el('metodos-lista'));
    const boton = el('comparar-metodos');

    try {
        const datos = await C.obtener('/api/comparativa-integracion/metodos');
        selector.pintar(datos.metodos);
    } catch (error) {
        mostrarResultado(error.message, true);
    }

    const OBJETIVO = 1e-6;

    function evaluacionesParaObjetivo(r) {
        const punto = r.convergencia.find((p) => p.error < OBJETIVO);
        return punto ? punto.evaluaciones : null;
    }

    function conclusiones(resultado, validos) {
        const textos = [];
        const g = resultado.ganadores;
        const porClave = Object.fromEntries(validos.map((r) => [r.clave, r]));
        if (g.masPreciso) {
            const r = porClave[g.masPreciso];
            textos.push(`${r.nombre} obtuvo el menor error real (${C.num(r.errorAbsoluto)}) con ${r.evaluaciones} evaluaciones de f.`);
        }

        validos.filter((r) => r.pendienteTeorica !== null && r.pendiente !== null).forEach((r) => {
            const diferencia = r.pendiente - r.pendienteTeorica;
            if (Math.abs(diferencia) <= 0.6) {
                textos.push(`${r.nombre}: pendiente medida ${C.num(r.pendiente, 3)}, igual a la teórica (${r.pendienteTeorica}). `
                    + `Duplicar las evaluaciones divide el error entre ≈ ${C.num(2 ** -r.pendienteTeorica, 3)}.`);
            } else if (diferencia > 0.6) {
                textos.push(`${r.nombre}: pendiente medida ${C.num(r.pendiente, 3)} en lugar de ${r.pendienteTeorica}. `
                    + 'La fórmula del error supone que las derivadas de f son acotadas en [a, b]; si f tiene una raíz cuadrada, '
                    + 'un pico o una singularidad, la regla pierde orden. Ahí conviene la cuadratura adaptativa.');
            }
        });

        const costos = validos.map((r) => ({ r, ev: evaluacionesParaObjetivo(r) })).filter((c) => c.ev !== null)
            .sort((a, b) => a.ev - b.ev);
        if (costos.length >= 2) {
            textos.push(`Para llegar a un error menor que 10⁻⁶: ${costos.map((c) => `${c.r.nombre} necesitó ${c.ev}`).join('; ')} evaluaciones de f.`);
        }
        const sinLlegar = validos.filter((r) => evaluacionesParaObjetivo(r) === null);
        if (sinLlegar.length) {
            textos.push(`${sinLlegar.map((r) => r.nombre).join(', ')} no bajó de 10⁻⁶ en su estudio de convergencia.`);
        }
        return textos;
    }

    boton.addEventListener('click', async function () {
        boton.disabled = true;
        try {
            const datos = {
                funcion: valor('function-input'), a: valor('point-a'), b: valor('point-b'),
                n: valor('subintervalos'), tolerancia: valor('tolerance'), grado: valor('grado-gauss'),
                metodos: selector.seleccionados(),
            };
            if (!datos.metodos.length) throw new Error('Elige al menos un método.');
            const resultado = await llamarApi('/api/comparativa-integracion/comparar', datos);
            const validos = resultado.resultados.filter((r) => r.disponible);
            const exacta = resultado.exacta;

            // Si la forma cerrada ya es un número (2, 9/8 no), no se repite el decimal.
            const soloNumero = exacta.cerrada && /^−?\d+$/.test(exacta.cerrada);
            mostrarResultado(`∫ f(x) dx exacta = ${soloNumero ? exacta.cerrada : `${exacta.cerrada ? `${exacta.cerrada} = ` : ''}${exacta.decimal}`}`
                + (exacta.primitiva ? `   (primitiva F(x) = ${exacta.primitiva})` : ''));

            const g = resultado.ganadores;
            const buscar = (clave) => validos.find((r) => r.clave === clave);
            C.pintarGanadores(el('ganadores'), [
                { etiqueta: 'Más preciso', clave: g.masPreciso, pie: g.masPreciso && `error ${C.num(buscar(g.masPreciso).errorAbsoluto)}` },
                { etiqueta: 'Mejor precisión por costo', clave: g.masEficiente, pie: 'menor error × evaluaciones' },
                { etiqueta: 'Menos evaluaciones de f', clave: g.menosEvaluaciones, pie: g.menosEvaluaciones && `${buscar(g.menosEvaluaciones).evaluaciones} evaluaciones` },
                { etiqueta: 'Más rápido', clave: g.masRapido, pie: g.masRapido && C.ms(buscar(g.masRapido).tiempoMs) },
            ], selector);

            const item = (r, campo) => ({ nombre: r.nombre, color: selector.color(r.clave), valor: r[campo] });
            C.pintarPestanas(el('graph-tabs'), el('grafica-comparativa'), el('graph-nota'), [
                {
                    clave: 'convergencia', titulo: 'Error contra costo',
                    dibujar: () => GraficaLineas.crear({
                        series: validos.map((r) => ({
                            nombre: r.nombre, color: selector.color(r.clave),
                            puntos: r.convergencia.map((p) => ({ x: p.evaluaciones, y: p.error })),
                        })),
                        etiquetaX: 'Evaluaciones de f', etiquetaY: 'Error real', logX: true, logY: true, alto: 300,
                    }),
                    nota: 'Cada punto es una corrida con más esfuerzo (más subintervalos, más niveles o menor tolerancia). '
                        + 'En escala log-log la pendiente es el orden: mientras más empinada, más rápido baja el error. '
                        + 'Abajo a la izquierda es mejor: poco error con poco costo.',
                },
                {
                    clave: 'error', titulo: 'Error real',
                    dibujar: () => GraficaLineas.categorias({ items: validos.map((r) => item(r, 'errorAbsoluto')), etiqueta: 'Error real (escala log)', log: true }),
                    nota: 'Error con la configuración elegida (n, tolerancia y puntos de Gauss del panel).',
                },
                {
                    clave: 'evaluaciones', titulo: 'Evaluaciones de f',
                    dibujar: () => GraficaLineas.categorias({ items: validos.map((r) => item(r, 'evaluaciones')), etiqueta: 'Evaluaciones de f', formato: (v) => String(v) }),
                },
                {
                    clave: 'tiempo', titulo: 'Tiempo',
                    dibujar: () => GraficaLineas.categorias({ items: validos.map((r) => item(r, 'tiempoMs')), etiqueta: 'Tiempo (ms, mediana)', formato: C.ms }),
                    nota: 'En Python el tiempo lo domina evaluar f, así que sigue de cerca a las evaluaciones.',
                },
            ]);

            C.pintarTabla(el('tabla-head'), el('tabla-body'), [
                { titulo: 'Método', valor: (r) => r.nombre },
                { titulo: 'Aproximación', valor: (r) => r.aproximacion, formato: (v) => C.num(v, 12) },
                { titulo: 'Error real', valor: (r) => r.errorAbsoluto, formato: (v) => C.num(v), mejor: 'min' },
                { titulo: 'Dígitos', valor: (r) => r.digitos, mejor: 'max' },
                { titulo: 'Evaluaciones', valor: (r) => r.evaluaciones, mejor: 'min' },
                { titulo: 'Tiempo', valor: (r) => r.tiempoMs, formato: C.ms, mejor: 'min' },
                { titulo: 'Pendiente medida', valor: (r) => r.pendiente, formato: (v) => C.num(v, 3) },
                { titulo: 'Teórica', valor: (r) => r.pendienteTeorica },
                { titulo: 'Configuración', valor: (r) => r.detalle },
            ], validos, selector);
            C.pintarNoDisponibles(el('no-disponibles'), resultado.resultados);
            C.pintarConclusiones(el('conclusiones'), conclusiones(resultado, validos));
            Pipeline.ofrecer({ resumen: `integral exacta ${exacta.decimal}` });
        } catch (error) {
            mostrarResultado(error.message, true);
        } finally {
            boton.disabled = false;
        }
    });
});
