// Casos de prueba de cada página: botones que rellenan el formulario con
// un ejemplo listo para calcular (el mismo apartado que tiene la comparativa
// de raíces).
//
// Cada página marca dónde van sus botones con:
//     <div class="ejemplos" data-casos="<clave de abajo>"></div>
//
// Cada caso tiene:
//   nombre   texto del botón
//   clic     (opcional) selectores de botones a pulsar ANTES de llenar los
//            campos: eligen el modo, método, tipo, etc. de la página
//   valores  { id del campo: valor }
//   despues  (opcional) selectores de botones a pulsar al final
//            (p. ej. "Generar puntos" en Trapecio y Simpson)
//
// Todos los casos se verificaron contra el backend.

const CASOS_PRUEBA = {
    'comparativa-integracion': [
        {
            nombre: '∫₀^π sin(x) dx · función suave: cada regla con su orden teórico',
            valores: { 'function-input': 'sin(x)', 'point-a': '0', 'point-b': '3.141592653589793', subintervalos: '8', tolerance: '1e-8', 'grado-gauss': '3' },
        },
        {
            nombre: '∫₀¹ √x dx · derivada infinita en 0: las reglas pierden orden',
            valores: { 'function-input': 'sqrt(x)', 'point-a': '0', 'point-b': '1', subintervalos: '8', tolerance: '1e-8', 'grado-gauss': '3' },
        },
        {
            nombre: '∫₀¹ e^(−x²) dx · sin primitiva elemental (erf)',
            valores: { 'function-input': 'exp(-x**2)', 'point-a': '0', 'point-b': '1', subintervalos: '6', tolerance: '1e-10', 'grado-gauss': '4' },
        },
    ],
    'comparativa-edo': [
        {
            nombre: "y' = y − t² + 1, y(0) = 0.5 en [0, 2] (Burden) · solución exacta conocida",
            valores: { 'function-input': 'y - t**2 + 1', 'point-t0': '0', 'point-tn': '2', w0: '0.5', 'no-subintervalos': '10' },
        },
        {
            nombre: "y' = sin(t·y), y(0) = 1 · sin forma cerrada (referencia RK4 fina)",
            valores: { 'function-input': 'sin(t*y)', 'point-t0': '0', 'point-tn': '2', w0: '1', 'no-subintervalos': '10' },
        },
        {
            nombre: "y' = −10·y, y(0) = 1 con h = 0.25 · rígido: Euler oscila y diverge, RK4 sigue estable",
            valores: { 'function-input': '-10*y', 'point-t0': '0', 'point-tn': '1', w0: '1', 'no-subintervalos': '4' },
        },
    ],
    'comparativa-interpolacion': [
        {
            nombre: '1/(1 + 25x²) en [−1, 1] · fenómeno de Runge',
            valores: { 'function-input': '1/(1 + 25*x**2)', 'point-a': '-1', 'point-b': '1', 'point-count': '11', 'evaluate-x': '0.9' },
        },
        {
            nombre: 'sin(x) en [0, π] · función suave: Hermite gana',
            valores: { 'function-input': 'sin(x)', 'point-a': '0', 'point-b': '3.141592653589793', 'point-count': '5', 'evaluate-x': '1' },
        },
        {
            nombre: 'e^x en [0, 2] · todos convergen',
            valores: { 'function-input': 'exp(x)', 'point-a': '0', 'point-b': '2', 'point-count': '6', 'evaluate-x': '1.5' },
        },
    ],
    'punto-flotante': [
        {
            nombre: '0.1 en 32 bits · no tiene representación exacta',
            valores: { 'bits-select': '32', 'decimal-input': '0.1', 'binary-input': '00111101110011001100110011001101' },
        },
        {
            nombre: '−13.625 en 64 bits · fracción binaria exacta',
            valores: { 'bits-select': '64', 'decimal-input': '-13.625', 'binary-input': '1100000000101011010000000000000000000000000000000000000000000000' },
        },
    ],
    biseccion: [
        {
            nombre: 'Polinomio · x³ − x − 2 en [1, 2]',
            valores: { 'function-input': 'x**3 - x - 2', 'point-a': '1', 'point-b': '2', tolerance: '1e-6', 'max-iterations': '50' },
        },
        {
            nombre: 'Trascendente · cos(x) − x en [0, 1]',
            valores: { 'function-input': 'cos(x) - x', 'point-a': '0', 'point-b': '1', tolerance: '1e-8', 'max-iterations': '60' },
        },
    ],
    'falsa-posicion': [
        {
            nombre: 'Clásico de Newton · x³ − 2x − 5 en [2, 3]',
            valores: { 'function-input': 'x**3 - 2*x - 5', 'point-a': '2', 'point-b': '3', tolerance: '1e-8', 'max-iterations': '100' },
        },
        {
            nombre: 'Exponencial · e^x − 3x en [0, 1]',
            valores: { 'function-input': 'exp(x) - 3*x', 'point-a': '0', 'point-b': '1', tolerance: '1e-8', 'max-iterations': '100' },
        },
    ],
    secante: [
        {
            nombre: 'Polinomio · x³ − x − 2 con p₀ = 1, p₁ = 2',
            valores: { 'function-input': 'x**3 - x - 2', 'point-a': '1', 'point-b': '2', tolerance: '1e-8', 'max-iterations': '50' },
        },
        {
            nombre: 'Trascendente · cos(x) − x con p₀ = 0, p₁ = 1',
            valores: { 'function-input': 'cos(x) - x', 'point-a': '0', 'point-b': '1', tolerance: '1e-10', 'max-iterations': '50' },
        },
    ],
    'newton-raphson': [
        {
            nombre: 'Raíz simple · x² − 2 (convergencia cuadrática)',
            valores: { 'function-input': 'x**2 - 2', 'p0-input': '1', tolerance: '1e-12', 'max-iterations': '50' },
        },
        {
            nombre: 'Raíz doble · (x − 1.5)² (Newton se vuelve lineal)',
            valores: { 'function-input': '(x - 1.5)**2', 'p0-input': '1', tolerance: '1e-8', 'max-iterations': '100' },
        },
    ],
    'fractal-newton': [
        {
            nombre: 'z³ − 1 · las tres raíces cúbicas de la unidad (Cayley)',
            valores: { 'function-input': 'z^3 - 1', 'max-iterations': '40', tolerance: '1e-6', relajacion: '1' },
            despues: ['#dibujar-fractal'],
        },
        {
            nombre: 'z³ − 2z + 2 · zonas negras: Newton cae en el ciclo 0 → 1 → 0',
            valores: { 'function-input': 'z^3 - 2*z + 2', 'max-iterations': '60', tolerance: '1e-6', relajacion: '1' },
            despues: ['#dibujar-fractal'],
        },
        {
            nombre: 'z⁵ − 1 · cinco cuencas con simetría rotacional',
            valores: { 'function-input': 'z^5 - 1', 'max-iterations': '40', tolerance: '1e-6', relajacion: '1' },
            despues: ['#dibujar-fractal'],
        },
        {
            nombre: 'z⁸ + 15z⁴ − 16 · ocho raíces',
            valores: { 'function-input': 'z^8 + 15*z^4 - 16', 'max-iterations': '50', tolerance: '1e-6', relajacion: '1' },
            despues: ['#dibujar-fractal'],
        },
        {
            nombre: 'sin(z) · infinitas raíces kπ sobre el eje real',
            valores: { 'function-input': 'sin(z)', 'max-iterations': '40', tolerance: '1e-6', relajacion: '1' },
            despues: ['#dibujar-fractal'],
        },
        {
            nombre: 'z³ − 1 con a = 1.6 · Newton relajado',
            valores: { 'function-input': 'z^3 - 1', 'max-iterations': '80', tolerance: '1e-6', relajacion: '1.6' },
            despues: ['#dibujar-fractal'],
        },
    ],
    'punto-fijo': [
        {
            nombre: 'g(x) = cos(x) en [0, 1] · cumple el teorema',
            valores: { 'function-input': 'cos(x)', 'p0-input': '0.5', 'point-a': '0', 'point-b': '1', tolerance: '1e-8', 'max-iterations': '100' },
        },
        {
            nombre: 'g(x) = (x + 2)^(1/3) en [1, 2] · raíz de x³ − x − 2',
            valores: { 'function-input': '(x + 2)**(1/3)', 'p0-input': '1.5', 'point-a': '1', 'point-b': '2', tolerance: '1e-10', 'max-iterations': '100' },
        },
    ],
    steffensen: [
        {
            nombre: 'g(x) = cos(x) · compáralo con Punto Fijo',
            valores: { 'function-input': 'cos(x)', 'point-x0': '0.5', tolerance: '1e-10', 'max-iterations': '50' },
        },
        {
            nombre: 'g(x) = e^(−x) · punto fijo ≈ 0.5671',
            valores: { 'function-input': 'exp(-x)', 'point-x0': '0.5', tolerance: '1e-10', 'max-iterations': '50' },
        },
    ],
    muller: [
        {
            nombre: 'Raíz real · x³ − x − 2',
            valores: { 'function-input': 'x**3 - x - 2', 'point-p0': '1', 'point-p1': '1.5', 'point-p2': '2', tolerance: '1e-10', 'max-iterations': '50' },
        },
        {
            nombre: 'Trascendente · cos(x) − x con p = 0, 0.5, 1',
            valores: { 'function-input': 'cos(x) - x', 'point-p0': '0', 'point-p1': '0.5', 'point-p2': '1', tolerance: '1e-10', 'max-iterations': '50' },
        },
        {
            nombre: 'Raíz compleja · x² + 2x + 5 (raíces −1 ± 2i) con puntos reales',
            valores: { 'function-input': 'x**2 + 2*x + 5', 'point-p0': '0', 'point-p1': '1', 'point-p2': '2', tolerance: '1e-10', 'max-iterations': '50' },
        },
        {
            nombre: 'Compleja trascendente · eˣ + 1 = 0 (raíz iπ)',
            valores: { 'function-input': 'exp(x) + 1', 'point-p0': '0', 'point-p1': '1', 'point-p2': '2', tolerance: '1e-10', 'max-iterations': '80' },
        },
    ],
    deflacion: [
        {
            nombre: 'Raíces reales · (x − 1)(x − 2)(x − 3)',
            valores: { 'coefficients-input': '1, -6, 11, -6', 'point-p0': '0', 'point-p1': '0.5', 'point-p2': '1', tolerance: '1e-10', 'max-iterations': '100' },
        },
        {
            nombre: 'Reales y complejas · x⁴ − 1',
            valores: { 'coefficients-input': '1, 0, 0, 0, -1', 'point-p0': '0', 'point-p1': '0.5', 'point-p2': '1', tolerance: '1e-10', 'max-iterations': '100' },
        },
    ],
    lagrange: [
        {
            nombre: 'sin(x) en [0, π] con 4 nodos (Lagrange)',
            clic: ['[data-metodo="lagrange"]'],
            valores: { 'function-input': 'sin(x)', 'point-a': '0', 'point-b': '3.141592653589793', 'point-count': '4', 'evaluate-x': '1' },
        },
        {
            nombre: 'Fenómeno de Runge · 1/(1 + 25x²) con 11 nodos',
            clic: ['[data-metodo="diferencias"]'],
            valores: { 'function-input': '1/(1 + 25*x**2)', 'point-a': '-1', 'point-b': '1', 'point-count': '11', 'evaluate-x': '0.9' },
        },
    ],
    hermite: [
        {
            nombre: 'e^x en [0, 1] con 3 nodos (diferencias divididas)',
            clic: ['[data-metodo="diferencias"]'],
            valores: { 'function-input': 'exp(x)', 'point-a': '0', 'point-b': '1', 'point-count': '3', 'evaluate-x': '0.5' },
        },
        {
            nombre: '1/(1 + x²) en [−1, 1] con 3 nodos (forma de Lagrange)',
            clic: ['[data-metodo="lagrange"]'],
            valores: { 'function-input': '1/(1 + x**2)', 'point-a': '-1', 'point-b': '1', 'point-count': '3', 'evaluate-x': '0.5' },
        },
    ],
    richardson: [
        {
            nombre: 'Derivada de e^x en 0 · fórmula centrada (exacta: 1)',
            clic: ['[data-modo="funcion"]', '[data-formula="centrada"]', '[data-criterio="fila"]'],
            valores: { 'function-input': 'exp(x)', 'point-x0': '0', 'step-h': '0.4', tolerance: '1e-10', 'max-rows': '6' },
        },
        {
            nombre: 'Tabla de valores M(h) · derivada de ln(x) en 1 (exacta: 1)',
            clic: ['[data-modo="valores"]', '[data-tipo="consecutivas"]', '[data-criterio="fila"]'],
            valores: { 'm-values': '0.953102, 0.975803, 0.987784, 0.993934', 'exact-value': '1', 'step-h': '0.1', tolerance: '1e-4' },
        },
    ],
    spline: [
        {
            nombre: 'sin(x) en [0, π] con 5 nodos',
            valores: { 'function-input': 'sin(x)', 'point-a': '0', 'point-b': '3.141592653589793', 'point-count': '5', 'evaluate-x': '1' },
        },
        {
            nombre: 'Runge · 1/(1 + 25x²) con 11 nodos (compáralo con Lagrange)',
            valores: { 'function-input': '1/(1 + 25*x**2)', 'point-a': '-1', 'point-b': '1', 'point-count': '11', 'evaluate-x': '0.9' },
        },
    ],
    'trapecio-simpson': [
        {
            nombre: 'Trapecio simple · ∫₀¹ e^x dx (exacta: e − 1)',
            clic: ['[data-grupo="tipo"][data-valor="simple"]', '[data-grupo="regla"][data-valor="trapecio"]'],
            valores: { 'function-input': 'exp(x)', 'point-x0': '0', 'point-xn': '1' },
        },
        {
            nombre: 'Simpson 1/3 compuesto · ∫₀^π sin(x) dx con n = 6 (exacta: 2)',
            clic: ['[data-grupo="tipo"][data-valor="compuesto"]', '[data-grupo="regla"][data-valor="simpson13"]'],
            valores: { 'function-input': 'sin(x)', 'gen-x0': '0', 'gen-xn': '3.141592653589793', 'gen-n': '6' },
            despues: ['#generar-puntos'],
        },
    ],
    romberg: [
        {
            nombre: '∫₀^π sin(x) dx (exacta: 2)',
            valores: { 'function-input': 'sin(x)', 'point-a': '0', 'point-b': '3.141592653589793', tolerance: '1e-10', 'max-iterations': '10' },
        },
        {
            nombre: '∫₀¹ e^(−x²) dx · sin primitiva elemental',
            valores: { 'function-input': 'exp(-x**2)', 'point-a': '0', 'point-b': '1', tolerance: '1e-10', 'max-iterations': '10' },
        },
    ],
    adaptativa: [
        {
            nombre: '∫₀¹ √x dx · subdivide cerca de 0 (exacta: 2/3)',
            valores: { 'function-input': 'sqrt(x)', 'point-a': '0', 'point-b': '1', tolerance: '1e-5', 'max-level': '10' },
        },
        {
            nombre: '∫₀^π sin(x) dx · curva suave (exacta: 2)',
            valores: { 'function-input': 'sin(x)', 'point-a': '0', 'point-b': '3.141592653589793', tolerance: '1e-6', 'max-level': '10' },
        },
    ],
    gauss: [
        {
            nombre: 'Simple, grado 2 · ∫₀¹ x³ dx es exacta (0.25)',
            clic: ['[data-grupo="tipo"][data-valor="simple"]', '[data-grupo="grado"][data-valor="2"]'],
            valores: { 'function-input': 'x**3', 'point-a': '0', 'point-b': '1' },
        },
        {
            nombre: 'Compuesta, grado 3 · ∫₀¹ e^x dx con 4 subintervalos',
            clic: ['[data-grupo="tipo"][data-valor="compuesto"]', '[data-grupo="grado"][data-valor="3"]'],
            valores: { 'function-input': 'exp(x)', 'point-a': '0', 'point-b': '1', subintervalos: '4' },
        },
    ],
    'integracion-multiple': [
        {
            nombre: 'Rectángulo · ∬ xy en [0, 1] × [0, 1] (exacta: 1/4)',
            clic: ['[data-grupo="tipo"][data-valor="intervalos"]'],
            valores: { 'function-input': 'x*y', 'point-a': '0', 'point-b': '1', 'point-c': '0', 'point-d': '1', 'subint-n': '4', 'subint-m': '4' },
        },
        {
            nombre: 'Región entre y = x² y y = x · ∬ (x + y) (exacta: 3/20)',
            clic: ['[data-grupo="tipo"][data-valor="funciones"]'],
            valores: { 'function-input': 'x + y', 'point-a': '0', 'point-b': '1', 'function-f1': 'x**2', 'function-f2': 'x', 'subint-n': '10', 'subint-m': '10' },
        },
    ],
    euler: [
        {
            nombre: "y' = y − t² + 1, y(0) = 0.5 en [0, 2] (Burden)",
            valores: { 'function-input': 'y - t**2 + 1', 'point-t0': '0', 'point-tn': '2', 'no-subintervalos': '10', w0: '0.5' },
        },
        {
            nombre: "y' = y, y(0) = 1 en [0, 1] · aproxima e",
            valores: { 'function-input': 'y', 'point-t0': '0', 'point-tn': '1', 'no-subintervalos': '10', w0: '1' },
        },
    ],
    taylor: [
        {
            nombre: "Orden 2 · y' = y − t² + 1, y(0) = 0.5 (Burden)",
            valores: { 'function-input': 'y - t**2 + 1', 'point-t0': '0', 'point-tn': '2', 'orden-taylor': '2', 'no-subintervalos': '10', w0: '0.5' },
        },
        {
            nombre: "Orden 4 · y' = y, y(0) = 1 · aproxima e",
            valores: { 'function-input': 'y', 'point-t0': '0', 'point-tn': '1', 'orden-taylor': '4', 'no-subintervalos': '10', w0: '1' },
        },
    ],
    'runge-kutta': [
        {
            nombre: "RK4 · y' = y − t² + 1, y(0) = 0.5 en [0, 2]",
            clic: ['[data-grupo="familia"][data-valor="rk"]', '[data-grupo="orden"][data-valor="rk4"]'],
            valores: { 'function-input': 'y - t**2 + 1', 'point-t0': '0', 'point-tn': '2', w0: '0.5', 'no-subintervalos': '10' },
        },
        {
            nombre: 'Fehlberg · mismo problema con paso adaptable (tol = 1e-5)',
            clic: ['[data-grupo="familia"][data-valor="rkf"]', '[data-grupo="criterio"][data-valor="R"]'],
            valores: { 'function-input': 'y - t**2 + 1', 'point-t0': '0', 'point-tn': '2', w0: '0.5', tol: '1e-5', hmax: '0.25', hmin: '0.01' },
        },
    ],
    derivacion: [
        {
            nombre: "Con f(x) · (e^x)' en x₀ = 1 con 5 nodos (exacta: e)",
            clic: ['[data-modo="funcion"]', '[data-metodo="auto"]'],
            valores: { 'function-input': 'exp(x)', 'point-a': '0.8', 'point-b': '1.2', 'point-count': '5', 'point-x0': '1' },
        },
        {
            nombre: "Con tabla · f(x) = ln(x), f'(2) (exacta: 0.5)",
            clic: ['[data-modo="tabla"]', '[data-metodo="auto"]'],
            valores: { 'x-values': '1.8, 1.9, 2.0, 2.1, 2.2', 'fx-values': '0.5877867, 0.6418539, 0.6931472, 0.7419373, 0.7884574', 'exact-value': '0.5', 'point-x0': '2' },
        },
    ],
};

document.addEventListener('DOMContentLoaded', function () {
    function pulsar(selector) {
        document.querySelector(selector)?.click();
    }

    function aplicarCaso(caso) {
        (caso.clic || []).forEach(pulsar);
        Object.entries(caso.valores).forEach(function ([id, valor]) {
            const campo = document.getElementById(id);
            if (!campo) return;
            campo.value = valor;
            // Avisa a la página del cambio (vistas previas, pistas, etc.).
            campo.dispatchEvent(new Event('input', { bubbles: true }));
            campo.dispatchEvent(new Event('change', { bubbles: true }));
        });
        (caso.despues || []).forEach(pulsar);
    }

    document.querySelectorAll('.ejemplos[data-casos]').forEach(function (caja) {
        (CASOS_PRUEBA[caja.dataset.casos] || []).forEach(function (caso) {
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'ejemplos__btn';
            boton.textContent = caso.nombre;
            boton.addEventListener('click', function () { aplicarCaso(caso); });
            caja.appendChild(boton);
        });
    });
});
