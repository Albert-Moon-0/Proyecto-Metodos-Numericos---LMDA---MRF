// Fractales de Newton: corre Newton-Raphson desde cada píxel del plano complejo.
//
// El backend (metodos/fractal_newton.py) valida f(z), la deriva con SymPy y
// devuelve f y f' como árboles; aquí se compilan con Complejo.compilar y se
// pinta el plano por bloques de filas (con requestAnimationFrame) para que la
// página no se congele mientras se calcula.
//
// Por cada píxel se guarda a qué raíz llegó y en cuántas iteraciones: con eso
// se arma la leyenda (qué porcentaje del plano es cuenca de cada raíz) y la
// lectura del cursor, sin volver a calcular.

document.addEventListener('DOMContentLoaded', function () {
    const { mostrarResultado } = TablasYRecursos;
    const C = Complejo;

    // Paleta categórica (modo oscuro), en orden fijo: la raíz 1 siempre es azul.
    const PALETA = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
    const RGB = PALETA.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
    const COLOR_OTRA = [120, 130, 145];      // raíz 9 en adelante
    const COLOR_NO_CONVERGE = [10, 13, 18];  // mismo tono que el fondo de la página
    const MAX_RAICES_DESCUBIERTAS = 16;
    const VISTA_INICIAL = { centro: [0, 0], ancho: 4 };

    const el = (id) => document.getElementById(id);
    const marco = el('fractal-marco');
    const lienzo = el('fractal-canvas');
    const capa = el('fractal-capa');
    const ctx = lienzo.getContext('2d');
    const ctxCapa = capa.getContext('2d');
    const botonDibujar = el('dibujar-fractal');
    const progreso = el('fractal-progreso');
    const leyenda = el('fractal-leyenda');
    const deslizador = el('relajacion');

    const estado = {
        f: null, df: null, fTexto: '', dfTexto: '', funcion: '',
        raices: [], conocidas: false,
        centro: [...VISTA_INICIAL.centro], ancho: VISTA_INICIAL.ancho,
        maxIter: 40, tol: 1e-6, a: 1,
        W: 0, H: 0, indices: null, iters: null,
        trabajo: 0, orbita: null, listo: false,
    };

    // ------------------------------------------------------------ Geometría

    function ajustarTamano() {
        const W = Math.max(280, Math.floor(marco.clientWidth));
        const H = Math.round(Math.min(W * 0.72, 600));
        [lienzo, capa].forEach((c) => { c.width = W; c.height = H; });
        marco.style.height = `${H}px`;
        estado.W = W;
        estado.H = H;
    }

    const escala = () => estado.ancho / estado.W;

    function aPlano(px, py) {
        const s = escala();
        return [estado.centro[0] + (px - estado.W / 2) * s, estado.centro[1] - (py - estado.H / 2) * s];
    }

    function aPixel(z) {
        const s = escala();
        return [estado.W / 2 + (z[0] - estado.centro[0]) / s, estado.H / 2 - (z[1] - estado.centro[1]) / s];
    }

    // ---------------------------------------------------------------- Newton

    // Devuelve en cuántas iteraciones convergió (o null) y, si se pide, cada paso.
    function newton(z0, guardarPasos) {
        const { f, df, maxIter, tol, a } = estado;
        let z = z0;
        const pasos = guardarPasos ? [] : null;
        for (let k = 0; k < maxIter; k++) {
            const fz = f(z);
            const dz = df(z);
            const cociente = C.cociente(fz, dz);
            const salto = [a * cociente[0], a * cociente[1]];
            const tamano = Math.hypot(salto[0], salto[1]);
            if (guardarPasos) pasos.push({ n: k, z, fz, dz, salto: tamano });
            if (!Number.isFinite(tamano)) {
                return { convergio: false, k, z, pasos };
            }
            z = [z[0] - salto[0], z[1] - salto[1]];
            if (tamano <= tol * Math.max(1, Math.hypot(z[0], z[1]))) {
                return { convergio: true, k: k + 1, z, pasos };
            }
        }
        return { convergio: false, k: maxIter, z, pasos };
    }

    // Índice de la raíz a la que llegó z (−1 = no converge, −2 = raíz sin color).
    function identificarRaiz(z) {
        const radio = 1e-3 * Math.max(1, Math.hypot(z[0], z[1]));
        for (let i = 0; i < estado.raices.length; i++) {
            const r = estado.raices[i].z;
            if (Math.hypot(z[0] - r[0], z[1] - r[1]) < radio) return i;
        }
        if (!estado.conocidas && estado.raices.length < MAX_RAICES_DESCUBIERTAS) {
            estado.raices.push({ z, texto: C.formatear(z, 4), cuenta: 0 });
            return estado.raices.length - 1;
        }
        return -2;
    }

    // Más brillante cerca de la raíz (pocas iteraciones), más oscuro en las fronteras.
    function colorDe(indice, k) {
        if (indice === -1) return COLOR_NO_CONVERGE;
        const base = indice >= 0 && indice < RGB.length ? RGB[indice] : COLOR_OTRA;
        const brillo = Math.max(0.16, 1 - 0.85 * Math.log(1 + k) / Math.log(1 + estado.maxIter));
        return [base[0] * brillo, base[1] * brillo, base[2] * brillo];
    }

    // --------------------------------------------------------------- Dibujo

    function dibujar() {
        if (!estado.f) return;
        const id = ++estado.trabajo;
        const { W, H } = estado;
        const imagen = ctx.createImageData(W, H);
        const datos = imagen.data;
        estado.indices = new Int16Array(W * H);
        estado.iters = new Uint16Array(W * H);
        estado.listo = false;
        if (!estado.conocidas) estado.raices = [];
        estado.raices.forEach((r) => { r.cuenta = 0; });
        let noConverge = 0;
        let fila = 0;
        const inicio = performance.now();
        progreso.hidden = false;

        function lote() {
            if (id !== estado.trabajo) return; // otro dibujo empezó: se abandona este
            const t = performance.now();
            while (fila < H && performance.now() - t < 28) {
                for (let px = 0; px < W; px++) {
                    const resultado = newton(aPlano(px + 0.5, fila + 0.5), false);
                    const indice = resultado.convergio ? identificarRaiz(resultado.z) : -1;
                    const p = fila * W + px;
                    estado.indices[p] = indice;
                    estado.iters[p] = resultado.k;
                    if (indice >= 0) estado.raices[indice].cuenta++;
                    else if (indice === -1) noConverge++;
                    const color = colorDe(indice, resultado.k);
                    datos[p * 4] = color[0];
                    datos[p * 4 + 1] = color[1];
                    datos[p * 4 + 2] = color[2];
                    datos[p * 4 + 3] = 255;
                }
                fila++;
            }
            ctx.putImageData(imagen, 0, 0);
            progreso.textContent = `Calculando… ${Math.round((fila / H) * 100)} %`;
            if (fila < H) {
                requestAnimationFrame(lote);
            } else {
                terminar(noConverge, performance.now() - inicio);
            }
        }
        requestAnimationFrame(lote);
    }

    function terminar(noConverge, milisegundos) {
        estado.listo = true;
        progreso.hidden = true;
        const total = estado.W * estado.H;
        pintarLeyenda(noConverge / total);
        dibujarCapa();
        const encontradas = estado.raices.filter((r) => r.cuenta > 0).length;
        mostrarResultado(
            `f(z) = ${estado.fTexto}   ·   f′(z) = ${estado.dfTexto}   ·   ` +
            `${encontradas} ${encontradas === 1 ? 'raíz alcanzada' : 'raíces alcanzadas'}, ` +
            `${(noConverge / total * 100).toFixed(1)} % del plano no converge   ·   ` +
            `${(total / 1000).toFixed(0)} mil corridas de Newton en ${(milisegundos / 1000).toFixed(1)} s`
        );
        if (window.Pipeline) {
            Pipeline.ofrecer({ resumen: `${encontradas} raíces alcanzadas, ${(noConverge / total * 100).toFixed(1)} % del plano no converge` });
        }
        actualizarVista();
    }

    function pintarLeyenda(fraccionNoConverge) {
        const total = estado.W * estado.H;
        leyenda.replaceChildren();
        estado.raices.forEach((raiz, i) => {
            if (raiz.cuenta === 0 && !estado.conocidas) return;
            leyenda.appendChild(chip(i < PALETA.length ? PALETA[i] : 'rgb(120,130,145)',
                `z = ${raiz.texto}`, `${(raiz.cuenta / total * 100).toFixed(1)} % del plano`));
        });
        leyenda.appendChild(chip('#0a0d12', 'No converge', `${(fraccionNoConverge * 100).toFixed(1)} %`, true));
    }

    function chip(color, titulo, detalle, conBorde) {
        const item = document.createElement('div');
        item.className = 'fractal-leyenda__item';
        const muestra = document.createElement('span');
        muestra.className = 'fractal-leyenda__muestra' + (conBorde ? ' fractal-leyenda__muestra--borde' : '');
        muestra.style.background = color;
        const texto = document.createElement('span');
        texto.innerHTML = '';
        const fuerte = document.createElement('strong');
        fuerte.textContent = titulo;
        const suave = document.createElement('small');
        suave.textContent = detalle;
        texto.append(fuerte, suave);
        item.append(muestra, texto);
        return item;
    }

    // Ejes, raíces y la trayectoria de Newton del último clic.
    function dibujarCapa() {
        const { W, H } = estado;
        ctxCapa.clearRect(0, 0, W, H);
        ctxCapa.lineWidth = 1;
        ctxCapa.strokeStyle = 'rgba(230, 233, 239, 0.28)';
        const origen = aPixel([0, 0]);
        ctxCapa.beginPath();
        if (origen[1] >= 0 && origen[1] <= H) { ctxCapa.moveTo(0, origen[1]); ctxCapa.lineTo(W, origen[1]); }
        if (origen[0] >= 0 && origen[0] <= W) { ctxCapa.moveTo(origen[0], 0); ctxCapa.lineTo(origen[0], H); }
        ctxCapa.stroke();

        estado.raices.forEach((raiz) => {
            const [x, y] = aPixel(raiz.z);
            ctxCapa.beginPath();
            ctxCapa.arc(x, y, 5, 0, 2 * Math.PI);
            ctxCapa.fillStyle = '#ffffff';
            ctxCapa.fill();
            ctxCapa.lineWidth = 2;
            ctxCapa.strokeStyle = '#0a0d12';
            ctxCapa.stroke();
        });

        const orbita = estado.orbita;
        if (!orbita) return;
        const puntos = orbita.pasos.map((p) => p.z).concat([orbita.z]).map(aPixel);
        ctxCapa.lineWidth = 2;
        ctxCapa.strokeStyle = '#ffffff';
        ctxCapa.beginPath();
        puntos.forEach(([x, y], i) => (i === 0 ? ctxCapa.moveTo(x, y) : ctxCapa.lineTo(x, y)));
        ctxCapa.stroke();
        puntos.forEach(([x, y], i) => {
            ctxCapa.beginPath();
            ctxCapa.arc(x, y, i === 0 ? 6 : 4, 0, 2 * Math.PI);
            ctxCapa.fillStyle = i === 0 ? '#4fd1c5' : '#ffffff';
            ctxCapa.fill();
            ctxCapa.lineWidth = 2;
            ctxCapa.strokeStyle = '#0a0d12';
            ctxCapa.stroke();
        });
        const [x0, y0] = puntos[0];
        ctxCapa.font = '600 13px Inter, system-ui, sans-serif';
        ctxCapa.lineWidth = 4;
        ctxCapa.strokeStyle = '#0a0d12';
        ctxCapa.strokeText('z₀', x0 + 9, y0 - 9);
        ctxCapa.fillStyle = '#ffffff';
        ctxCapa.fillText('z₀', x0 + 9, y0 - 9);
    }

    function actualizarVista() {
        const [reMin, imMax] = aPlano(0, 0);
        const [reMax, imMin] = aPlano(estado.W, estado.H);
        const corto = (v) => Number(v.toPrecision(4)).toString().replace('-', '−');
        el('fractal-vista').textContent =
            `Re ∈ [${corto(reMin)}, ${corto(reMax)}] · Im ∈ [${corto(imMin)}, ${corto(imMax)}]`;
    }

    // ------------------------------------------------------- Trayectoria

    const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
    function formatoSalto(x) {
        if (!Number.isFinite(x)) return '∞';
        if (x === 0) return '0';
        if (x >= 1e-3 && x < 1e5) return String(Number(x.toPrecision(4)));
        const [mantisa, exponente] = x.toExponential(2).split('e');
        return `${mantisa}×10${String(Number(exponente)).replace(/[-0-9]/g, (c) => SUPER[c])}`;
    }

    const TEXTO_ORBITA_VACIA = 'Haz clic en cualquier punto del fractal para ver, iteración por iteración, a qué raíz llega Newton desde ahí.';

    function mostrarOrbita(z0) {
        const resultado = newton(z0, true);
        estado.orbita = resultado;
        dibujarCapa();

        const cuerpo = el('orbita-cuerpo');
        cuerpo.replaceChildren();
        resultado.pasos.slice(0, 60).forEach((p) => {
            const tr = document.createElement('tr');
            [p.n, C.formatear(p.z), C.formatear(p.fz, 4), C.formatear(p.dz, 4), formatoSalto(p.salto)]
                .forEach((valor) => {
                    const td = document.createElement('td');
                    td.textContent = valor;
                    tr.appendChild(td);
                });
            cuerpo.appendChild(tr);
        });

        const vacia = el('orbita-vacia');
        let conclusion;
        if (resultado.convergio) {
            const indice = identificarRaiz(resultado.z);
            const nombre = indice >= 0 ? `la raíz ${indice + 1} (z = ${estado.raices[indice].texto})` : `z = ${C.formatear(resultado.z)}`;
            conclusion = `Desde z₀ = ${C.formatear(z0, 4)}, Newton llega a ${nombre} en ${resultado.k} iteraciones.`;
        } else {
            conclusion = `Desde z₀ = ${C.formatear(z0, 4)}, Newton no converge en ${estado.maxIter} iteraciones ` +
                '(cae en un ciclo, se aleja o encuentra f′(z) = 0).';
        }
        vacia.textContent = conclusion;
        vacia.className = 'orbita-conclusion';
        el('orbita-tabla').hidden = false;
    }

    // --------------------------------------------------------- Interacción

    let programado = null;
    function programarDibujo(espera = 140) {
        clearTimeout(programado);
        programado = setTimeout(() => { actualizarVista(); dibujar(); }, espera);
    }

    lienzo.parentElement.addEventListener('wheel', (evento) => {
        if (!estado.f) return;
        evento.preventDefault();
        const caja = capa.getBoundingClientRect();
        const punto = aPlano(evento.clientX - caja.left, evento.clientY - caja.top);
        const factor = evento.deltaY < 0 ? 1 / 1.3 : 1.3;
        estado.ancho *= factor;
        estado.centro = [punto[0] + (estado.centro[0] - punto[0]) * factor,
            punto[1] + (estado.centro[1] - punto[1]) * factor];
        actualizarVista();
        programarDibujo();
    }, { passive: false });

    let arrastre = null;
    capa.addEventListener('pointerdown', (evento) => {
        arrastre = { x: evento.clientX, y: evento.clientY, movido: false };
        capa.setPointerCapture(evento.pointerId);
    });
    capa.addEventListener('pointermove', (evento) => {
        const caja = capa.getBoundingClientRect();
        const px = evento.clientX - caja.left;
        const py = evento.clientY - caja.top;
        if (arrastre) {
            const dx = evento.clientX - arrastre.x;
            const dy = evento.clientY - arrastre.y;
            if (Math.hypot(dx, dy) > 4) arrastre.movido = true;
            if (arrastre.movido) {
                lienzo.style.transform = capa.style.transform = `translate(${dx}px, ${dy}px)`;
            }
            return;
        }
        leerCursor(px, py);
    });
    capa.addEventListener('pointerup', (evento) => {
        if (!arrastre) return;
        const dx = evento.clientX - arrastre.x;
        const dy = evento.clientY - arrastre.y;
        lienzo.style.transform = capa.style.transform = '';
        if (arrastre.movido) {
            const s = escala();
            estado.centro = [estado.centro[0] - dx * s, estado.centro[1] + dy * s];
            arrastre = null;
            actualizarVista();
            dibujar();
            return;
        }
        arrastre = null;
        if (!estado.f) return;
        const caja = capa.getBoundingClientRect();
        mostrarOrbita(aPlano(evento.clientX - caja.left, evento.clientY - caja.top));
    });
    capa.addEventListener('pointerleave', () => {
        el('fractal-coordenada').textContent = 'Pasa el cursor sobre el plano';
    });

    function leerCursor(px, py) {
        const z = aPlano(px, py);
        let texto = `z₀ = ${C.formatear(z, 4)}`;
        if (estado.listo) {
            const p = Math.floor(py) * estado.W + Math.floor(px);
            const indice = estado.indices[p];
            const k = estado.iters[p];
            if (indice >= 0) texto += `  →  raíz ${indice + 1} en ${k} iteraciones`;
            else if (indice === -1) texto += '  →  no converge';
        }
        el('fractal-coordenada').textContent = texto;
    }

    el('fractal-reiniciar').addEventListener('click', () => {
        estado.centro = [...VISTA_INICIAL.centro];
        estado.ancho = VISTA_INICIAL.ancho;
        estado.orbita = null;
        actualizarVista();
        dibujar();
    });

    el('fractal-png').addEventListener('click', () => {
        const temporal = document.createElement('canvas');
        temporal.width = estado.W;
        temporal.height = estado.H;
        const t = temporal.getContext('2d');
        t.drawImage(lienzo, 0, 0);
        t.drawImage(capa, 0, 0);
        const enlace = document.createElement('a');
        enlace.download = 'fractal-newton.png';
        enlace.href = temporal.toDataURL('image/png');
        enlace.click();
    });

    deslizador.addEventListener('input', () => {
        el('relajacion-valor').textContent = Number(deslizador.value).toFixed(2).replace(/\.?0+$/, '');
    });
    deslizador.addEventListener('change', () => {
        estado.a = Number(deslizador.value);
        estado.orbita = null;
        dibujar();
    });

    let tamanoPrevio = 0;
    new ResizeObserver(() => {
        const ancho = Math.floor(marco.clientWidth);
        if (!ancho || ancho === tamanoPrevio) return;
        tamanoPrevio = ancho;
        ajustarTamano();
        programarDibujo(200);
    }).observe(marco);

    // ------------------------------------------------------------ Datos

    function leerParametros() {
        const maxIter = Number(el('max-iterations').value);
        const tol = Number(el('tolerance').value);
        if (!Number.isInteger(maxIter) || maxIter < 2 || maxIter > 500) {
            throw new Error('Las iteraciones máximas deben ser un entero entre 2 y 500.');
        }
        if (!(tol > 0 && tol < 1)) {
            throw new Error('La tolerancia debe ser un número entre 0 y 1 (por ejemplo 1e-6).');
        }
        return { maxIter, tol, a: Number(deslizador.value) };
    }

    async function preparar() {
        botonDibujar.disabled = true;
        try {
            const parametros = leerParametros();
            const funcion = el('function-input').value;
            const respuesta = await llamarApi('/api/fractal-newton/preparar', { funcion });
            Object.assign(estado, parametros, {
                f: C.compilar(respuesta.f),
                df: C.compilar(respuesta.df),
                fTexto: respuesta.fTexto || funcion,
                dfTexto: respuesta.dfTexto || '',
                raices: (respuesta.raices || []).map((r) => ({ z: [r.re, r.im], texto: r.texto, cuenta: 0 })),
                conocidas: (respuesta.raices || []).length > 0,
                orbita: null,
            });
            if (funcion !== estado.funcion) {
                estado.centro = [...VISTA_INICIAL.centro];
                estado.ancho = VISTA_INICIAL.ancho;
                estado.funcion = funcion;
                el('orbita-tabla').hidden = true;
                el('orbita-vacia').className = 'graph-empty';
                el('orbita-vacia').textContent = TEXTO_ORBITA_VACIA;
            }
            actualizarVista();
            dibujar();
        } catch (error) {
            mostrarResultado(error.message, true);
        } finally {
            botonDibujar.disabled = false;
        }
    }

    botonDibujar.addEventListener('click', preparar);
    ajustarTamano();
    tamanoPrevio = Math.floor(marco.clientWidth);
    preparar(); // la página abre con z³ − 1 ya dibujado
});
