// Lógica de interfaz del método "EDO de orden n con valor inicial".
// El cálculo se hace en el backend (metodos/edo_orden_n.py). Aquí se leen los
// inputs, se llama a la API, la tabla se dibuja con TablaPasos (js/tabla-pasos.js)
// y las gráficas con GraficaEdoOrdenN (js/graficas/grafica-edo-orden-n.js).
// Orden de scripts: api.js -> tablas-y-recursos.js -> tabla-pasos.js
//                   -> graficas/grafica-edo-orden-n.js -> edo-orden-n.js

document.addEventListener('DOMContentLoaded', function () {
    const { mostrarResultado } = TablasYRecursos;

    const botonCalcular = document.getElementById('calcular-edo-orden-n');
    const contenedorTabla = document.getElementById('steps-sections');
    const filaIniciales = document.getElementById('iniciales-row');
    const pistaFormula = document.getElementById('formula-hint');
    const cajaSistema = document.getElementById('sistema-box');
    const cajaResumen = document.getElementById('resumen');

    const estado = { orden: 1, metodo: 'rk4' };

    // Etiquetas de derivadas con símbolos reales, no comillas sueltas.
    const DERIVADAS = ['y', 'y′', 'y″', 'y‴'];
    const NOMBRES_W = ['w₁ ≈ y', 'w₂ ≈ y′', 'w₃ ≈ y″', 'w₄ ≈ y‴'];
    const ALIAS_ENTRADA = ['y', 'yp', 'ypp', 'yppp'];

    const MAX_FILAS_K = 40;   // la tabla de constantes K se vuelve ilegible si son más

    function valorDe(id) {
        return document.getElementById(id)?.value ?? '';
    }

    // ------------------------------------------------------- configuración

    // Pista: qué se puede escribir dentro de f según el orden elegido.
    function actualizarPista() {
        const m = estado.orden;
        const disponibles = ALIAS_ENTRADA.slice(0, m).join(', ');
        const equivalentes = ALIAS_ENTRADA.slice(0, m)
            .map(function (alias, i) { return `${alias} = u${i + 1} = ${DERIVADAS[i]}`; })
            .join('  ·  ');
        pistaFormula.innerHTML =
            `Despeja la derivada mayor: <strong>${DERIVADAS[m] ?? `y⁽${m}⁾`} = f(t, ${disponibles})</strong>. ` +
            `Dentro de f puedes usar t y ${disponibles} (${equivalentes}). ` +
            `También valen u1…u${m}. Sintaxis de Python: <code>x**2</code>, <code>sin(t)</code>, <code>exp(t)</code>.`;
    }

    // Un campo por condición inicial, generado según el orden.
    function construirIniciales() {
        const previos = Array.from(filaIniciales.querySelectorAll('input'))
            .map(function (input) { return input.value; });

        filaIniciales.innerHTML = '';
        for (let j = 0; j < estado.orden; j++) {
            const campo = document.createElement('div');
            campo.className = 'field';

            const etiqueta = document.createElement('label');
            etiqueta.setAttribute('for', `inicial-${j}`);
            etiqueta.textContent = `${DERIVADAS[j] ?? `y⁽${j}⁾`}(a)`;

            const input = document.createElement('input');
            input.type = 'text';
            input.id = `inicial-${j}`;
            input.placeholder = '0';
            if (previos[j] !== undefined) input.value = previos[j];

            campo.appendChild(etiqueta);
            campo.appendChild(input);
            filaIniciales.appendChild(campo);
        }
    }

    function activarGrupo(grupo, valor) {
        document.querySelectorAll(`.segmented__btn[data-grupo="${grupo}"]`).forEach(function (boton) {
            const activo = boton.dataset.valor === String(valor);
            boton.classList.toggle('is-active', activo);
            boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
        });
    }

    document.querySelectorAll('.segmented__btn').forEach(function (boton) {
        boton.addEventListener('click', function () {
            const grupo = boton.dataset.grupo;
            const valor = boton.dataset.valor;
            activarGrupo(grupo, valor);

            if (grupo === 'orden') {
                estado.orden = Number(valor);
                construirIniciales();
                actualizarPista();
            } else {
                estado.metodo = valor;
            }
        });
    });

    // ------------------------------------------------------------ ejemplos

    const EJEMPLOS = [
        {
            nombre: 'Orden 1 · y′ = y − t² + 1',
            orden: 1, metodo: 'rk4',
            funcion: 'y - t**2 + 1',
            iniciales: ['0.5'], a: '0', b: '2', n: '10',
            exacta: '(t + 1)**2 - 0.5*exp(t)',
        },
        {
            nombre: 'Orden 2 · y″ − 2y′ + 2y = e²ᵗ sen t',
            orden: 2, metodo: 'rk4',
            funcion: 'exp(2*t)*sin(t) + 2*yp - 2*y',
            iniciales: ['-0.4', '-0.6'], a: '0', b: '1', n: '10',
            exacta: '0.2*exp(2*t)*(sin(t) - 2*cos(t))',
        },
        {
            nombre: 'Orden 2 · oscilador amortiguado',
            orden: 2, metodo: 'rk4',
            funcion: '-0.5*yp - 4*y',
            iniciales: ['1', '0'], a: '0', b: '20', n: '400',
            exacta: '',
        },
        {
            nombre: 'Orden 3 · y‴ = 2y″ + y′ − 2y',
            orden: 3, metodo: 'rk4',
            funcion: '2*ypp + yp - 2*y',
            iniciales: ['1', '0', '0'], a: '0', b: '1', n: '20',
            exacta: 'exp(t) + exp(-t)/3 - exp(2*t)/3',
        },
    ];

    function aplicarEjemplo(ejemplo) {
        estado.orden = ejemplo.orden;
        estado.metodo = ejemplo.metodo;
        activarGrupo('orden', ejemplo.orden);
        activarGrupo('metodo', ejemplo.metodo);
        construirIniciales();
        actualizarPista();

        document.getElementById('function-input').value = ejemplo.funcion;
        document.getElementById('point-a').value = ejemplo.a;
        document.getElementById('point-b').value = ejemplo.b;
        document.getElementById('subintervals').value = ejemplo.n;
        document.getElementById('exact-input').value = ejemplo.exacta;
        ejemplo.iniciales.forEach(function (valor, j) {
            const input = document.getElementById(`inicial-${j}`);
            if (input) input.value = valor;
        });
    }

    const contenedorEjemplos = document.getElementById('ejemplos');
    EJEMPLOS.forEach(function (ejemplo) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'ejemplos__btn';
        boton.textContent = ejemplo.nombre;
        boton.addEventListener('click', function () { aplicarEjemplo(ejemplo); });
        contenedorEjemplos.appendChild(boton);
    });

    // --------------------------------------------------------------- datos

    function leerDatos() {
        const iniciales = [];
        for (let j = 0; j < estado.orden; j++) iniciales.push(valorDe(`inicial-${j}`));

        return {
            orden: estado.orden,
            metodo: estado.metodo,
            funcion: valorDe('function-input'),
            a: valorDe('point-a'),
            b: valorDe('point-b'),
            n: valorDe('subintervals'),
            iniciales: iniciales,
            solucionExacta: valorDe('exact-input'),
        };
    }

    // ---------------------------------------------------------- resultados

    function pintarSistema(resultado) {
        const m = resultado.orden;
        const lineas = resultado.sistema || [];
        const cambios = [];
        for (let j = 0; j < m; j++) {
            cambios.push(`u${j + 1}(t) = ${DERIVADAS[j] ?? `y⁽${j}⁾`}(t)`);
        }

        cajaSistema.innerHTML =
            `<div class="sistema-box__col">
                <p class="sistema-box__titulo">Cambio de variable</p>
                ${cambios.map(function (c) { return `<p class="sistema-box__linea">${c}</p>`; }).join('')}
            </div>
            <div class="sistema-box__col">
                <p class="sistema-box__titulo">Sistema de primer orden</p>
                ${lineas.map(function (l) { return `<p class="sistema-box__linea">${l}</p>`; }).join('')}
            </div>
            <div class="sistema-box__col">
                <p class="sistema-box__titulo">Condiciones iniciales</p>
                ${resultado.iteraciones[0].w.map(function (valor, j) {
                    return `<p class="sistema-box__linea">u${j + 1}(${formatoCorto(resultado.a)}) = ${formatoCorto(valor)}</p>`;
                }).join('')}
            </div>`;
    }

    function formatoCorto(valor) {
        if (valor === null || valor === undefined || !isFinite(valor)) return '—';
        const absoluto = Math.abs(valor);
        if (absoluto !== 0 && (absoluto < 1e-4 || absoluto >= 1e6)) return valor.toExponential(3);
        return Number(valor.toPrecision(8)).toString();
    }

    function pintarResumen(resultado) {
        const tarjetas = [
            { etiqueta: 'Método', valor: resultado.metodoNombre, pie: `orden ${resultado.ordenTeorico} · ${resultado.etapas} etapa(s)` },
            { etiqueta: `y(${formatoCorto(resultado.b)})`, valor: formatoCorto(resultado.aproximacion), pie: `n = ${resultado.n} · h = ${formatoCorto(resultado.h)}` },
        ];

        if (resultado.errorFinal !== null && resultado.errorFinal !== undefined) {
            tarjetas.push({
                etiqueta: 'Error en t = b',
                valor: resultado.errorFinal.toExponential(3),
                pie: resultado.tipoReferencia === 'exacta'
                    ? 'contra la solución exacta'
                    : `contra RK-4 con ${resultado.nReferencia} pasos`,
            });
        }
        if (resultado.errorMaximo !== null && resultado.errorMaximo !== undefined) {
            tarjetas.push({
                etiqueta: 'Error máximo',
                valor: resultado.errorMaximo.toExponential(3),
                pie: 'en todo el intervalo',
            });
        }

        const convergencia = resultado.convergencia;
        if (convergencia && convergencia.filas.length) {
            const ordenes = convergencia.filas
                .map(function (fila) { return fila.orden; })
                .filter(function (valor) { return valor !== null && isFinite(valor); });
            if (ordenes.length) {
                tarjetas.push({
                    etiqueta: 'Orden experimental',
                    valor: ordenes[ordenes.length - 1].toFixed(2),
                    pie: `teórico: ${resultado.ordenTeorico}`,
                });
            }
        }

        cajaResumen.innerHTML = tarjetas.map(function (t) {
            return `<div class="resumen-card">
                        <p class="resumen-card__etiqueta">${t.etiqueta}</p>
                        <p class="resumen-card__valor">${t.valor}</p>
                        <p class="resumen-card__pie">${t.pie}</p>
                    </div>`;
        }).join('');
        cajaResumen.hidden = false;
    }

    // ----------------------------------------------------- tabla de pasos

    function seccionAproximaciones(resultado) {
        const m = resultado.orden;
        const conError = resultado.iteraciones.some(function (fila) { return fila.error !== null; });

        const columnas = ['i', 'tᵢ'];
        for (let j = 0; j < m; j++) columnas.push(NOMBRES_W[j] ?? `w${j + 1}`);
        if (conError) {
            columnas.push(resultado.tipoReferencia === 'exacta' ? 'y(tᵢ) exacta' : 'y(tᵢ) referencia');
            columnas.push('Error absoluto');
            columnas.push('Error relativo');
        }

        const filas = resultado.iteraciones.map(function (fila) {
            const celdas = [fila.i, fila.t].concat(fila.w);
            if (conError) celdas.push(fila.referencia, fila.error, fila.errorRelativo);
            return celdas;
        });

        // Se resalta la columna w₁, que es la aproximación de y(t) que se busca.
        const resaltar = filas.map(function (_, indice) { return [indice, 2]; });

        return {
            titulo: resultado.muestreada
                ? 'Aproximaciones (muestreadas: son demasiados pasos para listarlos todos)'
                : 'Aproximaciones por paso',
            columnas: columnas,
            filas: filas,
            resaltar: resaltar,
        };
    }

    function seccionConstantes(resultado) {
        const conK = resultado.iteraciones.filter(function (fila) { return fila.k; });
        if (!conK.length || conK.length > MAX_FILAS_K) return null;

        const m = resultado.orden;
        const etapas = Object.keys(conK[0].k);   // K1, K2, ...

        const columnas = ['Paso i', 'tᵢ (donde arranca el paso)'];
        etapas.forEach(function (etapa) {
            for (let j = 0; j < m; j++) columnas.push(`${etapa},${j + 1}`);
        });

        const filas = conK.map(function (fila) {
            // Las K guardadas en la fila i son las que llevan de t_{i-1} a t_i.
            const celdas = [fila.i - 1, fila.t - resultado.h];
            etapas.forEach(function (etapa) {
                for (let j = 0; j < m; j++) celdas.push(fila.k[etapa][j]);
            });
            return celdas;
        });

        return {
            titulo: `Constantes K de ${resultado.metodoNombre} (cada etapa usa todas las componentes de la anterior)`,
            columnas: columnas,
            filas: filas,
            resaltar: [],
        };
    }

    function seccionConvergencia(resultado) {
        const convergencia = resultado.convergencia;
        if (!convergencia || !convergencia.filas.length) return null;

        const columnas = ['n', 'h', `y(${formatoCorto(resultado.b)}) aprox.`, 'Error final', 'Razón e(h)/e(h/2)', 'Orden experimental p'];
        const filas = convergencia.filas.map(function (fila) {
            return [fila.n, fila.h, fila.aproximacion, fila.error, fila.razon, fila.orden];
        });
        const resaltar = filas.map(function (_, indice) { return [indice, 5]; });

        return {
            titulo: `Convergencia: al partir h, el error debe dividirse ≈ 2^${resultado.ordenTeorico}`,
            columnas: columnas,
            filas: filas,
            resaltar: resaltar,
        };
    }

    function construirSecciones(resultado) {
        return [
            seccionAproximaciones(resultado),
            seccionConstantes(resultado),
            seccionConvergencia(resultado),
        ].filter(Boolean);
    }

    // --------------------------------------------------------------- botón

    botonCalcular?.addEventListener('click', async function () {
        botonCalcular.disabled = true;
        try {
            const resultado = await llamarApi('/api/edo-orden-n/calcular', leerDatos());
            TablaPasos.pintar(contenedorTabla, construirSecciones(resultado));
            mostrarResultado(resultado.mensaje);
            pintarResumen(resultado);
            pintarSistema(resultado);
            GraficaEdoOrdenN.mostrar(resultado);
        } catch (error) {
            contenedorTabla.innerHTML = '';
            cajaResumen.hidden = true;
            cajaSistema.innerHTML = '<p class="sistema-vacio">Aquí aparecerá el sistema al resolver la ecuación.</p>';
            mostrarResultado(error.message, true);
            GraficaEdoOrdenN.limpiar();
        } finally {
            botonCalcular.disabled = false;
        }
    });

    // Estado inicial de la página.
    construirIniciales();
    actualizarPista();
});
