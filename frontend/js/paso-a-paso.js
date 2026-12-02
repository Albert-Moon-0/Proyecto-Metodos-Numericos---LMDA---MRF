// Panel "Paso a paso": muestra cada iteración como se haría en el pizarrón.
//
//     c = (a + b) / 2  =  (1 + 2) / 2  =  1.5
//     f(a)·f(c) < 0  →  la raíz está en [a, c], así que b ← c
//
// Cada método arma sus pasos con los datos que ya devuelve el backend y
// llama a PasoAPaso.mostrar(...). Este archivo solo dibuja y navega:
//   - botones ◀ ▶ y selector de iteración (o "ver todas"),
//   - clic en una fila de la tabla -> abre ese paso,
//   - si la página tiene el deslizador de la gráfica (#graph-iter), ambos
//     se mueven juntos.
//
// Uso:
//   const P = PasoAPaso;
//   P.mostrar({
//       formulas: ['c = (a + b) / 2'],
//       pasos: [{ titulo: 'Iteración 1', lineas: [P.calc('c', '(1 + 2) / 2', 1.5), P.decision('...')] }],
//       pasoDeFila: (i) => i,        // opcional: fila i de la tabla -> paso
//   });

(function (global) {
    const SUPERINDICES = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

    // ------------------------------------------------------------ Números

    function real(x, cifras = 7) {
        if (x === null || x === undefined) return '—';
        cifras = Number.isInteger(cifras) && cifras >= 2 && cifras <= 17 ? cifras : 7;
        if (!Number.isFinite(x)) return String(x);
        if (x === 0) return '0';
        const absoluto = Math.abs(x);
        let texto;
        if (absoluto >= 1e-4 && absoluto < 1e7) {
            texto = String(Number(x.toPrecision(cifras)));
        } else {
            const [mantisa, exponente] = x.toExponential(cifras - 3).split('e');
            const exp = String(Number(exponente)).replace(/[-0-9]/g, (c) => SUPERINDICES[c]);
            texto = `${Number(mantisa)}×10${exp}`;
        }
        return texto.replace('-', '−');
    }

    function esComplejo(x) {
        return x !== null && typeof x === 'object' && 're' in x && 'im' in x;
    }

    // Número real o complejo {re, im} como texto.
    function num(x, cifras = 7) {
        if (!esComplejo(x)) return real(x, cifras);
        const escala = Math.max(1, Math.abs(x.re), Math.abs(x.im));
        if (Math.abs(x.im) <= 1e-12 * escala) return real(x.re, cifras);
        const im = real(Math.abs(x.im), cifras);
        const textoIm = im === '1' ? 'i' : `${im}i`;
        if (Math.abs(x.re) <= 1e-12 * escala) return (x.im < 0 ? '−' : '') + textoIm;
        return `${real(x.re, cifras)} ${x.im < 0 ? '−' : '+'} ${textoIm}`;
    }

    // Como num, pero entre paréntesis si es negativo o complejo: 3 − (−2), 2·(1 + i).
    function par(x, cifras = 7) {
        const texto = num(x, cifras);
        return /^−|\s[+−]\s/.test(texto) ? `(${texto})` : texto;
    }

    // ------------------------------------------------------------ Líneas

    const calc = (expresion, sustitucion, valor) => ({ tipo: 'calc', expresion, sustitucion, valor });
    const texto = (contenido) => ({ tipo: 'texto', contenido });
    const decision = (contenido) => ({ tipo: 'decision', contenido });
    const fin = (contenido, exito = true) => ({ tipo: exito ? 'fin' : 'alerta', contenido });

    function crear(etiqueta, clase, contenido) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (contenido !== undefined) nodo.textContent = contenido;
        return nodo;
    }

    function dibujarLinea(linea) {
        if (linea.tipo === 'calc') {
            const fila = crear('div', 'paso-linea paso-linea--calc');
            fila.appendChild(crear('span', 'paso-expr', linea.expresion));
            if (linea.sustitucion) {
                fila.appendChild(crear('span', 'paso-igual', '='));
                fila.appendChild(crear('span', 'paso-sust', linea.sustitucion));
            }
            if (linea.valor !== undefined && linea.valor !== null) {
                fila.appendChild(crear('span', 'paso-igual', '='));
                fila.appendChild(crear('strong', 'paso-valor', typeof linea.valor === 'string' ? linea.valor : num(linea.valor)));
            }
            return fila;
        }
        const iconos = { decision: '→', fin: '✓', alerta: '!' };
        const fila = crear('div', `paso-linea paso-linea--${linea.tipo}`);
        if (iconos[linea.tipo]) fila.appendChild(crear('span', 'paso-icono', iconos[linea.tipo]));
        fila.appendChild(crear('span', null, linea.contenido));
        return fila;
    }

    function dibujarPaso(paso) {
        const tarjeta = crear('article', 'paso-tarjeta');
        tarjeta.appendChild(crear('h3', 'paso-titulo', paso.titulo));
        paso.lineas.filter(Boolean).forEach((linea) => tarjeta.appendChild(dibujarLinea(linea)));
        return tarjeta;
    }

    // ------------------------------------------------------------- Panel

    let panel = null;
    let config = null;
    let actual = 0;
    let verTodas = false;
    let sincronizando = false;

    function asegurarPanel() {
        if (panel) return panel;
        const salida = document.querySelector('.metodo-salida') || document.querySelector('.result-panel')?.parentElement;
        if (!salida) return null;

        panel = crear('section', 'panel panel--pasos');
        panel.setAttribute('aria-labelledby', 'pasos-titulo');
        panel.hidden = true;
        panel.innerHTML = `
            <div class="pasos-encabezado">
                <h2 id="pasos-titulo">Paso a paso</h2>
                <div class="pasos-nav">
                    <button class="btn btn--ghost btn--small" type="button" data-pasos="anterior" aria-label="Paso anterior">◀</button>
                    <select class="pasos-selector" aria-label="Iteración mostrada"></select>
                    <button class="btn btn--ghost btn--small" type="button" data-pasos="siguiente" aria-label="Paso siguiente">▶</button>
                    <label class="pasos-todas"><input type="checkbox" data-pasos="todas"> Ver todas</label>
                </div>
            </div>
            <div class="pasos-formulas"></div>
            <div class="pasos-contenido" aria-live="polite"></div>
            <p class="field-hint">Haz clic en una fila de la tabla para ver cómo se calculó.</p>`;

        // Después de la gráfica si existe; si no, después del resultado.
        const ancla = salida.querySelector('.panel--grafica') || salida.querySelector('.result-panel');
        if (ancla) ancla.after(panel);
        else salida.prepend(panel);

        panel.querySelector('[data-pasos="anterior"]').addEventListener('click', () => ir(actual - 1));
        panel.querySelector('[data-pasos="siguiente"]').addEventListener('click', () => ir(actual + 1));
        panel.querySelector('.pasos-selector').addEventListener('change', (e) => ir(Number(e.target.value)));
        panel.querySelector('[data-pasos="todas"]').addEventListener('change', (e) => {
            verTodas = e.target.checked;
            pintar();
        });

        // Clic en una fila de la tabla de iteraciones.
        document.addEventListener('click', (evento) => {
            if (!config) return;
            const fila = evento.target.closest('#result-table-body tr');
            if (!fila) return;
            const indice = Array.from(fila.parentElement.children).indexOf(fila);
            const paso = config.pasoDeFila ? config.pasoDeFila(indice) : indice;
            if (paso === null || paso === undefined || paso < 0 || paso >= config.pasos.length) return;
            verTodas = false;
            panel.querySelector('[data-pasos="todas"]').checked = false;
            ir(paso, true);
            panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });

        // El deslizador de la gráfica y el panel se mueven juntos.
        document.addEventListener('input', (evento) => {
            if (!config || sincronizando || evento.target.id !== 'graph-iter') return;
            const paso = Number(evento.target.value) - 1;
            if (paso >= 0 && paso < config.pasos.length && !verTodas) ir(paso, false, true);
        });

        return panel;
    }

    function marcarFila() {
        document.querySelectorAll('#result-table-body tr.is-seleccionada')
            .forEach((tr) => tr.classList.remove('is-seleccionada'));
        if (!config || verTodas) return;
        const filas = document.querySelectorAll('#result-table-body tr');
        filas.forEach((tr, i) => {
            const paso = config.pasoDeFila ? config.pasoDeFila(i) : i;
            if (paso === actual) tr.classList.add('is-seleccionada');
        });
    }

    function moverGrafica() {
        const deslizador = document.getElementById('graph-iter');
        if (!deslizador || deslizador.closest('[hidden]')) return;
        const valor = actual + 1;
        if (valor < Number(deslizador.min) || valor > Number(deslizador.max)) return;
        sincronizando = true;
        deslizador.value = String(valor);
        deslizador.dispatchEvent(new Event('input', { bubbles: true }));
        sincronizando = false;
    }

    function pintar() {
        const contenido = panel.querySelector('.pasos-contenido');
        contenido.replaceChildren();
        const total = config.pasos.length;
        if (verTodas) {
            config.pasos.forEach((paso) => contenido.appendChild(dibujarPaso(paso)));
        } else {
            contenido.appendChild(dibujarPaso(config.pasos[actual]));
        }
        panel.querySelector('.pasos-selector').value = String(actual);
        panel.querySelector('.pasos-selector').disabled = verTodas;
        panel.querySelector('[data-pasos="anterior"]').disabled = verTodas || actual === 0;
        panel.querySelector('[data-pasos="siguiente"]').disabled = verTodas || actual === total - 1;
        marcarFila();
    }

    function ir(indice, moverLaGrafica = true, desdeGrafica = false) {
        if (!config) return;
        actual = Math.max(0, Math.min(config.pasos.length - 1, indice));
        pintar();
        if (moverLaGrafica && !desdeGrafica) moverGrafica();
    }

    function mostrar(opciones) {
        if (!asegurarPanel() || !opciones.pasos || opciones.pasos.length === 0) {
            limpiar();
            return;
        }
        config = opciones;
        // Arranca en la misma iteración que muestra la gráfica (si la hay).
        const deslizador = document.getElementById('graph-iter');
        const enGrafica = deslizador && !deslizador.closest('[hidden]') ? Number(deslizador.value) - 1 : 0;
        actual = enGrafica >= 0 && enGrafica < opciones.pasos.length ? enGrafica : 0;

        const formulas = panel.querySelector('.pasos-formulas');
        formulas.replaceChildren();
        (opciones.formulas || []).forEach((formula) => formulas.appendChild(crear('div', 'pasos-formula', formula)));
        formulas.hidden = !(opciones.formulas || []).length;

        const selector = panel.querySelector('.pasos-selector');
        selector.replaceChildren();
        opciones.pasos.forEach((paso, i) => {
            const opcion = crear('option', null, paso.titulo);
            opcion.value = String(i);
            selector.appendChild(opcion);
        });

        // La pista de "clic en una fila" solo aplica si hay tabla de iteraciones enlazada.
        const conTabla = document.getElementById('result-table-body')
            && (!opciones.pasoDeFila || opciones.pasoDeFila(1) !== null);
        panel.querySelector('.field-hint').hidden = !conTabla;

        panel.hidden = false;
        pintar();
    }

    function limpiar() {
        config = null;
        if (panel) panel.hidden = true;
        document.querySelectorAll('#result-table-body tr.is-seleccionada')
            .forEach((tr) => tr.classList.remove('is-seleccionada'));
    }

    // Línea estándar de criterio de paro: "|error| = 0.0004 < tol = 0.001 → se detiene".
    function criterio(etiqueta, error, tolerancia, convergio, esUltima) {
        if (!esUltima) {
            return decision(`${etiqueta} = ${num(error)} ≥ tolerancia = ${num(tolerancia)} → se sigue iterando.`);
        }
        return convergio
            ? fin(`${etiqueta} = ${num(error)} < tolerancia = ${num(tolerancia)} → el método se detiene aquí.`)
            : fin(`Se alcanzó el máximo de iteraciones sin llegar a la tolerancia (${etiqueta} = ${num(error)}).`, false);
    }

    global.PasoAPaso = { mostrar, limpiar, calc, texto, decision, fin, criterio, num, par };
})(typeof window !== 'undefined' ? window : globalThis);
