// Aritmética compleja y compilador de funciones f(z) para el navegador.
//
// Un número complejo es un arreglo [re, im]. El backend (fractal_newton.py)
// valida f(z), la deriva con SymPy y manda f y f' como árboles JSON:
//
//   {t: 'n', re, im}       número          {t: 'x'}                 la variable z
//   {t: '+', a: [...]}     suma n-aria     {t: '*', a: [...]}       producto n-ario
//   {t: '^', a, b}         potencia        {t: 'f', f: 'sin', a}    función
//
// `Complejo.compilar(arbol)` convierte el árbol en una función z -> f(z) hecha
// solo de las operaciones de abajo: nunca se evalúa texto como código.

(function (global) {
    function suma(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
    function resta(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
    function producto(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
    function cociente(a, b) {
        const d = b[0] * b[0] + b[1] * b[1];
        return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
    }
    function modulo(a) { return Math.hypot(a[0], a[1]); }

    function exp(a) {
        const e = Math.exp(a[0]);
        return [e * Math.cos(a[1]), e * Math.sin(a[1])];
    }
    function log(a) { return [Math.log(modulo(a)), Math.atan2(a[1], a[0])]; }
    function raiz(a) {
        const r = modulo(a);
        const re = Math.sqrt((r + a[0]) / 2);
        const im = Math.sqrt(Math.max(0, (r - a[0]) / 2));
        return [re, a[1] < 0 ? -im : im];
    }

    // Potencia entera por cuadrados sucesivos: mucho más rápida y exacta que exp(n·log z).
    function potenciaEntera(a, n) {
        let resultado = [1, 0];
        let base = a;
        let k = Math.abs(n);
        while (k > 0) {
            if (k & 1) resultado = producto(resultado, base);
            base = producto(base, base);
            k >>= 1;
        }
        return n < 0 ? cociente([1, 0], resultado) : resultado;
    }
    function potencia(a, b) {
        if (b[1] === 0 && Number.isInteger(b[0]) && Math.abs(b[0]) <= 64) {
            return potenciaEntera(a, b[0]);
        }
        if (a[0] === 0 && a[1] === 0) {
            return b[0] > 0 ? [0, 0] : [NaN, NaN];
        }
        return exp(producto(b, log(a)));
    }

    const I = [0, 1];
    function sin(a) { return [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])]; }
    function cos(a) { return [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])]; }
    function sinh(a) { return [Math.sinh(a[0]) * Math.cos(a[1]), Math.cosh(a[0]) * Math.sin(a[1])]; }
    function cosh(a) { return [Math.cosh(a[0]) * Math.cos(a[1]), Math.sinh(a[0]) * Math.sin(a[1])]; }
    // asin z = −i·ln(iz + √(1 − z²)),  acos z = π/2 − asin z,  atan z = (i/2)·ln((i + z)/(i − z))
    function asin(a) {
        const w = log(suma(producto(I, a), raiz(resta([1, 0], producto(a, a)))));
        return [w[1], -w[0]];
    }
    function acos(a) { const s = asin(a); return [Math.PI / 2 - s[0], -s[1]]; }
    function atan(a) {
        const w = log(cociente(suma(I, a), resta(I, a)));
        return [-w[1] / 2, w[0] / 2];
    }

    const FUNCIONES = {
        sin, cos, sinh, cosh, asin, acos, atan, exp, log,
        tan: (a) => cociente(sin(a), cos(a)),
        tanh: (a) => cociente(sinh(a), cosh(a)),
        abs: (a) => [modulo(a), 0],
    };

    function compilar(nodo) {
        switch (nodo.t) {
            case 'x':
                return (z) => z;
            case 'n': {
                const c = [nodo.re, nodo.im];
                return () => c;
            }
            case '+': {
                const partes = nodo.a.map(compilar);
                return (z) => {
                    let re = 0;
                    let im = 0;
                    for (const parte of partes) {
                        const v = parte(z);
                        re += v[0];
                        im += v[1];
                    }
                    return [re, im];
                };
            }
            case '*': {
                const partes = nodo.a.map(compilar);
                return (z) => {
                    let acumulado = [1, 0];
                    for (const parte of partes) acumulado = producto(acumulado, parte(z));
                    return acumulado;
                };
            }
            case '^': {
                const base = compilar(nodo.a);
                const e = nodo.b;
                if (e.t === 'n' && e.im === 0 && Number.isInteger(e.re) && Math.abs(e.re) <= 64) {
                    const n = e.re;
                    return (z) => potenciaEntera(base(z), n);
                }
                const exponente = compilar(e);
                return (z) => potencia(base(z), exponente(z));
            }
            case 'f': {
                const funcion = FUNCIONES[nodo.f];
                if (!funcion) throw new Error(`Función no soportada en el plano complejo: ${nodo.f}`);
                const argumento = compilar(nodo.a);
                return (z) => funcion(argumento(z));
            }
            default:
                throw new Error('Árbol de función inválido.');
        }
    }

    function formatear(z, decimales = 6) {
        const limpiar = (v) => Number(v.toFixed(decimales)).toString().replace('-', '−');
        const re = z[0];
        const im = z[1];
        const escala = Math.max(1, Math.abs(re), Math.abs(im));
        if (Math.abs(im) <= 1e-12 * escala) return limpiar(re);
        const textoIm = limpiar(Math.abs(im)) === '1' ? 'i' : `${limpiar(Math.abs(im))}i`;
        if (Math.abs(re) <= 1e-12 * escala) return (im < 0 ? '−' : '') + textoIm;
        return `${limpiar(re)} ${im < 0 ? '−' : '+'} ${textoIm}`;
    }

    global.Complejo = {
        suma, resta, producto, cociente, modulo, exp, log, raiz, potencia, potenciaEntera,
        ...FUNCIONES, compilar, formatear,
    };
})(typeof window !== 'undefined' ? window : globalThis);
