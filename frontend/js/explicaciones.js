// Explicaciones paso a paso de cada método (para js/paso-a-paso.js).
//
// Cada función recibe la respuesta del backend (y los datos enviados, para la
// tolerancia) y devuelve { formulas, pasos, pasoDeFila? } listo para
// PasoAPaso.mostrar. Los criterios de paro y las decisiones son los mismos que
// aplica el backend en cada método: si cambia el método, cambia esto también.

(function (global) {
    const P = PasoAPaso;
    const n = P.num;
    const p = P.par;
    const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
    const sub = (k) => String(k).replace(/\d/g, (d) => SUB[d]);
    const SUPER = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
    const sup = (k) => String(k).replace(/\d/g, (d) => SUPER[d]);
    const tolDe = (datos) => Number(String(datos?.tolerancia ?? '').replace(',', '.'));
    const ultima = (i, filas) => i === filas.length - 1;
    const real = (x) => (x !== null && typeof x === 'object' ? x.re : x);

    // Decisión de los métodos de intervalo (Bisección y Falsa Posición).
    function decisionIntervalo(fa, fc, c) {
        return fa * fc < 0
            ? P.decision(`f(a)·f(c) = ${p(fa)}·${p(fc)} < 0 → la raíz está en [a, c]: b ← c = ${n(c)}`)
            : P.decision(`f(a)·f(c) = ${p(fa)}·${p(fc)} > 0 → la raíz está en [c, b]: a ← c = ${n(c)}`);
    }

    function biseccion(resultado, datos) {
        const tol = tolDe(datos);
        const filas = resultado.iteraciones;
        return {
            formulas: ['c = (a + b) / 2', 'Error absoluto = (b − a) / 2   (se detiene cuando es menor que la tolerancia)'],
            pasos: filas.map((r, i) => {
                const fin = ultima(i, filas);
                return {
                    titulo: `Iteración ${r.iteracion}`,
                    lineas: [
                        P.texto(`Intervalo [a, b] = [${n(r.a)}, ${n(r.b)}], con f(a) = ${n(r.fa)} y f(b) = ${n(r.fb)}.`),
                        P.calc('c = (a + b) / 2', `(${n(r.a)} + ${p(r.b)}) / 2`, r.c),
                        P.calc('f(c)', `f(${n(r.c)})`, r.fc),
                        P.calc('Error absoluto = (b − a) / 2', `(${n(r.b)} − ${p(r.a)}) / 2`, r.errorAbsoluto),
                        r.errorAproximado !== null && r.errorAproximado !== undefined
                            ? P.calc('Error aproximado = |(cₙ − cₙ₋₁) / cₙ|·100', null, `${n(r.errorAproximado)} %`)
                            : null,
                        r.fc === 0
                            ? P.fin('f(c) = 0: c es exactamente la raíz.')
                            : P.criterio('Error absoluto', r.errorAbsoluto, tol, resultado.convergio, fin),
                        !fin ? decisionIntervalo(r.fa, r.fc, r.c) : null,
                    ],
                };
            }),
        };
    }

    function falsaPosicion(resultado, datos) {
        const tol = tolDe(datos);
        const filas = resultado.iteraciones;
        return {
            formulas: [
                'c = b − f(b)·(b − a) / (f(b) − f(a))   (donde la secante entre (a, f(a)) y (b, f(b)) corta al eje X)',
                'Error relativo = |cₙ − cₙ₋₁| / |cₙ|',
            ],
            pasos: filas.map((r, i) => {
                const fin = ultima(i, filas);
                return {
                    titulo: `Iteración ${r.iteracion}`,
                    lineas: [
                        P.texto(`Intervalo [a, b] = [${n(r.a)}, ${n(r.b)}], con f(a) = ${n(r.fa)} y f(b) = ${n(r.fb)}.`),
                        P.calc('c = b − f(b)·(b − a) / (f(b) − f(a))',
                            `${n(r.b)} − ${p(r.fb)}·(${n(r.b)} − ${p(r.a)}) / (${n(r.fb)} − ${p(r.fa)})`, r.c),
                        P.calc('f(c)', `f(${n(r.c)})`, r.fc),
                        P.calc('Error relativo = |cₙ − cₙ₋₁| / |cₙ|', `${n(r.errorAbsoluto)} / ${n(Math.abs(r.c))}`, r.errorAproximado),
                        r.fc === 0
                            ? P.fin('f(c) = 0: c es exactamente la raíz.')
                            : P.criterio('Error relativo', r.errorAproximado, tol, resultado.convergio, fin),
                        !fin ? decisionIntervalo(r.fa, r.fc, r.c) : null,
                    ],
                };
            }),
        };
    }

    function secante(resultado, datos) {
        const tol = tolDe(datos);
        const filas = resultado.iteraciones;
        return {
            formulas: ['p₂ = p₁ − f(p₁)·(p₁ − p₀) / (f(p₁) − f(p₀))', 'Error = |p₂ − p₁|'],
            pasos: filas.map((r, i) => {
                const fin = ultima(i, filas);
                return {
                    titulo: `Iteración ${r.iteracion}`,
                    lineas: [
                        P.texto(`p₀ = ${n(r.p0)}, f(p₀) = ${n(r.fp0)};  p₁ = ${n(r.p1)}, f(p₁) = ${n(r.fp1)}.`),
                        P.calc('p₂ = p₁ − f(p₁)·(p₁ − p₀) / (f(p₁) − f(p₀))',
                            `${n(r.p1)} − ${p(r.fp1)}·(${n(r.p1)} − ${p(r.p0)}) / (${n(r.fp1)} − ${p(r.fp0)})`, r.p2),
                        P.calc('f(p₂)', `f(${n(r.p2)})`, r.fp2),
                        P.calc('Error = |p₂ − p₁|', `|${n(r.p2)} − ${p(r.p1)}|`, r.error),
                        r.fp2 === 0
                            ? P.fin('f(p₂) = 0: p₂ es exactamente la raíz.')
                            : P.criterio('Error', r.error, tol, resultado.convergio, fin),
                        !fin ? P.decision(`Se recorren los puntos: p₀ ← p₁ = ${n(r.p1)}, p₁ ← p₂ = ${n(r.p2)}.`) : null,
                    ],
                };
            }),
        };
    }

    function newtonRaphson(resultado, datos) {
        const tol = tolDe(datos);
        const filas = resultado.iteraciones;
        const formulas = ['pₙ₊₁ = pₙ − f(pₙ) / f′(pₙ)   (donde la tangente en pₙ corta al eje X)'];
        if (resultado.derivada) formulas.push(`f′(x) = ${resultado.derivada}   (derivada simbólica exacta)`);
        return {
            formulas,
            pasos: filas.map((r, i) => {
                const fin = ultima(i, filas);
                return {
                    titulo: `Iteración ${r.iteracion}`,
                    lineas: [
                        P.calc('f(pₙ)', `f(${n(r.p0)})`, r.fp0),
                        P.calc('f′(pₙ)', `f′(${n(r.p0)})`, r.dfp0),
                        P.calc('pₙ₊₁ = pₙ − f(pₙ) / f′(pₙ)', `${n(r.p0)} − ${p(r.fp0)} / ${p(r.dfp0)}`, r.p1),
                        P.calc('Error absoluto = |pₙ₊₁ − pₙ|', `|${n(r.p1)} − ${p(r.p0)}|`, r.errorAbsoluto),
                        r.fp1 === 0
                            ? P.fin('f(pₙ₊₁) = 0: pₙ₊₁ es exactamente la raíz.')
                            : P.criterio('Error absoluto', r.errorAbsoluto, tol, resultado.convergio, fin),
                        !fin ? P.decision(`pₙ ← pₙ₊₁ = ${n(r.p1)} y se repite.`) : null,
                    ],
                };
            }),
        };
    }

    function puntoFijo(resultado, datos) {
        const tol = tolDe(datos);
        const filas = resultado.iteraciones;
        return {
            formulas: ['pₙ₊₁ = g(pₙ)', 'Error absoluto = |pₙ₊₁ − pₙ|'],
            pasos: filas.map((r, i) => {
                const fin = ultima(i, filas);
                return {
                    titulo: `Iteración ${r.iteracion}`,
                    lineas: [
                        P.calc('pₙ₊₁ = g(pₙ)', `g(${n(r.p0)})`, r.p1),
                        P.calc('Error absoluto = |pₙ₊₁ − pₙ|', `|${n(r.p1)} − ${p(r.p0)}|`, r.errorAbsoluto),
                        P.criterio('Error absoluto', r.errorAbsoluto, tol, resultado.convergio, fin),
                        !fin ? P.decision(`pₙ ← pₙ₊₁ = ${n(r.p1)} y se vuelve a aplicar g.`) : null,
                    ],
                };
            }),
        };
    }

    function steffensen(resultado, datos) {
        const tol = tolDe(datos);
        const filas = resultado.iteraciones;
        return {
            formulas: [
                'x₁ = g(x₀),   x₂ = g(x₁)',
                'x = x₀ − (x₁ − x₀)² / (x₂ − 2x₁ + x₀)   (aceleración Δ² de Aitken)',
                'Error relativo = |x − x₀| / |x|',
            ],
            pasos: filas.map((r, i) => {
                const fin = ultima(i, filas);
                const denominador = r.x2 - 2 * r.x1 + r.x0;
                return {
                    titulo: `Iteración ${r.iteracion}`,
                    lineas: [
                        P.calc('x₁ = g(x₀)', `g(${n(r.x0)})`, r.x1),
                        P.calc('x₂ = g(x₁)', `g(${n(r.x1)})`, r.x2),
                        P.calc('x₂ − 2x₁ + x₀', `${n(r.x2)} − 2·${p(r.x1)} + ${p(r.x0)}`, denominador),
                        P.calc('x = x₀ − (x₁ − x₀)² / (x₂ − 2x₁ + x₀)',
                            `${n(r.x0)} − (${n(r.x1)} − ${p(r.x0)})² / ${p(denominador)}`, r.x),
                        P.calc('Error relativo = |x − x₀| / |x|', `${n(r.errorAbsoluto)} / ${n(Math.abs(r.x))}`, r.errorAproximado),
                        P.criterio('Error relativo', r.errorAproximado, tol, resultado.convergio, fin),
                        !fin ? P.decision(`x₀ ← x = ${n(r.x)}: Steffensen salta directo al valor extrapolado.`) : null,
                    ],
                };
            }),
        };
    }

    function muller(resultado, datos) {
        const tol = tolDe(datos);
        const filas = resultado.iteraciones;
        return {
            formulas: [
                'h₀ = p₁ − p₀,   h₁ = p₂ − p₁,   δ₀ = (f(p₁) − f(p₀)) / h₀,   δ₁ = (f(p₂) − f(p₁)) / h₁',
                'a = (δ₁ − δ₀) / (h₁ + h₀),   b = a·h₁ + δ₁,   c = f(p₂)',
                'p₃ = p₂ − 2c / (b ± √(b² − 4ac))   (signo que da el denominador de mayor tamaño)',
            ],
            pasos: filas.map((r, i) => {
                const fin = ultima(i, filas);
                const disc = real(r.discriminante);
                const complejo = typeof r.discriminante === 'object' || disc < 0;
                return {
                    titulo: `Iteración ${r.iteracion}`,
                    lineas: [
                        P.texto(`p₀ = ${n(r.p0)},  p₁ = ${n(r.p1)},  p₂ = ${n(r.p2)}`),
                        P.calc('h₀ = p₁ − p₀', `${n(r.p1)} − ${p(r.p0)}`, r.h0),
                        P.calc('h₁ = p₂ − p₁', `${n(r.p2)} − ${p(r.p1)}`, r.h1),
                        P.calc('δ₀ = (f(p₁) − f(p₀)) / h₀', `(${n(r.fp1)} − ${p(r.fp0)}) / ${p(r.h0)}`, r.delta0),
                        P.calc('δ₁ = (f(p₂) − f(p₁)) / h₁', `(${n(r.fp2)} − ${p(r.fp1)}) / ${p(r.h1)}`, r.delta1),
                        P.calc('a = (δ₁ − δ₀) / (h₁ + h₀)', `(${n(r.delta1)} − ${p(r.delta0)}) / (${n(r.h1)} + ${p(r.h0)})`, r.a),
                        P.calc('b = a·h₁ + δ₁', `${p(r.a)}·${p(r.h1)} + ${p(r.delta1)}`, r.b),
                        P.calc('c = f(p₂)', `f(${n(r.p2)})`, r.c),
                        P.calc('b² − 4ac', `${p(r.b)}² − 4·${p(r.a)}·${p(r.c)}`, r.discriminante),
                        complejo
                            ? P.texto('El discriminante no es un real positivo: su raíz es compleja y Müller avanza por el plano complejo.')
                            : null,
                        P.calc('p₃ = p₂ − 2c / (b ± √(b² − 4ac))', `${n(r.p2)} − 2·${p(r.c)} / ${p(r.denominador)}`, r.p3),
                        P.calc('Error relativo = |p₃ − p₂| / |p₃|', null, r.errorAproximado),
                        P.criterio('Error relativo', r.errorAproximado, tol, resultado.convergio, fin),
                        !fin ? P.decision('Se recorren los puntos: p₀ ← p₁, p₁ ← p₂, p₂ ← p₃.') : null,
                    ],
                };
            }),
        };
    }

    // ---------------------------------------------------------------- EDO

    function euler(resultado) {
        const h = resultado.h;
        const filas = resultado.iteraciones.filter((r) => r.iteracion > 0);
        return {
            formulas: ['wᵢ₊₁ = wᵢ + h·f(tᵢ, wᵢ)', `h = ${n(h)}`],
            pasoDeFila: (i) => i - 1, // la fila 0 es la condición inicial
            pasos: filas.map((r) => ({
                titulo: `Paso ${r.iteracion}: t = ${n(r.tAnterior)} → ${n(r.t)}`,
                lineas: [
                    P.calc(`f(t${sub(r.iteracion - 1)}, w${sub(r.iteracion - 1)})`, `f(${n(r.tAnterior)}, ${n(r.wAnterior)})`, r.pendiente),
                    P.calc(`w${sub(r.iteracion)} = w${sub(r.iteracion - 1)} + h·f(t${sub(r.iteracion - 1)}, w${sub(r.iteracion - 1)})`,
                        `${n(r.wAnterior)} + ${n(h)}·${p(r.pendiente)}`, r.w),
                    P.texto(`Se avanza en línea recta con la pendiente en el punto de partida: y(${n(r.t)}) ≈ ${n(r.w)}.`),
                ],
            })),
        };
    }

    function factorial(k) {
        let r = 1;
        for (let i = 2; i <= k; i++) r *= i;
        return r;
    }

    const PRIMAS = ['f', 'f′', 'f″', 'f‴'];
    const nombreDerivada = (k) => (k < PRIMAS.length ? PRIMAS[k] : `f${'⁽'}${sup(k)}${'⁾'}`);

    function taylor(resultado) {
        const h = resultado.h;
        const orden = resultado.orden;
        const filas = resultado.iteraciones.filter((r) => r.iteracion > 0);
        const terminosFormula = Array.from({ length: orden }, (_, k) =>
            (k === 0 ? 'h·f' : `(h${sup(k + 1)}/${k + 1}!)·${nombreDerivada(k)}`)).join(' + ');
        const formulas = [`wᵢ₊₁ = wᵢ + ${terminosFormula}   (orden ${orden}, h = ${n(h)})`];
        (resultado.derivadas || []).forEach((texto, k) => {
            if (texto) formulas.push(`${nombreDerivada(k)}(t, y) = ${texto}`);
        });
        if (orden > 1) formulas.push("Las derivadas son totales: f′ = ∂f/∂t + (∂f/∂y)·f, y así sucesivamente.");

        return {
            formulas,
            pasoDeFila: (i) => i - 1,
            pasos: filas.map((r) => ({
                titulo: `Paso ${r.iteracion}: t = ${n(r.tAnterior)} → ${n(r.t)}`,
                lineas: [
                    ...(r.terminos || []).map((termino, k) => {
                        const coeficiente = h ** (k + 1) / factorial(k + 1);
                        const valorDerivada = termino / coeficiente;
                        const etiqueta = k === 0 ? 'h·f(tᵢ, wᵢ)' : `(h${sup(k + 1)}/${k + 1}!)·${nombreDerivada(k)}(tᵢ, wᵢ)`;
                        const sustitucion = k === 0
                            ? `${n(h)}·${p(valorDerivada)}`
                            : `(${n(h)}${sup(k + 1)}/${factorial(k + 1)})·${p(valorDerivada)}`;
                        return P.calc(etiqueta, sustitucion, termino);
                    }),
                    P.calc('wᵢ₊₁ = wᵢ + Σ términos',
                        `${n(r.wAnterior)} + ${(r.terminos || []).map((termino) => p(termino)).join(' + ')}`, r.w),
                ],
            })),
        };
    }

    // ---------------------------------------------------------- Integración

    const REGLAS = {
        trapecio: { pesos: [1, 1], factor: (h) => h / 2, texto: '(h/2)·[f(x₀) + f(x₁)]', etiquetaFactor: 'h/2' },
        simpson13: { pesos: [1, 4, 1], factor: (h) => h / 3, texto: '(h/3)·[f(x₀) + 4f(x₁) + f(x₂)]', etiquetaFactor: 'h/3' },
        simpson38: { pesos: [1, 3, 3, 1], factor: (h) => (3 * h) / 8, texto: '(3h/8)·[f(x₀) + 3f(x₁) + 3f(x₂) + f(x₃)]', etiquetaFactor: '3h/8' },
    };
    const MAX_GRUPOS_DETALLADOS = 40;

    function trapecioSimpson(resultado) {
        const regla = REGLAS[resultado.regla];
        const grupos = resultado.grupos || [];
        if (!regla || grupos.length === 0) return { pasos: [] };

        const pasos = grupos.slice(0, MAX_GRUPOS_DETALLADOS).map((g, i) => ({
            titulo: grupos.length === 1 ? 'Aplicación de la regla' : `Grupo ${i + 1}: [${n(g.a)}, ${n(g.b)}]`,
            lineas: [
                P.calc('h', `(${n(g.b)} − ${p(g.a)}) / ${regla.pesos.length - 1}`, g.h),
                ...g.nodos.map((nodo, j) => P.calc(`f(x${sub(j)})`, `f(${n(nodo.x)})`, nodo.fx)),
                P.calc(`I${grupos.length > 1 ? sub(i + 1) : ''} = ${regla.texto}`,
                    `(${n(regla.factor(g.h))})·[${g.nodos.map((nodo, j) =>
                        (regla.pesos[j] === 1 ? '' : `${regla.pesos[j]}·`) + p(nodo.fx)).join(' + ')}]`,
                    g.valor),
            ],
        }));
        if (grupos.length > 1) {
            const sumandos = grupos.length <= 12 ? grupos.map((g) => p(g.valor)).join(' + ') : `${grupos.length} grupos`;
            pasos.push({
                titulo: 'Suma de todos los grupos',
                lineas: [
                    P.texto('La regla compuesta aplica la regla simple a cada grupo de subintervalos y suma los resultados.'),
                    P.calc('I ≈ I₁ + I₂ + …', sumandos, resultado.aproximacion),
                ],
            });
        }
        return { formulas: [`Regla: ${regla.texto}`], pasos, pasoDeFila: () => null };
    }

    function romberg(resultado, datos) {
        const tol = tolDe(datos);
        const filas = resultado.iteraciones;
        return {
            formulas: [
                'R(k, 0) = trapecio compuesto con 2ᵏ subintervalos:  R(k, 0) = ½·R(k−1, 0) + h·Σ f(puntos nuevos)',
                'R(k, j) = [4ʲ·R(k, j−1) − R(k−1, j−1)] / (4ʲ − 1)   (extrapolación de Richardson)',
                'Error = |R(k, k) − R(k−1, k−1)|',
            ],
            pasos: filas.map((r, i) => {
                const anterior = i > 0 ? filas[i - 1] : null;
                const lineas = [P.texto(`k = ${r.k}: ${r.n} subintervalos de ancho h = ${n(r.h)}.`)];
                if (!anterior) {
                    lineas.push(P.calc('R(0, 0) = (b − a)/2·[f(a) + f(b)]', null, r.r[0]));
                } else {
                    const sumaNuevos = (r.r[0] - anterior.r[0] / 2) / r.h;
                    lineas.push(P.calc(`R(${r.k}, 0) = ½·R(${r.k - 1}, 0) + h·Σ f(nuevos)`,
                        `½·${p(anterior.r[0])} + ${n(r.h)}·${p(sumaNuevos)}`, r.r[0]));
                    for (let j = 1; j <= r.k; j++) {
                        const cuatro = 4 ** j;
                        lineas.push(P.calc(`R(${r.k}, ${j}) = [4${sup(j)}·R(${r.k}, ${j - 1}) − R(${r.k - 1}, ${j - 1})] / (4${sup(j)} − 1)`,
                            `[${cuatro}·${p(r.r[j - 1])} − ${p(anterior.r[j - 1])}] / ${cuatro - 1}`, r.r[j]));
                    }
                    lineas.push(P.calc(`Error = |R(${r.k}, ${r.k}) − R(${r.k - 1}, ${r.k - 1})|`,
                        `|${n(r.r[r.k])} − ${p(anterior.r[r.k - 1])}|`, r.error));
                    lineas.push(P.criterio('Error', r.error, tol, resultado.convergio, ultima(i, filas)));
                }
                return { titulo: `k = ${r.k}`, lineas };
            }),
            pasoDeFila: () => null,
        };
    }

    // El paso a paso es un extra: si una explicación falla, se oculta el panel
    // y el resultado del método se muestra igual (no cae en el catch de la página).
    const explicaciones = {
        biseccion, falsaPosicion, secante, newtonRaphson, puntoFijo, steffensen, muller,
        euler, taylor, trapecioSimpson, romberg,
    };
    global.Explicaciones = Object.fromEntries(Object.entries(explicaciones).map(([nombre, funcion]) => [
        nombre,
        (...argumentos) => {
            try {
                return funcion(...argumentos);
            } catch (error) {
                console.error(`No se pudo armar el paso a paso de ${nombre}:`, error);
                return { pasos: [] };
            }
        },
    ]));
})(typeof window !== 'undefined' ? window : globalThis);
