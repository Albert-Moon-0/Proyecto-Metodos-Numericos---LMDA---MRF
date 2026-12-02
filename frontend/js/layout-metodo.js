// Comportamiento común de las páginas con class="page--metodo":
//
//   1. Navegación del módulo: rellena <nav class="modulo-nav" data-modulo="integracion">
//      con los métodos del mismo módulo (edita MODULOS de abajo para agregar uno).
//   2. Herramientas de la gráfica: botones PNG, SVG y pantalla completa en el
//      panel .panel--grafica (si la página tiene #graph-svg).
//   3. Enter dentro de la configuración = clic en "Calcular".
//
// No depende de ningún método. Se carga al final del <body>.

document.addEventListener('DOMContentLoaded', function () {
    // ---------------------------------------------------------------
    // 1. Módulos y sus métodos (archivo HTML -> nombre corto en la pestaña)
    // ---------------------------------------------------------------
    const MODULOS = {
        raices: {
            titulo: 'Raíces de ecuaciones',
            metodos: [
                ['Biseccion.html', 'Bisección'],
                ['FalsaPosicion.html', 'Falsa posición'],
                ['Secante.html', 'Secante'],
                ['NewtonRaphson.html', 'Newton-Raphson'],
                ['PuntoFijo.html', 'Punto fijo'],
                ['Steffensen.html', 'Steffensen'],
                ['Muller.html', 'Müller'],
                ['Deflacion.html', 'Deflación'],
                ['ComparativaRaices.html', 'Comparativa de Métodos'],
                //['FractalNewton.html', 'Fractales de Newton'],
            ],
        },
        interpolacion: {
            titulo: 'Interpolación',
            metodos: [
                ['PolinomioLagrange.html', 'Lagrange'],
                ['InterpolacionHermite.html', 'Hermite'],
                ['SplineCubico.html', 'Spline cúbico'],
                ['ComparativaInterpolacion.html', 'Comparativa de Métodos'],
            ],
        },
        integracion: {
            titulo: 'Integración numérica',
            metodos: [
                ['TrapecioYSimpsons.html', 'Trapecio y Simpsons'],
                ['Romberg.html', 'Romberg'],
                ['CuadraturaAdaptable.html', 'Cuadratura adaptativa'],
                ['CuadraturaGaussiana.html', 'Cuadratura gaussiana'],
                ['IntegracionMultiple.html', 'Integración multiple'],
                ['ComparativaIntegracion.html', 'Comparativa de Métodos'],
            ],
        },
        edo: {
            titulo: 'Ecuaciones diferenciales',
            metodos: [
                ['MetodoEuler.html', 'Euler'],
                ['MetodoTaylor.html', 'Taylor'],
                ['RungeKutta.html', 'Runge-Kutta'],
                ['EdoOrdenN.html', 'Orden N'],
                ['ComparativaEdo.html', 'Comparativa de Métodos'],
            ],
        },
        aproximacion: {
            titulo: 'Aproximación de datos',
            metodos: [
                ['RegresionLineal.html', 'Aproximacion Lineal'],
                ['AproximacionExponencial.html', 'Aproximación Exponencial'],
            ]
        },
    };

    const archivoActual = decodeURIComponent(location.pathname.split('/').pop() || '');

    document.querySelectorAll('.modulo-nav[data-modulo]').forEach((nav) => {
        const modulo = MODULOS[nav.dataset.modulo];
        if (!modulo) {
            return;
        }

        const titulo = document.createElement('span');
        titulo.className = 'modulo-nav__titulo';
        titulo.textContent = modulo.titulo;

        const lista = document.createElement('ul');
        lista.className = 'modulo-nav__lista';

        modulo.metodos.forEach(([archivo, nombre]) => {
            const item = document.createElement('li');
            const enlace = document.createElement('a');
            enlace.className = 'modulo-nav__enlace';
            enlace.href = archivo;
            enlace.textContent = nombre;
            if (archivo.toLowerCase() === archivoActual.toLowerCase()) {
                enlace.setAttribute('aria-current', 'page');
            }
            item.appendChild(enlace);
            lista.appendChild(item);
        });

        nav.setAttribute('aria-label', `Métodos de ${modulo.titulo}`);
        nav.replaceChildren(titulo, lista);

        // La pestaña activa a la vista si la barra tiene scroll horizontal
        nav.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    });

    // ---------------------------------------------------------------
    // 2. Herramientas de la gráfica
    // ---------------------------------------------------------------
    const panelGrafica = document.querySelector('.panel--grafica');
    const svg = document.getElementById('graph-svg');

    function nombreArchivo(extension) {
        const base = (document.querySelector('h1')?.textContent || 'grafica')
            .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return `${base}.${extension}`;
    }

    // Copia del SVG listo para guardar: con fondo oscuro y tamaño fijo
    function svgParaExportar() {
        const caja = svg.viewBox.baseVal;
        const copia = svg.cloneNode(true);
        copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        copia.setAttribute('width', String(caja.width * 2));
        copia.setAttribute('height', String(caja.height * 2));

        const fondo = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        fondo.setAttribute('width', String(caja.width));
        fondo.setAttribute('height', String(caja.height));
        fondo.setAttribute('fill', '#0a0d12');
        copia.insertBefore(fondo, copia.firstChild);

        return { texto: new XMLSerializer().serializeToString(copia), ancho: caja.width * 2, alto: caja.height * 2 };
    }

    function descargar(blob, nombre) {
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombre;
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function hayGrafica() {
        return svg && svg.childElementCount > 0 && svg.viewBox.baseVal.width > 0;
    }

    function boton(texto, titulo, accion) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn--ghost btn--small';
        b.textContent = texto;
        b.title = titulo;
        b.addEventListener('click', () => { if (hayGrafica()) { accion(); } });
        return b;
    }

    if (panelGrafica && svg) {
        const herramientas = document.createElement('div');
        herramientas.className = 'graph-tools';

        herramientas.append(
            boton('PNG', 'Descargar la gráfica como imagen PNG', () => {
                const { texto, ancho, alto } = svgParaExportar();
                const imagen = new Image();
                imagen.onload = () => {
                    const lienzo = document.createElement('canvas');
                    lienzo.width = ancho;
                    lienzo.height = alto;
                    lienzo.getContext('2d').drawImage(imagen, 0, 0, ancho, alto);
                    lienzo.toBlob((blob) => descargar(blob, nombreArchivo('png')), 'image/png');
                };
                imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(texto)}`;
            }),
            boton('SVG', 'Descargar la gráfica como SVG (vectorial)', () => {
                descargar(new Blob([svgParaExportar().texto], { type: 'image/svg+xml' }), nombreArchivo('svg'));
            }),
            boton('⛶', 'Pantalla completa', () => {
                if (document.fullscreenElement) {
                    document.exitFullscreen();
                } else {
                    panelGrafica.requestFullscreen?.();
                }
            }),
        );
        panelGrafica.appendChild(herramientas);
    }

    // ---------------------------------------------------------------
    // 3. Enter en la configuración = Calcular
    // ---------------------------------------------------------------
    document.querySelectorAll('.metodo-config').forEach((config) => {
        config.addEventListener('keydown', (evento) => {
            if (evento.key !== 'Enter' || evento.target.tagName !== 'INPUT' || evento.target.type === 'range') {
                return;
            }
            const calcular = config.querySelector('.btn:not(.btn--ghost):not(.btn--small)');
            if (calcular && !calcular.disabled) {
                evento.preventDefault();
                calcular.click();
            }
        });
    });
});
