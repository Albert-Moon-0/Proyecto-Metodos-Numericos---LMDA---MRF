// Gráfica 3D genérica, rotable con el mouse (arrastrar = girar, rueda = zoom).
//
// Toda la dependencia de la librería de dibujo (Plotly) vive en ESTE archivo.
// Los métodos solo arman una "escena" con capas neutrales y llaman a
// Grafica3D.dibujar(); no saben qué librería la dibuja. Para cambiar de
// librería (Three.js, ECharts GL, ...) se reescribe solo este archivo,
// respetando el mismo formato de escena.
//
// Formato de la escena:
// {
//   ejes:    { x: 'x', y: 'y', z: 'f(x, y)' },
//   archivo: 'integral-doble',            // nombre del PNG descargable (opcional)
//   capas: [
//     { tipo: 'superficie', rol, nombre, x, y, z, opacidad, degradado, malla, hover },  // x, y, z: matrices
//     { tipo: 'puntos',     rol, nombre, x, y, z, tamano },                             // listas
//     { tipo: 'lineas',     rol, nombre, x, y, z, grosor },                             // listas (null corta la línea)
//   ]
// }
//
// `rol` elige el color desde CSS: la capa con rol 'paredes' usa --g3d-paredes
// del contenedor (ver el bloque .grafica-3d en styles.css). Con degradado se
// usa además --g3d-<rol>-alto para los valores altos de z.
//
// Requiere Plotly cargado antes que este archivo.

const Grafica3D = (function () {
    'use strict';

    const CAMARA_INICIAL = {
        eye: { x: 1.55, y: -1.55, z: 1.05 },
        center: { x: 0, y: 0, z: -0.1 },
        up: { x: 0, y: 0, z: 1 },
    };

    // Solo se usan si el CSS no define la variable --g3d-<rol>.
    const COLORES_RESPALDO = {
        texto: '#cbd5e1',
        rejilla: 'rgba(148, 163, 184, 0.18)',
        superficie: '#2563eb',
        'superficie-alto': '#22d3ee',
        base: '#64748b',
        paredes: '#8b5cf6',
        contorno: '#e2e8f0',
        nodos: '#f472b6',
    };

    function leerTema(contenedor) {
        const estilo = getComputedStyle(contenedor);
        return {
            color: (rol) => estilo.getPropertyValue(`--g3d-${rol}`).trim()
                || COLORES_RESPALDO[rol]
                || COLORES_RESPALDO.texto,
            fuente: estilo.fontFamily || 'Inter, sans-serif',
        };
    }

    const HOVER_XYZ = 'x = %{x:.4g}<br>y = %{y:.4g}<br>z = %{z:.4g}<extra>%{fullData.name}</extra>';

    // Un traductor por tipo de capa. Un tipo nuevo = una entrada nueva aquí.
    const TRAZOS = {
        superficie(capa, tema) {
            const bajo = tema.color(capa.rol);
            const alto = capa.degradado ? tema.color(`${capa.rol}-alto`) : bajo;
            const lineaMalla = { show: true, color: 'rgba(255, 255, 255, 0.12)', width: 1 };
            return {
                type: 'surface',
                x: capa.x,
                y: capa.y,
                z: capa.z,
                colorscale: [[0, bajo], [1, alto]],
                showscale: false,
                opacity: capa.opacidad ?? 1,
                lighting: { ambient: 0.65, diffuse: 0.55, specular: 0.15, roughness: 0.6 },
                contours: capa.malla ? { x: lineaMalla, y: lineaMalla } : undefined,
            };
        },

        puntos(capa, tema) {
            return {
                type: 'scatter3d',
                mode: 'markers',
                x: capa.x,
                y: capa.y,
                z: capa.z,
                marker: { size: capa.tamano ?? 3, color: tema.color(capa.rol), opacity: 0.95 },
            };
        },

        lineas(capa, tema) {
            return {
                type: 'scatter3d',
                mode: 'lines',
                x: capa.x,
                y: capa.y,
                z: capa.z,
                connectgaps: false,
                line: { width: capa.grosor ?? 4, color: tema.color(capa.rol) },
            };
        },
    };

    function crearTrazo(capa, tema) {
        const traducir = TRAZOS[capa.tipo];
        if (!traducir) {
            throw new Error(`Tipo de capa desconocido: "${capa.tipo}".`);
        }
        return {
            name: capa.nombre,
            showlegend: Boolean(capa.nombre),
            hovertemplate: capa.hover === false ? undefined : HOVER_XYZ,
            hoverinfo: capa.hover === false ? 'skip' : undefined,
            ...traducir(capa, tema),
        };
    }

    function crearLayout(escena, tema) {
        const texto = tema.color('texto');
        const rejilla = tema.color('rejilla');
        const ejes = escena.ejes ?? { x: 'x', y: 'y', z: 'z' };

        const eje = (titulo) => ({
            title: { text: titulo, font: { color: texto } },
            color: texto,
            gridcolor: rejilla,
            zerolinecolor: rejilla,
            showbackground: false,
            tickfont: { size: 10 },
        });

        return {
            // Mientras no cambie, Plotly conserva la rotación/zoom del usuario
            // al volver a calcular.
            uirevision: 'grafica-3d',
            paper_bgcolor: 'rgba(0, 0, 0, 0)',
            margin: { l: 0, r: 0, t: 0, b: 0 },
            font: { family: tema.fuente, color: texto, size: 12 },
            showlegend: true,
            legend: { orientation: 'h', x: 0, y: 1, bgcolor: 'rgba(0, 0, 0, 0)' },
            hoverlabel: { font: { family: tema.fuente } },
            scene: {
                xaxis: eje(ejes.x),
                yaxis: eje(ejes.y),
                zaxis: eje(ejes.z),
                aspectmode: escena.proporcion ?? 'cube',
                dragmode: 'turntable',
                camera: CAMARA_INICIAL,
            },
        };
    }

    function crearConfig(escena) {
        return {
            responsive: true,
            displaylogo: false,
            scrollZoom: true,
            modeBarButtonsToRemove: ['resetCameraLastSave3d', 'hoverClosest3d'],
            toImageButtonOptions: { format: 'png', filename: escena.archivo ?? 'grafica-3d', scale: 2 },
        };
    }

    function limpiar(contenedor) {
        if (!contenedor) return;
        if (window.Plotly) window.Plotly.purge(contenedor);
        contenedor.replaceChildren(); // vacío => el CSS muestra el mensaje data-vacio
    }

    function dibujar(contenedor, escena) {
        if (!contenedor) return;
        if (!window.Plotly) {
            throw new Error('No se cargó la librería de gráficas (Plotly).');
        }
        const tema = leerTema(contenedor);
        const trazos = escena.capas.map((capa) => crearTrazo(capa, tema));
        window.Plotly.react(contenedor, trazos, crearLayout(escena, tema), crearConfig(escena));
    }

    function restablecerVista(contenedor) {
        if (window.Plotly && contenedor?.data) {
            window.Plotly.relayout(contenedor, { 'scene.camera': CAMARA_INICIAL });
        }
    }

    return { dibujar, limpiar, restablecerVista };
})();
