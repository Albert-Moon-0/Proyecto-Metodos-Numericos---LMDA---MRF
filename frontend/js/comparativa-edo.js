// Comparativa de métodos para EDO (backend: metodos/comparativa_edo.py).

document.addEventListener('DOMContentLoaded', async function () {
    const { mostrarResultado } = TablasYRecursos;
    const C = ComparativaModulo;
    const el = (id) => document.getElementById(id);
    const valor = (id) => el(id)?.value ?? '';
    const selector = C.crearSelector(el('metodos-lista'));
    const boton = el('comparar-metodos');
    const COLOR_EXACTA = '#e6e9ef';

    try {
        const datos = await C.obtener('/api/comparativa-edo/metodos');
        selector.pintar(datos.metodos, {
            predeterminado: (m) => m.predeterminado,
            nota: (m) => `Orden ${m.orden}` + (m.etapas ? ` · ${m.etapas} evaluación${m.etapas > 1 ? 'es' : ''} de f por paso` : ' · usa derivadas totales'),
        });
    } catch (error) {
        mostrarResultado(error.message, true);
    }

    function conclusiones(validos) {
        const textos = [];
        const inestables = validos.filter((r) => r.inestable);
        if (inestables.length) {
            textos.push(`${inestables.map((r) => r.nombre).join(', ')}: con h = ${C.num(inestables[0].h, 4)} la aproximación crece `
                + 'aunque la solución exacta no: el método es INESTABLE con ese paso. En y′ = λy, Euler multiplica por (1 + hλ) en '
                + 'cada paso y necesita |1 + hλ| < 1; los métodos de mayor orden tienen regiones de estabilidad más grandes. '
                + 'Reduce h o usa un método más estable (problema rígido).');
        }
        validos.filter((r) => r.ordenMedido !== null).forEach((r) => {
            const diferencia = r.ordenMedido - r.ordenTeorico;
            if (Math.abs(diferencia) <= 0.5) {
                textos.push(`${r.nombre}: orden medido ${C.num(r.ordenMedido, 3)} (teórico ${r.ordenTeorico}). `
                    + `Si n se duplica, el error se divide entre ≈ ${C.num(2 ** r.ordenTeorico, 3)}.`);
            } else {
                textos.push(`${r.nombre}: orden medido ${C.num(r.ordenMedido, 3)} en lugar de ${r.ordenTeorico} (con los 4 pasos h más pequeños). `
                    + 'Suele pasar cuando el error ya llegó al redondeo, cuando todavía no se alcanza el régimen h → 0, o cuando f(t, y) no es suave.');
            }
        });

        // Mismo costo: Euler con n = 40 contra RK4 con n = 10 (40 evaluaciones de f cada uno).
        const euler = validos.find((r) => r.clave === 'euler');
        const rk4 = validos.find((r) => r.clave === 'rk4');
        const e40 = euler?.convergencia.find((p) => p.n === 40);
        const r10 = rk4?.convergencia.find((p) => p.n === 10);
        if (e40 && r10 && r10.error > 0) {
            textos.push(`Con el mismo costo (40 evaluaciones de f): Euler con n = 40 llega a un error de ${C.num(e40.error)}; `
                + `RK4 con n = 10 llega a ${C.num(r10.error)}, ${C.num(e40.error / r10.error, 3)} veces menor. `
                + 'Gastar las evaluaciones en un método de mayor orden rinde mucho más que reducir h.');
        }
        const crece = validos.filter((r) => r.errorEnT.length > 2 && r.errorEnT[r.errorEnT.length - 1].error > 2 * r.errorEnT[0].error);
        if (crece.length) {
            textos.push(`En ${crece.map((r) => r.nombre).join(', ')} el error crece a lo largo de t: cada wᵢ parte de wᵢ₋₁, `
                + 'que ya traía error (error global acumulado).');
        }
        return textos;
    }

    boton.addEventListener('click', async function () {
        boton.disabled = true;
        try {
            const datos = {
                funcion: valor('function-input'), t0: valor('point-t0'), tn: valor('point-tn'),
                w0: valor('w0'), n: valor('no-subintervalos'), metodos: selector.seleccionados(),
            };
            if (!datos.metodos.length) throw new Error('Elige al menos un método.');
            const resultado = await llamarApi('/api/comparativa-edo/comparar', datos);
            const validos = resultado.resultados.filter((r) => r.disponible);
            const exacta = resultado.exacta;

            mostrarResultado(exacta.solucion
                ? `Solución exacta: y(t) = ${exacta.solucion};   y(${C.num(exacta.tn, 6)}) = ${C.num(exacta.valor, 12)}`
                : `Sin solución en forma cerrada; referencia RK4 fina: y(${C.num(exacta.tn, 6)}) ≈ ${C.num(exacta.valor, 12)}`);

            const g = resultado.ganadores;
            const buscar = (clave) => validos.find((r) => r.clave === clave);
            C.pintarGanadores(el('ganadores'), [
                { etiqueta: 'Más preciso en tₙ', clave: g.masPreciso, pie: g.masPreciso && `error ${C.num(buscar(g.masPreciso).errorAbsoluto)}` },
                { etiqueta: 'Mejor precisión por costo', clave: g.masEficiente, pie: 'menor error × evaluaciones' },
                { etiqueta: 'Mayor orden medido', clave: g.mayorOrden, pie: g.mayorOrden && `p ≈ ${C.num(buscar(g.mayorOrden).ordenMedido, 3)}` },
                { etiqueta: 'Más rápido', clave: g.masRapido, pie: g.masRapido && C.ms(buscar(g.masRapido).tiempoMs) },
            ], selector);

            const item = (r, campo) => ({ nombre: r.nombre, color: selector.color(r.clave), valor: r[campo] });
            C.pintarPestanas(el('graph-tabs'), el('grafica-comparativa'), el('graph-nota'), [
                {
                    clave: 'convergencia', titulo: 'Convergencia (error contra h)',
                    dibujar: () => GraficaLineas.crear({
                        series: validos.map((r) => ({
                            nombre: r.nombre, color: selector.color(r.clave),
                            puntos: r.convergencia.map((p) => ({ x: p.h, y: p.error })),
                        })),
                        etiquetaX: 'Paso h', etiquetaY: 'Error en tₙ', logX: true, logY: true, alto: 300,
                    }),
                    nota: 'Cada método se resolvió con n = 5, 10, 20, …, 160. En log-log la pendiente es el orden: '
                        + 'Euler sube con pendiente 1 y RK4 con pendiente 4 (al hacer h 10 veces menor, el error baja 10⁴ veces).',
                },
                {
                    clave: 'error-t', titulo: 'Error a lo largo de t',
                    dibujar: () => GraficaLineas.crear({
                        series: validos.map((r) => ({
                            nombre: r.nombre, color: selector.color(r.clave),
                            puntos: r.errorEnT.map((p) => ({ x: p.t, y: p.error })),
                        })),
                        etiquetaX: 't', etiquetaY: '|y(tᵢ) − wᵢ|', logY: true, alto: 280,
                    }),
                },
                {
                    clave: 'solucion', titulo: 'Solución',
                    dibujar: () => GraficaLineas.crear({
                        series: [{
                            nombre: exacta.solucion ? 'Solución exacta' : 'Referencia', corto: 'exacta', color: COLOR_EXACTA, punteada: true,
                            marcadores: false, puntos: resultado.solucionEnMalla.map((p) => ({ x: p.t, y: p.y })),
                        }, ...validos.map((r) => ({
                            nombre: r.nombre, color: selector.color(r.clave),
                            puntos: r.errorEnT.map((p) => ({ x: p.t, y: p.w })),
                        }))],
                        etiquetaX: 't', etiquetaY: 'y(t)', logY: false, alto: 280,
                    }),
                },
                {
                    clave: 'evaluaciones', titulo: 'Evaluaciones de f',
                    dibujar: () => GraficaLineas.categorias({ items: validos.map((r) => item(r, 'evaluaciones')), etiqueta: 'Evaluaciones de f', formato: (v) => String(v) }),
                    nota: 'Taylor no aparece: no evalúa f muchas veces sino f y sus derivadas totales (calculadas con SymPy).',
                },
            ]);

            C.pintarTabla(el('tabla-head'), el('tabla-body'), [
                { titulo: 'Método', valor: (r) => r.nombre },
                { titulo: 'Orden teórico', valor: (r) => r.ordenTeorico },
                { titulo: 'Orden medido', valor: (r) => r.ordenMedido, formato: (v) => C.num(v, 3), mejor: 'max' },
                { titulo: 'w en tₙ', valor: (r) => r.aproximacion, formato: (v) => C.num(v, 10) },
                { titulo: 'Error en tₙ', valor: (r) => r.errorAbsoluto, formato: (v) => C.num(v), mejor: 'min' },
                { titulo: 'Error máximo', valor: (r) => r.errorMaximo, formato: (v) => C.num(v), mejor: 'min' },
                { titulo: 'Dígitos', valor: (r) => r.digitos, mejor: 'max' },
                { titulo: 'Evaluaciones', valor: (r) => r.evaluaciones },
                { titulo: 'Tiempo', valor: (r) => r.tiempoMs, formato: C.ms, mejor: 'min' },
            ], validos, selector);
            C.pintarNoDisponibles(el('no-disponibles'), resultado.resultados);
            C.pintarConclusiones(el('conclusiones'), conclusiones(validos));
            Pipeline.ofrecer({ resumen: `${validos.length} métodos comparados` });
        } catch (error) {
            mostrarResultado(error.message, true);
        } finally {
            boton.disabled = false;
        }
    });
});
