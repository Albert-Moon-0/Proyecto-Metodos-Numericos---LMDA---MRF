// Mapa del proyecto: el grafo de graphify resumido por archivo (backend: metodos/mapa_proyecto.py).
//
// Se dibuja con Cytoscape (js/vendor, sin internet). El color es la capa del
// proyecto (páginas, interfaz, métodos, núcleo común, pruebas...), el tamaño la
// cantidad de funciones y clases del archivo y el grosor de cada línea cuántas
// relaciones hay entre los dos archivos.

document.addEventListener('DOMContentLoaded', async function () {
    const el = (id) => document.getElementById(id);
    const PALETA = GraficaLineas.PALETA;

    function crear(etiqueta, clase, texto) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (texto !== undefined && texto !== null) nodo.textContent = texto;
        return nodo;
    }

    let datos;
    try {
        const respuesta = await fetch(`${API_BASE_URL}/api/mapa/proyecto`);
        datos = await respuesta.json();
        if (!respuesta.ok) throw new Error(datos.error || 'No se pudo cargar el mapa del proyecto.');
    } catch (error) {
        el('error-message').textContent = error.message;
        return;
    }

    const colorArea = Object.fromEntries(datos.areas.map((area, i) => [area, PALETA[i % PALETA.length]]));
    const porId = Object.fromEntries(datos.archivos.map((a) => [a.id, a]));
    const vecinos = {};
    datos.aristas.forEach((e) => {
        (vecinos[e.origen] ||= []).push({ archivo: e.destino, peso: e.peso, relaciones: e.relaciones });
        (vecinos[e.destino] ||= []).push({ archivo: e.origen, peso: e.peso, relaciones: e.relaciones });
    });

    // ---------------------------------------------------------- Resumen
    const resumen = el('mapa-resumen');
    [
        ['Archivos', datos.resumen.archivos, 'con código, páginas o documentación'],
        ['Funciones, clases y conceptos', datos.resumen.simbolos, 'nodos del grafo de graphify'],
        ['Relaciones', datos.resumen.relaciones, 'imports, llamadas y referencias'],
        ['Comunidades', datos.resumen.comunidades, 'grupos que detectó graphify'],
    ].forEach(([etiqueta, valor, pie]) => {
        const tarjeta = crear('div', 'resumen-card');
        tarjeta.append(crear('p', 'resumen-card__etiqueta', etiqueta), crear('p', 'resumen-card__valor', String(valor)),
            crear('p', 'resumen-card__pie', pie));
        resumen.appendChild(tarjeta);
    });
    resumen.hidden = false;

    // ------------------------------------------------------------ Grafo
    const cy = cytoscape({
        container: el('mapa-lienzo'),
        elements: [
            ...datos.archivos.map((a) => ({ data: { id: a.id, nombre: a.nombre, area: a.area, tamano: 14 + 5 * Math.sqrt(a.simbolos) } })),
            ...datos.aristas.map((e, i) => ({ data: { id: `e${i}`, source: e.origen, target: e.destino, ancho: 1 + Math.log2(e.peso) } })),
        ],
        style: [
            {
                selector: 'node',
                style: {
                    'background-color': (n) => colorArea[n.data('area')],
                    width: 'data(tamano)', height: 'data(tamano)',
                    label: 'data(nombre)', color: '#8b96a8', 'font-size': 9, 'font-family': 'Inter, system-ui, sans-serif',
                    'text-valign': 'bottom', 'text-margin-y': 3,
                    'border-width': 2, 'border-color': '#12161f',
                },
            },
            {
                selector: 'edge',
                style: { width: 'data(ancho)', 'line-color': 'rgba(148, 163, 184, 0.22)', 'curve-style': 'haystack' },
            },
            { selector: '.atenuado', style: { opacity: 0.12 } },
            { selector: 'node.resaltado', style: { color: '#e6e9ef', 'font-size': 11, 'z-index': 10 } },
            { selector: 'edge.resaltado', style: { 'line-color': 'rgba(230, 233, 239, 0.65)', 'z-index': 9 } },
            { selector: 'node:selected', style: { 'border-color': '#e6e9ef', 'border-width': 3 } },
            { selector: '.oculto', style: { display: 'none' } },
        ],
        wheelSensitivity: 0.25,
        minZoom: 0.2,
        maxZoom: 3,
    });

    function organizar() {
        cy.layout({
            name: 'cose', animate: false, randomize: true, idealEdgeLength: 70, nodeRepulsion: 9000,
            edgeElasticity: 80, gravity: 0.35, numIter: 1500, componentSpacing: 60, padding: 20,
        }).run();
        cy.fit(undefined, 24);
    }
    organizar();
    el('mapa-reorganizar').addEventListener('click', organizar);

    // ----------------------------------------------------------- Detalle
    const detalle = el('mapa-detalle');

    function nombresRelaciones(relaciones) {
        const NOMBRES = { imports: 'importa', imports_from: 'importa', calls: 'llama', references: 'referencia', uses: 'usa',
            implements: 'implementa', contains: 'contiene', conceptually_related_to: 'relacionado', rationale_for: 'documenta' };
        return Object.entries(relaciones).map(([k, v]) => `${NOMBRES[k] || k.replace(/_/g, ' ')} ×${v}`).join(', ');
    }

    function seleccionar(id) {
        const archivo = porId[id];
        if (!archivo) return;
        cy.elements().removeClass('resaltado atenuado');
        const nodo = cy.getElementById(id);
        const vecindario = nodo.closedNeighborhood();
        cy.elements().not(vecindario).addClass('atenuado');
        vecindario.addClass('resaltado');
        cy.nodes().unselect();
        nodo.select();

        const encabezado = crear('div', 'mapa-detalle__encabezado');
        const punto = crear('span', 'metodo-check__punto');
        punto.style.background = colorArea[archivo.area];
        encabezado.append(punto, crear('strong', null, archivo.nombre));
        const ruta = crear('p', 'mapa-detalle__ruta', archivo.id);
        const datosArchivo = crear('p', 'field-hint',
            `${archivo.area} · ${archivo.simbolos} funciones/clases · ${archivo.conexiones} relaciones con otros archivos`);

        const titulo = crear('h3', 'mapa-detalle__titulo', 'Se conecta con');
        const lista = crear('ul', 'mapa-detalle__lista');
        (vecinos[id] || []).sort((a, b) => b.peso - a.peso).slice(0, 14).forEach((v) => {
            const item = crear('li');
            const boton = crear('button', 'mapa-enlace', porId[v.archivo]?.nombre || v.archivo);
            boton.type = 'button';
            boton.addEventListener('click', () => seleccionar(v.archivo));
            item.append(boton, crear('span', 'mapa-detalle__nota', ` ${nombresRelaciones(v.relaciones)}`));
            lista.appendChild(item);
        });

        const tituloSimbolos = crear('h3', 'mapa-detalle__titulo', 'Funciones y clases principales');
        const simbolos = crear('ul', 'mapa-detalle__lista mapa-detalle__lista--codigo');
        archivo.principales.slice(0, 12).forEach((s) => {
            simbolos.appendChild(crear('li', null, `${s.nombre}${s.linea ? `  ·  ${s.linea}` : ''}`));
        });

        detalle.replaceChildren(crear('h2', null, 'Detalle'), encabezado, ruta, datosArchivo);
        if (lista.children.length) detalle.append(titulo, lista);
        if (simbolos.children.length) detalle.append(tituloSimbolos, simbolos);
    }

    cy.on('tap', 'node', (evento) => seleccionar(evento.target.id()));
    cy.on('tap', (evento) => {
        if (evento.target === cy) cy.elements().removeClass('resaltado atenuado');
    });

    // ----------------------------------------------------------- Leyenda
    const ocultas = new Set();
    const leyenda = el('mapa-leyenda');
    datos.areas.filter((area) => datos.archivos.some((a) => a.area === area)).forEach((area) => {
        const boton = crear('button', 'mapa-leyenda__item');
        boton.type = 'button';
        boton.setAttribute('aria-pressed', 'true');
        const muestra = crear('span', 'mapa-leyenda__muestra');
        muestra.style.background = colorArea[area];
        const cuantos = datos.archivos.filter((a) => a.area === area).length;
        boton.append(muestra, document.createTextNode(`${area} (${cuantos})`));
        boton.addEventListener('click', () => {
            if (ocultas.has(area)) ocultas.delete(area);
            else ocultas.add(area);
            boton.setAttribute('aria-pressed', String(!ocultas.has(area)));
            cy.nodes().forEach((n) => n.toggleClass('oculto', ocultas.has(n.data('area'))));
        });
        leyenda.appendChild(boton);
    });

    // ---------------------------------------------------------- Búsqueda
    el('mapa-buscar').addEventListener('input', (evento) => {
        const texto = evento.target.value.trim().toLowerCase();
        cy.elements().removeClass('resaltado atenuado');
        if (texto.length < 2) return;
        const coinciden = datos.archivos.filter((a) => a.id.toLowerCase().includes(texto)
            || a.principales.some((s) => s.nombre.toLowerCase().includes(texto)));
        if (!coinciden.length) return;
        if (coinciden.length === 1) {
            seleccionar(coinciden[0].id);
            return;
        }
        const nodos = cy.collection(coinciden.map((a) => cy.getElementById(a.id)));
        cy.elements().not(nodos).addClass('atenuado');
        nodos.addClass('resaltado');
    });

    // ------------------------------------------------- Piezas centrales
    const dioses = el('mapa-dioses');
    datos.nodosDios.forEach((d) => {
        const item = crear('li');
        const boton = crear('button', 'mapa-enlace', d.nombre);
        boton.type = 'button';
        boton.addEventListener('click', () => {
            seleccionar(d.archivo);
            el('mapa-lienzo').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        item.append(boton, crear('span', 'mapa-detalle__nota', ` ${porId[d.archivo]?.nombre || d.archivo} · ${d.conexiones} conexiones`));
        dioses.appendChild(item);
    });

    el('mapa-pie').textContent = `Grafo generado por graphify${datos.resumen.commit ? ` desde el commit ${datos.resumen.commit}` : ''}. `
        + 'Para actualizarlo después de cambiar el código: graphify update .';
});
