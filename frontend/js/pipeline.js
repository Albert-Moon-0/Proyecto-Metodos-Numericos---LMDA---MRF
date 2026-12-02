// Pipelines entre métodos: usar el resultado de un método como dato de entrada de otro.
//
// Ejemplo: Bisección encuentra x ≈ 0.739 en 27 iteraciones; con un clic se abre
// Newton-Raphson con p₀ = 0.739, se calcula solo, y arriba aparece:
//     ↪ Viene de Bisección: x ≈ 0.7390851 tras 27 iteraciones
//       Aquí: x ≈ 0.739085133215 en 2 iteraciones
//
// Flujo:
//   1. La página de origen, tras calcular, llama
//        Pipeline.ofrecer({ resumen, opciones })
//      (las opciones de cada método están en js/pipelines.js). Se dibuja el
//      panel "Continuar con otro método".
//   2. Al elegir una opción se guarda en sessionStorage y se navega al destino.
//   3. La página destino (que también carga este archivo) encuentra el envío,
//      llena sus campos igual que los casos de prueba, pulsa "Calcular" y
//      muestra el aviso de procedencia. Cuando ese método termina y llama a
//      Pipeline.ofrecer, el aviso agrega su propio resultado para compararlos.

(function (global) {
    const CLAVE = 'metodos-numericos:pipeline';
    let panel = null;
    let aviso = null;
    let llegada = null;
    let resumenActual = '';

    function crear(etiqueta, clase, texto) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (texto !== undefined && texto !== null) nodo.textContent = texto;
        return nodo;
    }

    const archivoActual = () => decodeURIComponent(location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const tituloPagina = () => document.querySelector('h1')?.textContent.trim() || document.title;
    const salida = () => document.querySelector('.metodo-salida') || document.querySelector('.result-panel')?.parentElement;

    // ------------------------------------------------------------ Origen

    function enviar(opcion) {
        sessionStorage.setItem(CLAVE, JSON.stringify({
            ...opcion,
            origen: { titulo: tituloPagina(), archivo: archivoActual(), resumen: resumenActual },
        }));
        location.href = opcion.destino;
    }

    function ofrecer({ resumen = '', opciones = [] } = {}) {
        resumenActual = resumen;
        if (llegada) completarAviso(resumen);
        const contenedor = salida();
        if (!contenedor || !opciones.length) {
            limpiar();
            return;
        }
        if (!panel) {
            panel = crear('section', 'panel panel--pipeline');
            panel.setAttribute('aria-labelledby', 'pipeline-titulo');
            contenedor.appendChild(panel);
        }
        const titulo = crear('h2', null, 'Continuar con otro método');
        titulo.id = 'pipeline-titulo';
        const lista = crear('div', 'pipeline-opciones');
        opciones.forEach((opcion) => {
            const boton = crear('button', 'pipeline-opcion');
            boton.type = 'button';
            boton.append(
                crear('span', 'pipeline-opcion__titulo', `${opcion.titulo} →`),
                crear('span', 'pipeline-opcion__porque', opcion.porque),
            );
            boton.addEventListener('click', () => enviar(opcion));
            lista.appendChild(boton);
        });
        panel.replaceChildren(
            titulo,
            crear('p', 'field-hint', `El resultado de aquí (${resumen}) se usa como dato de entrada del siguiente método.`),
            lista,
        );
        panel.hidden = false;
    }

    function limpiar() {
        if (panel) panel.hidden = true;
    }

    // ----------------------------------------------------------- Destino

    function aplicar(envio) {
        (envio.clic || []).forEach((selector) => document.querySelector(selector)?.click());
        Object.entries(envio.valores || {}).forEach(([id, valor]) => {
            const campo = document.getElementById(id);
            if (!campo) return;
            campo.value = valor;
            campo.dispatchEvent(new Event('input', { bubbles: true }));
            campo.dispatchEvent(new Event('change', { bubbles: true }));
        });
        (envio.despues || []).forEach((selector) => document.querySelector(selector)?.click());
    }

    function mostrarAviso(envio) {
        const contenedor = salida();
        if (!contenedor) return;
        aviso = crear('div', 'pipeline-aviso');
        aviso.setAttribute('role', 'status');
        const origen = crear('p', 'pipeline-aviso__origen');
        origen.append(
            crear('span', 'pipeline-aviso__icono', '↪'),
            document.createTextNode(` Viene de ${envio.origen.titulo}: `),
            crear('strong', null, envio.origen.resumen || 'su resultado'),
        );
        const porque = crear('p', 'pipeline-aviso__porque', envio.porque);
        const volver = crear('button', 'btn btn--ghost btn--small', `← Volver a ${envio.origen.titulo}`);
        volver.type = 'button';
        volver.addEventListener('click', () => history.back());
        aviso.append(origen, porque, crear('p', 'pipeline-aviso__aqui'), volver);
        contenedor.prepend(aviso);
    }

    function completarAviso(resumen) {
        const aqui = aviso?.querySelector('.pipeline-aviso__aqui');
        if (!aqui || !resumen) return;
        aqui.replaceChildren(crear('span', 'pipeline-aviso__icono', '✓'), document.createTextNode(` Aquí: `), crear('strong', null, resumen));
    }

    // Espera a que la página termine de armar sus controles (algunas cargan
    // la lista de métodos con una petición) antes de llenar y calcular.
    function cuandoEsteLista(listo, tope = 4000) {
        return new Promise((resolver) => {
            const inicio = Date.now();
            (function revisar() {
                if (listo() || Date.now() - inicio > tope) resolver();
                else setTimeout(revisar, 100);
            })();
        });
    }

    async function recibir() {
        const crudo = sessionStorage.getItem(CLAVE);
        if (!crudo) return;
        let envio;
        try {
            envio = JSON.parse(crudo);
        } catch {
            sessionStorage.removeItem(CLAVE);
            return;
        }
        if ((envio.destino || '').toLowerCase() !== archivoActual()) return;
        sessionStorage.removeItem(CLAVE);
        llegada = envio;

        const lista = document.getElementById('metodos-lista');
        await cuandoEsteLista(() => !lista || lista.querySelector('input'));
        mostrarAviso(envio);
        aplicar(envio);
        const boton = document.querySelector(envio.boton
            || 'button[id^="calcular"], #comparar-metodos, #dibujar-fractal');
        setTimeout(() => boton?.click(), 250);
    }

    window.addEventListener('load', () => setTimeout(recibir, 150));

    global.Pipeline = { ofrecer, limpiar };
})(typeof window !== 'undefined' ? window : globalThis);
