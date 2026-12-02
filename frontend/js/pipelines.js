// Qué se puede hacer con el resultado de cada método (para js/pipeline.js).
//
// Cada función recibe la respuesta del backend y los datos enviados, y devuelve
//   { resumen, opciones: [{ destino, titulo, porque, valores, clic?, despues? }] }
// `valores` usa los mismos ids de campo que js/casos-prueba.js. El texto de
// `porque` es la razón matemática de encadenar los dos métodos: es la parte que
// importa, no el botón.

(function (global) {
    const corto = (x, cifras = 8) => (typeof x === 'number' ? String(Number(x.toPrecision(cifras))).replace('-', '−') : String(x));
    const exacto = (x) => String(x);  // valor completo para los campos
    const enZ = (f) => String(f).replace(/\bx\b/g, 'z');
    const ultima = (resultado) => resultado.iteraciones[resultado.iteraciones.length - 1];
    const iteraciones = (k) => `${k} ${k === 1 ? 'iteración' : 'iteraciones'}`;
    const real = (x) => (x !== null && typeof x === 'object' ? (Math.abs(x.im) < 1e-12 ? x.re : null) : x);

    // ------------------------------------------------------------ Raíces

    const aNewton = (f, p0, porque) => ({
        destino: 'NewtonRaphson.html', titulo: 'Afinar con Newton-Raphson', porque,
        valores: { 'function-input': f, 'p0-input': exacto(p0), tolerance: '1e-12', 'max-iterations': '50' },
    });
    const aFractal = (f) => ({
        destino: 'FractalNewton.html', titulo: 'Ver la raíz en el plano complejo',
        porque: 'Pinta desde qué valores iniciales llega Newton a esta raíz (y a las demás, incluidas las complejas).',
        valores: { 'function-input': enZ(f), 'max-iterations': '40', tolerance: '1e-6' },
    });
    const aComparativaRaices = (f, a, b, extra = {}) => ({
        destino: 'ComparativaRaices.html', titulo: 'Comparar con los demás métodos de raíces',
        porque: 'Corre todos los métodos sobre la misma f y mide iteraciones, evaluaciones de f y orden de convergencia.',
        valores: {
            'function-input': f, 'point-a': exacto(a), 'point-b': exacto(b),
            'p0-input': exacto(a), 'p1-input': exacto((a + b) / 2), 'p2-input': exacto(b),
            tolerance: '1e-10', 'max-iterations': '100', ...extra,
        },
    });

    function deIntervalo(nombre) {
        return function (resultado, datos) {
            const fila = ultima(resultado);
            const raiz = resultado.raiz;
            const opciones = [
                aNewton(datos.funcion, raiz, `${nombre} siempre converge pero de forma lineal. Newton, arrancando desde su aproximación, `
                    + 'converge cuadráticamente (duplica los dígitos correctos por iteración): es la idea de los métodos híbridos como el de Brent.'),
                {
                    destino: 'Secante.html', titulo: 'Afinar con Secante', valores: {
                        'function-input': datos.funcion, 'point-a': exacto(fila.a), 'point-b': exacto(fila.b), tolerance: '1e-12', 'max-iterations': '50',
                    },
                    porque: `Usa el último intervalo de ${nombre} como p₀ y p₁: convergencia superlineal (≈1.618) sin necesitar la derivada.`,
                },
                aComparativaRaices(datos.funcion, Number(datos.a), Number(datos.b)),
            ];
            return { resumen: `x ≈ ${corto(raiz, 10)} tras ${iteraciones(resultado.iteraciones.length)}`, opciones };
        };
    }

    function secante(resultado, datos) {
        return {
            resumen: `x ≈ ${corto(resultado.raiz, 12)} en ${iteraciones(resultado.iteraciones.length)}`,
            opciones: [
                aNewton(datos.funcion, resultado.raiz, 'Compara: con la derivada exacta, Newton converge con orden 2 frente al ≈1.618 de la secante. '
                    + 'Desde una aproximación ya buena basta una o dos iteraciones.'),
                aComparativaRaices(datos.funcion, Number(datos.a), Number(datos.b)),
            ],
        };
    }

    function newtonRaphson(resultado, datos) {
        const p0 = Number(datos.p0);
        return {
            resumen: `x ≈ ${corto(resultado.raiz, 12)} en ${iteraciones(resultado.iteraciones.length)}`,
            opciones: [
                aComparativaRaices(datos.funcion, Math.min(p0, resultado.raiz) - 0.5, Math.max(p0, resultado.raiz) + 0.5),
                {
                    destino: 'Muller.html', titulo: 'Buscar raíces complejas con Müller',
                    porque: 'Newton con valores reales solo encuentra raíces reales. Müller ajusta parábolas y puede saltar al plano complejo.',
                    valores: {
                        'function-input': datos.funcion, 'point-p0': exacto(resultado.raiz - 1), 'point-p1': exacto(resultado.raiz),
                        'point-p2': exacto(resultado.raiz + 1), tolerance: '1e-10', 'max-iterations': '80',
                    },
                },
            ],
        };
    }

    function puntoFijo(resultado, datos) {
        return {
            resumen: `x ≈ ${corto(resultado.raiz ?? ultima(resultado).p1, 10)} tras ${iteraciones(resultado.iteraciones.length)}`,
            opciones: [
                {
                    destino: 'Steffensen.html', titulo: 'Acelerar con Steffensen',
                    porque: 'Misma g(x) y mismo x₀, pero con la extrapolación Δ² de Aitken: la convergencia lineal de punto fijo se vuelve cuadrática.',
                    valores: { 'function-input': datos.funcion, 'point-x0': exacto(datos.p0), tolerance: '1e-10', 'max-iterations': '50' },
                },
                aComparativaRaices(`(${datos.funcion}) - x`, Number(datos.a), Number(datos.b), { 'function-g-input': datos.funcion }),
            ],
        };
    }

    function steffensen(resultado, datos) {
        const x0 = Number(datos.x0);
        return {
            resumen: `x ≈ ${corto(resultado.raiz, 12)} en ${iteraciones(resultado.iteraciones.length)}`,
            opciones: [
                {
                    destino: 'PuntoFijo.html', titulo: 'Comparar con punto fijo simple',
                    porque: 'Misma g(x) y x₀ sin acelerar: cuenta cuántas iteraciones ahorra Aitken y revisa si g cumple el teorema de punto fijo.',
                    valores: {
                        'function-input': datos.funcion, 'p0-input': exacto(x0), 'point-a': exacto(Math.min(x0, resultado.raiz) - 0.5),
                        'point-b': exacto(Math.max(x0, resultado.raiz) + 0.5), tolerance: '1e-10', 'max-iterations': '200',
                    },
                },
                aComparativaRaices(`(${datos.funcion}) - x`, Math.min(x0, resultado.raiz) - 0.5, Math.max(x0, resultado.raiz) + 0.5,
                    { 'function-g-input': datos.funcion }),
            ],
        };
    }

    function muller(resultado, datos) {
        const raiz = resultado.raiz;
        const texto = typeof raiz === 'object' ? `${corto(raiz.re, 8)} ${raiz.im < 0 ? '−' : '+'} ${corto(Math.abs(raiz.im), 8)}i` : corto(raiz, 12);
        if (real(raiz) !== null) {
            opciones.unshift(aNewton(datos.funcion, real(raiz), 'Müller ya está muy cerca: Newton confirma la raíz con derivada exacta en una o dos iteraciones.'));
        }
        return { resumen: `x ≈ ${texto} en ${iteraciones(resultado.iteraciones.length)}`, opciones };
    }

    // ------------------------------------------------------- Integración

    const aRomberg = (f, a, b, porque) => ({
        destino: 'Romberg.html', titulo: 'Mejorar con Romberg', porque,
        valores: { 'function-input': f, 'point-a': exacto(a), 'point-b': exacto(b), tolerance: '1e-10', 'max-iterations': '10' },
    });
    const aGauss = (f, a, b) => ({
        destino: 'CuadraturaGaussiana.html', titulo: 'Probar cuadratura de Gauss',
        porque: 'Con n puntos bien elegidos (raíces de Legendre) integra exacto hasta grado 2n − 1: mucha precisión con pocas evaluaciones de f.',
        clic: ['[data-grupo="tipo"][data-valor="simple"]', '[data-grupo="grado"][data-valor="4"]'],
        valores: { 'function-input': f, 'point-a': exacto(a), 'point-b': exacto(b) },
    });
    const aAdaptativa = (f, a, b) => ({
        destino: 'CuadraturaAdaptable.html', titulo: 'Probar cuadratura adaptativa',
        porque: 'Subdivide solo donde f cambia rápido: si f tiene una zona difícil (un pico, una raíz cuadrada), concentra ahí el esfuerzo.',
        valores: { 'function-input': f, 'point-a': exacto(a), 'point-b': exacto(b), tolerance: '1e-6', 'max-level': '10' },
    });
    const aComparativaIntegracion = (f, a, b) => ({
        destino: 'ComparativaIntegracion.html', titulo: 'Comparar todos los métodos de integración',
        porque: 'Mide el error real de cada regla contra la integral exacta y su orden de convergencia (pendiente error contra costo).',
        valores: { 'function-input': f, 'point-a': exacto(a), 'point-b': exacto(b) },
    });

    function trapecioSimpson(resultado, datos) {
        const a = Number(datos.tipo === 'simple' ? datos.x0 : datos.xs[0]);
        const b = Number(datos.tipo === 'simple' ? datos.xn : datos.xs[datos.xs.length - 1]);
        return {
            resumen: `∫ ≈ ${corto(resultado.aproximacion, 10)} con ${resultado.subintervalos} subintervalos`,
            opciones: [
                aRomberg(datos.funcion, a, b, 'Romberg parte de este mismo trapecio con 1, 2, 4, 8… subintervalos y elimina términos del error '
                    + 'con extrapolación de Richardson: compara cuánto gana con casi el mismo costo.'),
                aGauss(datos.funcion, a, b),
                aComparativaIntegracion(datos.funcion, a, b),
            ],
        };
    }

    function romberg(resultado, datos) {
        const a = Number(datos.a);
        const b = Number(datos.b);
        return {
            resumen: `∫ ≈ ${corto(resultado.aproximacion, 12)} (${ultima(resultado).n} subintervalos)`,
            opciones: [aGauss(datos.funcion, a, b), aAdaptativa(datos.funcion, a, b), aComparativaIntegracion(datos.funcion, a, b)],
        };
    }

    function adaptativa(resultado, datos) {
        const a = Number(datos.a);
        const b = Number(datos.b);
        return {
            resumen: `∫ ≈ ${corto(resultado.aproximacion, 12)} con ${resultado.hojas} subintervalos`,
            opciones: [
                aRomberg(datos.funcion, a, b, 'Romberg refina todo el intervalo por igual: compara cuántos subintervalos necesita para la misma precisión.'),
                aComparativaIntegracion(datos.funcion, a, b),
            ],
        };
    }

    function gauss(resultado, datos) {
        const a = Number(datos.a);
        const b = Number(datos.b);
        return {
            resumen: `∫ ≈ ${corto(resultado.aproximacion, 12)}`,
            opciones: [
                aRomberg(datos.funcion, a, b, 'Romberg usa puntos equiespaciados y extrapolación: compara cuántas evaluaciones de f necesita para igualar a Gauss.'),
                aComparativaIntegracion(datos.funcion, a, b),
            ],
        };
    }

    // ------------------------------------------------------- Derivación

    function derivacion(resultado, datos) {
        if (datos.modo !== 'funcion') return { resumen: '', opciones: [] };
        const h = resultado.h;
        return {
            resumen: `f′(${datos.x0}) ≈ ${corto(resultado.principal?.valor ?? NaN, 10)} con h = ${corto(h, 6)}`,
            opciones: [{
                destino: 'ExtrapolacionRichardson.html', titulo: 'Mejorar con extrapolación de Richardson',
                porque: 'La fórmula centrada tiene error O(h²). Richardson combina las aproximaciones con h, h/2, h/4… y elimina esos términos: '
                    + 'cada fila de la tabla gana dos órdenes.',
                clic: ['[data-modo="funcion"]', '[data-formula="centrada"]', '[data-criterio="fila"]'],
                valores: { 'function-input': datos.funcion, 'point-x0': exacto(datos.x0), 'step-h': exacto(h), tolerance: '1e-10', 'max-rows': '6' },
            }],
        };
    }

    // ------------------------------------------------------ Interpolación

    function interpolacion(origen) {
        return function (resultado, datos) {
            const n = Number(datos.puntos);
            const base = { 'function-input': datos.funcion, 'point-a': exacto(datos.a), 'point-b': exacto(datos.b) };
            const opciones = [];
            if (origen !== 'spline') {
                opciones.push({
                    destino: 'SplineCubico.html', titulo: 'Interpolar con spline cúbico',
                    porque: 'Si el polinomio oscila cerca de los extremos (fenómeno de Runge), el spline usa cúbicas por tramos y no oscila aunque haya muchos nodos.',
                    valores: { ...base, 'point-count': String(Math.max(3, n)) },
                });
            }
            if (origen !== 'hermite') {
                opciones.push({
                    destino: 'InterpolacionHermite.html', titulo: 'Interpolar con Hermite',
                    porque: 'Usa también f′ en cada nodo: con los mismos puntos tiene el doble de información y suele aproximar mejor.',
                    clic: ['[data-metodo="diferencias"]'],
                    valores: { ...base, 'point-count': String(Math.min(10, Math.max(2, n))) },
                });
            }
            if (origen !== 'lagrange') {
                opciones.push({
                    destino: 'PolinomioLagrange.html', titulo: 'Interpolar con un solo polinomio (Lagrange)',
                    porque: 'Un solo polinomio de grado N − 1 por todos los nodos: compara si oscila donde el spline no.',
                    clic: ['[data-metodo="lagrange"]'],
                    valores: { ...base, 'point-count': String(Math.min(20, Math.max(2, n))) },
                });
            }
            opciones.push({
                destino: 'ComparativaInterpolacion.html', titulo: 'Comparar los tres métodos',
                porque: 'Lagrange, Hermite y spline sobre la misma f: curvas, error máximo y qué pasa al aumentar N.',
                valores: { ...base, 'point-count': String(n) },
            });
            const error = resultado.errorMaximo;
            return { resumen: `${n} nodos${typeof error === 'number' ? `, error máximo ${corto(error, 3)}` : ''}`, opciones };
        };
    }

    // ---------------------------------------------------------------- EDO

    function edo(origen) {
        return function (resultado, datos) {
            const base = {
                'function-input': datos.funcion, 'point-t0': exacto(datos.t0), 'point-tn': exacto(datos.tn), w0: exacto(datos.w0),
            };
            const n = datos.n || '10';
            const filas = resultado.iteraciones.filter((f) => f.aceptado !== false);
            const opciones = [];
            if (origen !== 'rk') {
                opciones.push({
                    destino: 'RungeKutta.html', titulo: 'Resolver con Runge-Kutta 4',
                    porque: 'Mismo problema y misma n: RK4 tiene error O(h⁴) evaluando f cuatro veces por paso. Compara y(tₙ) con el de aquí.',
                    clic: ['[data-grupo="familia"][data-valor="rk"]', '[data-grupo="orden"][data-valor="rk4"]'],
                    valores: { ...base, 'no-subintervalos': exacto(n) },
                });
            }
            if (origen === 'euler') {
                opciones.push({
                    destino: 'MetodoTaylor.html', titulo: 'Resolver con Taylor de orden 4',
                    porque: 'Euler es Taylor de orden 1. Agregar los términos h²/2·f′ + … con derivadas totales sube el orden sin reducir h.',
                    valores: { ...base, 'no-subintervalos': exacto(n), 'orden-taylor': '4' },
                });
            }
            opciones.push({
                destino: 'ComparativaEdo.html', titulo: 'Comparar todos los métodos para EDO',
                porque: 'Euler, Taylor y Runge-Kutta sobre el mismo problema: error contra la solución exacta y orden medido al reducir h.',
                valores: { ...base, 'no-subintervalos': exacto(n) },
            });
            if (filas.length >= 3 && filas.every((f) => f.w > 0)) {
                opciones.push({
                    destino: 'AproximacionExponencial.html', titulo: 'Ajustar los puntos con un modelo exponencial',
                    porque: 'Toma los puntos (tᵢ, wᵢ) de la solución numérica y ajusta y = b·e^(at) por mínimos cuadrados. '
                        + 'Si la EDO es y′ = a·y, Euler produce wᵢ = (1 + a·h)ⁱ y el ajuste da ln(1 + a·h)/h en vez de a: '
                        + 'la diferencia es justo el error del método.',
                    valores: { 'pegar-datos': filas.map((f) => `${corto(f.t, 12)} ${corto(f.w, 12)}`.replace(/−/g, '-')).join('\n') },
                    despues: ['#cargar-pegados'],
                });
            }
            const final = filas[filas.length - 1];
            return { resumen: `y(${corto(final.t, 6)}) ≈ ${corto(final.w, 10)}`, opciones };
        };
    }

    global.Pipelines = {
        biseccion: deIntervalo('Bisección'),
        falsaPosicion: deIntervalo('Falsa posición'),
        secante, newtonRaphson, puntoFijo, steffensen, muller,
        trapecioSimpson, romberg, adaptativa, gauss, derivacion,
        lagrange: interpolacion('lagrange'), hermite: interpolacion('hermite'), spline: interpolacion('spline'),
        euler: edo('euler'), taylor: edo('taylor'), rungeKutta: edo('rk'),
    };
})(typeof window !== 'undefined' ? window : globalThis);
