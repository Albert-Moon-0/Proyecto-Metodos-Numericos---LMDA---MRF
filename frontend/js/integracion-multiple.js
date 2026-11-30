// Interfaz de la integración múltiple (integral doble con trapecio compuesto).
// El cálculo se hace en el backend (metodos/integracion_multiple.py); aquí se
// elige cómo está delimitada la región (intervalos o funciones), se leen los
// campos que corresponden, se llama a la API y se muestra el resultado.
// Las utilidades compartidas viven en tablas-y-recursos.js — cárgalo antes.
//
// Gráfica: el backend manda la superficie ya evaluada (resultado.grafica) y
// aquí solo se arma la escena; el dibujo es de grafica-3d.js (cárgalo antes).

document.addEventListener('DOMContentLoaded', function () {
    const { mostrarResultado } = TablasYRecursos;

    const estado = { tipo: 'intervalos' };

    const PISTAS = {
        intervalos: 'Rectángulo [a, b] × [c, d]:   I = ∫ₐᵇ [ ∫ f(x, y) dy ] dx,   con y entre c y d.',
        funciones: 'Región entre curvas:   I = ∫ₐᵇ [ ∫ f(x, y) dy ] dx,   con y entre f₁(x) y f₂(x).',
    };

    const AYUDA_GRAFICA = 'Arrastra para girar · rueda para acercar · clic en la leyenda para ocultar capas.';

    const botonesTipo = Array.from(document.querySelectorAll('.segmented__btn[data-grupo="tipo"]'));
    const botonCalcular = document.getElementById('calcular-integracion-multiple');
    const pista = document.getElementById('formula-hint');

    const camposIntervalos = ['campo-c', 'campo-d'].map((id) => document.getElementById(id));
    const camposFunciones = ['campo-f1', 'campo-f2'].map((id) => document.getElementById(id));

    const contenedorGrafica = document.getElementById('grafica-integracion-multiple');
    const notaGrafica = document.getElementById('grafica-nota');
    const botonVista = document.getElementById('grafica-vista');

    const valorDe = (id) => document.getElementById(id)?.value ?? '';

    // -----------------------------------------------------------------------
    // Gráfica
    // -----------------------------------------------------------------------

    function limpiarGrafica(nota = '') {
        Grafica3D.limpiar(contenedorGrafica);
        if (notaGrafica) notaGrafica.textContent = nota;
    }

    // Borde de la malla (renglón i = y, columna j = x), recorrido en orden y
    // cerrado: abajo → derecha → arriba → izquierda.
    function perimetro(malla) {
        const ultimaFila = malla.z.length - 1;
        const ultimaColumna = malla.z[0].length - 1;
        const indices = [];

        for (let j = 0; j <= ultimaColumna; j++) indices.push([0, j]);
        for (let i = 1; i <= ultimaFila; i++) indices.push([i, ultimaColumna]);
        for (let j = ultimaColumna - 1; j >= 0; j--) indices.push([ultimaFila, j]);
        for (let i = ultimaFila - 1; i >= 0; i--) indices.push([i, 0]);

        const tomar = (matriz) => indices.map(([i, j]) => matriz[i][j]);
        return { x: tomar(malla.x), y: tomar(malla.y), z: tomar(malla.z) };
    }

    // z = 0 donde la región existe (hay y), hueco donde no.
    const pisoDe = (y) => (y === null ? null : 0);

    function construirEscena({ grafica, n, m }) {
        const { superficie, nodos } = grafica;
        const borde = perimetro(superficie);
        const pisoBorde = borde.y.map(pisoDe);

        const capas = [
            {
                tipo: 'superficie', rol: 'superficie', nombre: 'f(x, y)',
                x: superficie.x, y: superficie.y, z: superficie.z,
                degradado: true, malla: true, opacidad: 0.95,
            },
            {
                // Paredes verticales del sólido: del piso (z = 0) a f en el borde.
                tipo: 'superficie', rol: 'paredes', nombre: 'Volumen bajo f',
                x: [borde.x, borde.x], y: [borde.y, borde.y], z: [pisoBorde, borde.z],
                opacidad: 0.28, hover: false,
            },
            {
                tipo: 'superficie', rol: 'base', nombre: 'Región R',
                x: superficie.x, y: superficie.y, z: superficie.y.map((fila) => fila.map(pisoDe)),
                opacidad: 0.45, hover: false,
            },
            {
                tipo: 'lineas', rol: 'contorno', nombre: 'Frontera de R',
                x: borde.x, y: borde.y, z: pisoBorde,
                hover: false,
            },
        ];

        if (nodos) {
            capas.push({
                tipo: 'puntos', rol: 'nodos', nombre: `Nodos del trapecio (${(n + 1) * (m + 1)})`,
                x: nodos.x, y: nodos.y, z: nodos.z,
                tamano: 3,
            });
        }

        return {
            ejes: { x: 'x', y: 'y', z: 'f(x, y)' },
            archivo: 'integral-doble',
            capas,
        };
    }

    function mostrarGrafica(resultado) {
        if (!resultado.grafica) {
            limpiarGrafica('No fue posible generar la gráfica para esta función.');
            return;
        }

        try {
            Grafica3D.dibujar(contenedorGrafica, construirEscena(resultado));
            const sinNodos = resultado.grafica.nodos
                ? ''
                : ` Los ${resultado.evaluaciones} nodos no se dibujan: son demasiados para verse.`;
            notaGrafica.textContent = AYUDA_GRAFICA + sinNodos;
        } catch (error) {
            limpiarGrafica(`No se pudo dibujar la gráfica: ${error.message}`);
        }
    }

    botonVista?.addEventListener('click', () => Grafica3D.restablecerVista(contenedorGrafica));

    // -----------------------------------------------------------------------
    // Configuración y cálculo
    // -----------------------------------------------------------------------

    function actualizarVista() {
        camposIntervalos.forEach((campo) => { campo.hidden = estado.tipo !== 'intervalos'; });
        camposFunciones.forEach((campo) => { campo.hidden = estado.tipo !== 'funciones'; });
        pista.textContent = PISTAS[estado.tipo];
        mostrarResultado('');
        limpiarGrafica();
    }

    botonesTipo.forEach((boton) => {
        boton.addEventListener('click', () => {
            estado.tipo = boton.dataset.valor;

            botonesTipo.forEach((otro) => {
                const activo = otro === boton;
                otro.classList.toggle('is-active', activo);
                otro.setAttribute('aria-pressed', String(activo));
            });

            actualizarVista();
        });
    });

    // Solo se envían los campos del tipo elegido: c y d con intervalos,
    // f1 y f2 con funciones.
    function leerDatosIntegracionMultiple() {
        const datos = {
            tipo: estado.tipo,
            funcion: valorDe('function-input'),
            a: valorDe('point-a'),
            b: valorDe('point-b'),
            n: valorDe('subint-n'),
            m: valorDe('subint-m'),
        };

        if (estado.tipo === 'intervalos') {
            datos.c = valorDe('point-c');
            datos.d = valorDe('point-d');
        } else {
            datos.f1 = valorDe('function-f1');
            datos.f2 = valorDe('function-f2');
        }

        return datos;
    }

    botonCalcular?.addEventListener('click', async function () {
        botonCalcular.disabled = true;
        try {
            const resultado = await llamarApi('/api/integracion_multiple/calcular', leerDatosIntegracionMultiple());
            mostrarResultado(resultado.mensaje);
            mostrarGrafica(resultado);
        } catch (error) {
            mostrarResultado(error.message, true);
            limpiarGrafica();
        } finally {
            botonCalcular.disabled = false;
        }
    });

    actualizarVista();
});