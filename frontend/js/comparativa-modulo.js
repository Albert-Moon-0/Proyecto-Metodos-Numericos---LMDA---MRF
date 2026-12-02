// Piezas comunes de las páginas comparativas (integración, EDO, interpolación).
//
// Cada página solo decide qué datos pide y qué columnas/gráficas muestra; aquí
// vive lo repetido: la lista de métodos con su color, las tarjetas de
// "ganadores", las pestañas de gráficas, la tabla ordenable y las conclusiones.
//
// El color de cada método sale de su posición en la lista COMPLETA del
// backend (no de la selección): así un método conserva su color aunque se
// marquen o desmarquen otros.

(function (global) {
    const PALETA = GraficaLineas.PALETA;

    function crear(etiqueta, clase, texto) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (texto !== undefined && texto !== null) nodo.textContent = texto;
        return nodo;
    }

    async function obtener(ruta) {
        const respuesta = await fetch(`${API_BASE_URL}${ruta}`);
        const datos = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) throw new Error(datos.error || 'No se pudo cargar la lista de métodos.');
        return datos;
    }

    // --------------------------------------------------------- Métodos

    function crearSelector(contenedor) {
        const colores = {};
        let metodos = [];

        function pintar(lista, { predeterminado = () => true, nota = (m) => m.nota || m.teorico || '' } = {}) {
            metodos = lista;
            contenedor.replaceChildren();
            lista.forEach((metodo, i) => {
                colores[metodo.clave] = PALETA[i % PALETA.length];
                const fila = crear('label', 'metodo-check');
                const caja = crear('input');
                caja.type = 'checkbox';
                caja.value = metodo.clave;
                caja.checked = predeterminado(metodo);
                const cuerpo = crear('span', 'metodo-check__cuerpo');
                const nombre = crear('span', 'metodo-check__nombre');
                const punto = crear('span', 'metodo-check__punto');
                punto.style.background = colores[metodo.clave];
                nombre.append(punto, document.createTextNode(` ${metodo.nombre}`));
                cuerpo.append(nombre, crear('span', 'metodo-check__nota', nota(metodo)));
                fila.append(caja, cuerpo);
                contenedor.appendChild(fila);
            });
        }

        return {
            pintar,
            color: (clave) => colores[clave] || '#8b96a8',
            nombre: (clave) => metodos.find((m) => m.clave === clave)?.nombre || clave,
            seleccionados: () => Array.from(contenedor.querySelectorAll('input:checked')).map((c) => c.value),
            marcar: (claves) => contenedor.querySelectorAll('input').forEach((c) => { c.checked = claves.includes(c.value); }),
        };
    }

    // ------------------------------------------------------- Ganadores

    // premios: [{ etiqueta, clave (del método), pie }]
    function pintarGanadores(caja, premios, selector) {
        caja.replaceChildren();
        premios.filter((p) => p.clave).forEach((premio) => {
            const tarjeta = crear('div', 'resumen-card');
            tarjeta.style.borderLeft = `3px solid ${selector.color(premio.clave)}`;
            tarjeta.append(
                crear('p', 'resumen-card__etiqueta', premio.etiqueta),
                crear('p', 'resumen-card__valor', selector.nombre(premio.clave)),
                crear('p', 'resumen-card__pie', premio.pie || ''),
            );
            caja.appendChild(tarjeta);
        });
        caja.hidden = caja.children.length === 0;
    }

    // --------------------------------------------------------- Pestañas

    // vistas: [{ clave, titulo, dibujar: () => HTMLElement, nota }]
    function pintarPestanas(cajaTabs, cajaGrafica, cajaNota, vistas) {
        cajaTabs.replaceChildren();
        let activa = vistas[0]?.clave;
        function mostrar(clave) {
            activa = clave;
            cajaTabs.querySelectorAll('button').forEach((b) => {
                const es = b.dataset.vista === clave;
                b.classList.toggle('is-active', es);
                b.setAttribute('aria-selected', String(es));
            });
            const vista = vistas.find((v) => v.clave === clave);
            cajaGrafica.replaceChildren(vista.dibujar());
            cajaNota.textContent = vista.nota || '';
            cajaNota.hidden = !vista.nota;
        }
        vistas.forEach((vista) => {
            const boton = crear('button', 'grafica-tabs__btn', vista.titulo);
            boton.type = 'button';
            boton.dataset.vista = vista.clave;
            boton.setAttribute('role', 'tab');
            boton.addEventListener('click', () => mostrar(vista.clave));
            cajaTabs.appendChild(boton);
        });
        cajaTabs.hidden = vistas.length < 2;
        if (activa) mostrar(activa);
    }

    // ----------------------------------------------------------- Tabla

    // columnas: [{ titulo, valor: (fila) => número|texto, formato?: (v) => texto, mejor?: 'min'|'max' }]
    function pintarTabla(thead, tbody, columnas, filas, selector) {
        let orden = { indice: null, ascendente: true };

        function dibujar() {
            const lista = [...filas];
            if (orden.indice !== null) {
                const columna = columnas[orden.indice];
                lista.sort((a, b) => {
                    const va = columna.valor(a);
                    const vb = columna.valor(b);
                    if (va === null || va === undefined) return 1;
                    if (vb === null || vb === undefined) return -1;
                    const comparacion = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
                    return orden.ascendente ? comparacion : -comparacion;
                });
            }
            // El mejor valor de cada columna se resalta.
            const mejores = columnas.map((columna) => {
                if (!columna.mejor) return null;
                const valores = filas.map(columna.valor).filter((v) => typeof v === 'number' && Number.isFinite(v));
                if (!valores.length) return null;
                return columna.mejor === 'min' ? Math.min(...valores) : Math.max(...valores);
            });
            tbody.replaceChildren();
            lista.forEach((fila) => {
                const tr = crear('tr');
                columnas.forEach((columna, i) => {
                    const valor = columna.valor(fila);
                    const td = crear('td');
                    if (i === 0) {
                        const punto = crear('span', 'metodo-check__punto');
                        punto.style.background = selector.color(fila.clave);
                        td.append(punto, document.createTextNode(` ${valor}`));
                    } else {
                        td.textContent = valor === null || valor === undefined ? '—' : (columna.formato ? columna.formato(valor) : valor);
                    }
                    if (mejores[i] !== null && valor === mejores[i]) td.classList.add('celda-mejor');
                    tr.appendChild(td);
                });
                tbody.appendChild(tr);
            });
        }

        const tr = crear('tr');
        columnas.forEach((columna, i) => {
            const th = crear('th', null, columna.titulo);
            th.title = 'Ordenar';
            th.addEventListener('click', () => {
                orden = { indice: i, ascendente: orden.indice === i ? !orden.ascendente : true };
                dibujar();
            });
            tr.appendChild(th);
        });
        thead.replaceChildren(tr);
        dibujar();
    }

    function pintarConclusiones(caja, textos) {
        caja.replaceChildren();
        textos.filter(Boolean).forEach((texto) => caja.appendChild(crear('li', null, texto)));
        caja.closest('section').hidden = caja.children.length === 0;
    }

    function pintarNoDisponibles(caja, resultados) {
        caja.replaceChildren();
        resultados.filter((r) => !r.disponible).forEach((r) => {
            const aviso = crear('p', 'metodo-excluido');
            aviso.append(crear('strong', null, r.nombre), document.createTextNode(` no se pudo comparar: ${r.motivo}`));
            caja.appendChild(aviso);
        });
    }

    const num = (x, cifras = 4) => (x === null || x === undefined ? '—' : PasoAPaso.num(x, cifras));
    const ms = (x) => (x < 1 ? `${x.toFixed(3)} ms` : `${x.toFixed(2)} ms`);

    global.ComparativaModulo = {
        obtener, crearSelector, pintarGanadores, pintarPestanas, pintarTabla, pintarConclusiones, pintarNoDisponibles, num, ms,
    };
})(typeof window !== 'undefined' ? window : globalThis);
