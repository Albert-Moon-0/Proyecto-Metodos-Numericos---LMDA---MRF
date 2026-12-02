// Lógica de interfaz de la comparativa de métodos para raíces.
// El cálculo se hace en el backend (metodos/comparativa_raices.py, que a su vez
// llama las funciones de cada método, sin reimplementarlas). Aquí se leen los
// inputs, se llama a la API, se pinta la tabla comparativa ordenable y las
// gráficas las dibuja GraficaComparativaRaices (js/graficas/).
// Orden de scripts: api.js -> tablas-y-recursos.js
//                   -> graficas/grafica-comparativa-raices.js -> comparativa-raices.js

document.addEventListener('DOMContentLoaded', function () {
    const { mostrarResultado } = TablasYRecursos;

    const botonComparar = document.getElementById('comparar-metodos');
    const listaMetodos = document.getElementById('metodos-lista');
    const cajaGanadores = document.getElementById('ganadores');
    const tablaHead = document.getElementById('tabla-head');
    const tablaBody = document.getElementById('tabla-body');
    const cajaNoDisponibles = document.getElementById('no-disponibles');

    const estado = { metodos: [], excluidos: [], ultimo: null, orden: { campo: null, asc: true } };

    function valorDe(id) {
        return document.getElementById(id)?.value ?? '';
    }

    // ------------------------------------------------------------- formato

    function numero(valor, digitos) {
        if (valor === null || valor === undefined || !isFinite(valor)) return '—';
        const absoluto = Math.abs(valor);
        if (absoluto !== 0 && (absoluto < 1e-4 || absoluto >= 1e6)) return valor.toExponential(3);
        return Number(valor.toPrecision(digitos ?? 8)).toString();
    }

    function exponencial(valor) {
        if (valor === null || valor === undefined || !isFinite(valor)) return '—';
        if (valor === 0) return '0';
        return valor.toExponential(3);
    }

    // --------------------------------------------- lista de métodos (API)

    async function cargarMetodos() {
        try {
            const respuesta = await fetch('/api/comparativa-raices/metodos');
            const datos = await respuesta.json();
            estado.metodos = datos.metodos || [];
            estado.excluidos = datos.excluidos || [];
            pintarListaMetodos();
        } catch (error) {
            listaMetodos.innerHTML =
                '<p class="sistema-vacio">No se pudo consultar qué métodos están disponibles.</p>';
        }
    }

    function pintarListaMetodos() {
        listaMetodos.innerHTML = '';

        estado.metodos.forEach(function (metodo) {
            const fila = document.createElement('label');
            fila.className = 'metodo-check' + (metodo.disponible ? '' : ' is-no-disponible');

            const caja = document.createElement('input');
            caja.type = 'checkbox';
            caja.value = metodo.clave;
            caja.checked = metodo.disponible;
            caja.disabled = !metodo.disponible;

            const cuerpo = document.createElement('span');
            cuerpo.className = 'metodo-check__cuerpo';
            cuerpo.innerHTML =
                `<span class="metodo-check__nombre">
                    <span class="metodo-check__punto" style="background:${GraficaComparativaRaices.color(metodo.clave)}"></span>
                    ${metodo.nombre}
                 </span>` +
                (metodo.disponible
                    ? `<span class="metodo-check__nota">${metodo.nota}</span>`
                    : `<span class="metodo-check__nota metodo-check__nota--error">${metodo.motivo}</span>`);

            fila.appendChild(caja);
            fila.appendChild(cuerpo);
            listaMetodos.appendChild(fila);
        });

        estado.excluidos.forEach(function (excluido) {
            const aviso = document.createElement('p');
            aviso.className = 'metodo-excluido';
            aviso.innerHTML = `<strong>${excluido.nombre}</strong> no entra en la comparativa: ${excluido.motivo}`;
            listaMetodos.appendChild(aviso);
        });
    }

    function metodosSeleccionados() {
        return Array.from(listaMetodos.querySelectorAll('input[type="checkbox"]:checked'))
            .map(function (caja) { return caja.value; });
    }

    // ---------------------------------------------------- casos de prueba

    const CASOS = [
        {
            nombre: 'Raíz simple · x³ − x − 2',
            funcion: 'x**3 - x - 2', g: '(x + 2)**(1/3)',
            a: '1', b: '2', p0: '1.5', p1: '1.6', p2: '1.7',
            tol: '1e-10', iter: '60',
        },
        {
            nombre: 'Raíz múltiple · (x − 1.5)²  ← Newton se degrada',
            funcion: '(x - 1.5)**2', g: 'x - (x - 1.5)**2',
            a: '1', b: '2.5', p0: '1.1', p1: '1.2', p2: '1.3',
            tol: '1e-10', iter: '80',
        },
        {
            nombre: 'Clásico · cos(x) − x',
            funcion: 'cos(x) - x', g: 'cos(x)',
            a: '0', b: '1', p0: '0.5', p1: '0.7', p2: '0.9',
            tol: '1e-12', iter: '60',
        },
        {
            nombre: 'Casi plana · x³ − 2x − 5',
            funcion: 'x**3 - 2*x - 5', g: '(2*x + 5)**(1/3)',
            a: '2', b: '3', p0: '2', p1: '2.2', p2: '2.4',
            tol: '1e-12', iter: '60',
        },
        {
            nombre: 'Exponencial · e^x − 3x',
            funcion: 'exp(x) - 3*x', g: 'exp(x)/3',
            a: '0', b: '1', p0: '0.5', p1: '0.6', p2: '0.7',
            tol: '1e-12', iter: '60',
        },
    ];

    function aplicarCaso(caso) {
        document.getElementById('function-input').value = caso.funcion;
        document.getElementById('function-g-input').value = caso.g;
        document.getElementById('point-a').value = caso.a;
        document.getElementById('point-b').value = caso.b;
        document.getElementById('p0-input').value = caso.p0;
        document.getElementById('p1-input').value = caso.p1;
        document.getElementById('p2-input').value = caso.p2;
        document.getElementById('tolerance').value = caso.tol;
        document.getElementById('max-iterations').value = caso.iter;
    }

    const cajaCasos = document.getElementById('casos');
    CASOS.forEach(function (caso) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'ejemplos__btn';
        boton.textContent = caso.nombre;
        boton.addEventListener('click', function () { aplicarCaso(caso); });
        cajaCasos.appendChild(boton);
    });

    // --------------------------------------------------------- ganadores

    const PREMIOS = [
        { clave: 'iteraciones', etiqueta: 'Menos iteraciones', campo: 'numIteraciones', formato: numero },
        { clave: 'evaluaciones', etiqueta: 'Menos evaluaciones de f', campo: 'evaluaciones', formato: numero },
        { clave: 'tiempo', etiqueta: 'Más rápido', campo: 'tiempoMs', formato: function (v) { return numero(v, 3) + ' ms'; } },
        { clave: 'precision', etiqueta: 'Mejor residuo |f(x)|', campo: 'residuoFinal', formato: exponencial },
        { clave: 'orden', etiqueta: 'Mayor orden experimental', campo: 'ordenExperimental', formato: function (v) { return numero(v, 3); } },
    ];

    function pintarGanadores(resultado) {
        const porClave = {};
        resultado.resultados.forEach(function (r) { porClave[r.clave] = r; });

        const tarjetas = PREMIOS.map(function (premio) {
            const clave = resultado.ganadores[premio.clave];
            const ganador = clave ? porClave[clave] : null;
            if (!ganador) return '';
            return `<div class="resumen-card" style="border-left:3px solid ${GraficaComparativaRaices.color(clave)}">
                        <p class="resumen-card__etiqueta">${premio.etiqueta}</p>
                        <p class="resumen-card__valor">${ganador.nombre}</p>
                        <p class="resumen-card__pie">${premio.formato(ganador[premio.campo])}</p>
                    </div>`;
        }).filter(Boolean);

        cajaGanadores.innerHTML = tarjetas.join('');
        cajaGanadores.hidden = tarjetas.length === 0;
    }

    // ----------------------------------------------------- tabla ordenable

    const COLUMNAS = [
        { campo: 'nombre', titulo: 'Método', tipo: 'texto' },
        { campo: 'raiz', titulo: 'Raíz', pinta: function (r) { return numero(r.raiz, 12); } },
        { campo: 'convergio', titulo: 'Convergió', pinta: function (r) { return r.convergio ? 'sí' : 'no'; } },
        { campo: 'numIteraciones', titulo: 'Iteraciones', pinta: function (r) { return r.numIteraciones; } },
        { campo: 'evaluaciones', titulo: 'Evaluaciones de f', pinta: function (r) { return r.evaluaciones; } },
        { campo: 'tiempoMs', titulo: 'Tiempo (ms)', pinta: function (r) { return numero(r.tiempoMs, 3); } },
        { campo: 'tiempoPorIteracionMs', titulo: 'ms / iteración', pinta: function (r) { return numero(r.tiempoPorIteracionMs, 3); } },
        { campo: 'errorFinal', titulo: 'Error final', pinta: function (r) { return exponencial(r.errorFinal); } },
        { campo: 'residuoFinal', titulo: '|f(raíz)|', pinta: function (r) { return exponencial(r.residuoFinal); } },
        { campo: 'digitosCorrectos', titulo: 'Dígitos correctos', pinta: function (r) { return numero(r.digitosCorrectos, 3); } },
        {
            campo: 'ordenExperimental', titulo: 'Orden p (exp.)',
            pinta: function (r) {
                if (r.ordenExperimental === null || r.ordenExperimental === undefined) return '—';
                // Con una sola estimación el número es poco confiable: se marca.
                const dudoso = (r.muestrasOrden || 0) < 2;
                return `${numero(r.ordenExperimental, 3)}${dudoso ? ' <span class="dudoso" title="Estimado con una sola pareja de iteraciones: poco confiable">?</span>' : ''}`;
            },
        },
        { campo: 'ordenTeorico', titulo: 'Orden p (teórico)', pinta: function (r) { return numero(r.ordenTeorico, 3); } },
    ];

    function pintarTablaComparativa() {
        const resultado = estado.ultimo;
        if (!resultado) return;

        const filas = resultado.resultados.filter(function (r) { return r.ok; });

        // --- encabezados ---
        tablaHead.innerHTML = '';
        const tr = document.createElement('tr');
        COLUMNAS.forEach(function (columna) {
            const th = document.createElement('th');
            th.textContent = columna.titulo;
            th.className = 'ordenable';
            if (estado.orden.campo === columna.campo) {
                th.classList.add(estado.orden.asc ? 'orden-asc' : 'orden-desc');
            }
            th.addEventListener('click', function () {
                if (estado.orden.campo === columna.campo) estado.orden.asc = !estado.orden.asc;
                else { estado.orden.campo = columna.campo; estado.orden.asc = true; }
                pintarTablaComparativa();
            });
            tr.appendChild(th);
        });
        tablaHead.appendChild(tr);

        // --- orden ---
        const ordenadas = filas.slice();
        if (estado.orden.campo) {
            const campo = estado.orden.campo;
            const signo = estado.orden.asc ? 1 : -1;
            ordenadas.sort(function (a, b) {
                const va = a[campo];
                const vb = b[campo];
                if (va === null || va === undefined) return 1;   // los vacíos, al final
                if (vb === null || vb === undefined) return -1;
                if (typeof va === 'string') return signo * va.localeCompare(vb);
                return signo * (va - vb);
            });
        }

        // --- cuerpo ---
        tablaBody.innerHTML = '';
        const ganadores = new Set(Object.values(resultado.ganadores).filter(Boolean));

        ordenadas.forEach(function (r) {
            const fila = document.createElement('tr');
            if (!r.convergio) fila.classList.add('fila-no-convergio');

            COLUMNAS.forEach(function (columna, indice) {
                const td = document.createElement('td');
                if (indice === 0) {
                    td.className = 'celda-metodo';
                    td.innerHTML =
                        `<span class="metodo-check__punto" style="background:${GraficaComparativaRaices.color(r.clave)}"></span>` +
                        `${r.nombre}${ganadores.has(r.clave) ? ' <span class="medalla" title="Gana en alguna categoría">★</span>' : ''}`;
                } else {
                    td.innerHTML = columna.pinta(r);
                }
                fila.appendChild(td);
            });

            tablaBody.appendChild(fila);
        });

        // --- métodos que no corrieron ---
        const fallidos = resultado.resultados.filter(function (r) { return !r.ok; });
        let pie = fallidos.length
            ? '<p class="subsection__title">No corrieron</p>' + fallidos.map(function (r) {
                return `<p class="metodo-fallido"><strong>${r.nombre}:</strong> ${r.error}</p>`;
            }).join('')
            : '';

        // Newton recibe f'(x) como argumento, así que la comparativa la construye.
        // Si tuvo que usar diferencias finitas en vez del derivador simbólico,
        // conviene decirlo: el conteo de evaluaciones y el error cambian un poco.
        if (resultado.tipoDerivada === 'numerica') {
            pie += '<p class="metodo-fallido">La derivada f\'(x) se calculó por diferencias ' +
                   'finitas (el derivador simbólico no pudo con esta función), así que los ' +
                   'resultados de Newton-Raphson pueden diferir un poco de su propia página.</p>';
        }

        cajaNoDisponibles.innerHTML = pie;
    }

    // ------------------------------------------------------------- datos

    function leerDatos() {
        return {
            funcion: valorDe('function-input'),
            funcionG: valorDe('function-g-input'),
            a: valorDe('point-a'),
            b: valorDe('point-b'),
            p0: valorDe('p0-input'),
            p1: valorDe('p1-input'),
            p2: valorDe('p2-input'),
            tolerancia: valorDe('tolerance'),
            maxIteraciones: valorDe('max-iterations'),
            metodos: metodosSeleccionados(),
        };
    }

    function limpiarSalida() {
        tablaHead.innerHTML = '';
        tablaBody.innerHTML = '';
        cajaNoDisponibles.innerHTML = '';
        cajaGanadores.hidden = true;
    }

    botonComparar?.addEventListener('click', async function () {
        botonComparar.disabled = true;
        try {
            const resultado = await llamarApi('/api/comparativa-raices/comparar', leerDatos());
            estado.ultimo = resultado;
            estado.orden = { campo: null, asc: true };

            mostrarResultado(resultado.mensaje);
            pintarGanadores(resultado);
            pintarTablaComparativa();
            GraficaComparativaRaices.mostrar(resultado);
            Pipeline.ofrecer({ resumen: resultado.mensaje });
        } catch (error) {
            estado.ultimo = null;
            limpiarSalida();
            mostrarResultado(error.message, true);
            GraficaComparativaRaices.limpiar();
        } finally {
            botonComparar.disabled = false;
        }
    });

    cargarMetodos();
});