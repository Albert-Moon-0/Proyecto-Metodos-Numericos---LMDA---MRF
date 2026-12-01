// Intro y micro-interacciones del menú principal (GSAP).
//
// Secuencia completa (primera visita de la sesión):
//   1. La gráfica aparece centrada en pantalla y dibuja su trazo de izquierda a
//      derecha; cada punto se revela cuando el trazo pasa por él.
//   2. La gráfica viaja a su lugar en el hero (técnica FLIP con transform:
//      se mide el destino, se coloca en el centro y se anima de vuelta a 0).
//   3. Título, métricas, barra de búsqueda, módulos y pie entran en cascada.
//   4. En reposo, la curva tiene un movimiento sutil continuo.
//
// Al volver desde un método (sessionStorage) se hace una versión corta: el trazo
// se redibuja en su sitio y el contenido aparece rápido.
// Con prefers-reduced-motion no hay intro ni animación continua.
// Solo se animan transform y opacity, que el navegador compone en la GPU.

document.addEventListener('DOMContentLoaded', function () {
    const raiz = document.documentElement;
    const CLAVE = 'mn:intro-vista';
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tipo = raiz.classList.contains('intro-completa') ? 'completa'
        : raiz.classList.contains('intro-corta') ? 'corta' : null;

    function quitarClaseIntro() {
        raiz.classList.remove('intro-completa', 'intro-corta');
    }

    function marcarVista() {
        try { sessionStorage.setItem(CLAVE, '1'); } catch (e) { /* sin storage: se repetirá la intro */ }
    }

    // Foco de luz de las tarjetas: no depende de GSAP.
    if (!reducido) {
        document.getElementById('modules')?.addEventListener('pointermove', function (evento) {
            const tarjeta = evento.target.closest('.method-card');
            if (!tarjeta) return;
            const caja = tarjeta.getBoundingClientRect();
            tarjeta.style.setProperty('--mx', `${evento.clientX - caja.left}px`);
            tarjeta.style.setProperty('--my', `${evento.clientY - caja.top}px`);
        });
    }

    const gsap = window.gsap;
    if (!gsap || reducido) {
        // Sin GSAP (p. ej. sin internet) o con movimiento reducido: todo visible y quieto.
        quitarClaseIntro();
        marcarVista();
        return;
    }

    const svg = document.querySelector('.hero__curve');
    const trazo = svg.querySelector('.curva__trazo');
    const brillo = svg.querySelector('.curva__brillo');
    const puntos = Array.from(svg.querySelectorAll('.curva__punto'));
    const ejes = svg.querySelectorAll('.curva__eje');
    const largo = trazo.getTotalLength();

    const enCascada = [
        ...document.querySelectorAll('.hero__kicker, .hero h1, .hero__intro'),
        ...document.querySelectorAll('.stat-box'),
        document.querySelector('.section__toolbar'),
        ...document.querySelectorAll('.module'),
        document.querySelector('.footer'),
    ].filter(Boolean);

    // Estado inicial (GSAP toma el control y ya no hace falta la clase).
    gsap.set(enCascada, { autoAlpha: 0, y: tipo === 'completa' ? 28 : 12 });
    gsap.set(trazo, { strokeDasharray: largo, strokeDashoffset: largo });
    gsap.set(puntos, { scale: 0, transformOrigin: '50% 50%' });
    quitarClaseIntro();

    const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: function () {
            gsap.set(enCascada, { clearProps: 'transform,opacity,visibility' });
            gsap.set(svg, { clearProps: 'transform' });
            svg.classList.remove('is-intro');
            marcarVista();
            animarReposo();
        },
    });

    if (tipo === 'completa') {
        // --- 1. Gráfica centrada en pantalla ------------------------------------
        const destino = svg.getBoundingClientRect();
        // Más grande en el centro, pero nunca más chica que en su lugar final (móvil).
        const escala = Math.max(1, Math.min(1.7, (window.innerWidth * 0.75) / destino.width, (window.innerHeight * 0.6) / destino.height));
        svg.classList.add('is-intro');
        gsap.set(svg, {
            x: window.innerWidth / 2 - (destino.left + destino.width / 2),
            y: window.innerHeight / 2 - (destino.top + destino.height / 2),
            scale: escala,
            transformOrigin: '50% 50%',
            autoAlpha: 0,
        });
        gsap.set(ejes, { autoAlpha: 0 });

        const DIBUJO = 1.1;
        tl.to(svg, { autoAlpha: 1, duration: 0.3, ease: 'power1.out' })
            .to(ejes, { autoAlpha: 1, duration: 0.35, stagger: 0.08 }, '<0.05')
            .addLabel('dibujo', '-=0.2')
            .to(trazo, { strokeDashoffset: 0, duration: DIBUJO, ease: 'power2.inOut' }, 'dibujo');

        // Cada punto aparece cuando el trazo llega a su x (el trazo avanza de 10 a 230).
        puntos.forEach(function (punto) {
            const avance = (Number(punto.getAttribute('cx')) - 10) / 220;
            tl.to(punto, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, `dibujo+=${(avance * DIBUJO * 0.9).toFixed(2)}`);
        });

        // --- 2. Viaje a su lugar en el hero ---------------------------------------
        tl.to(svg, { x: 0, y: 0, scale: 1, duration: 0.85, ease: 'power3.inOut' }, 'dibujo+=' + (DIBUJO + 0.1))
        // --- 3. Contenido en cascada, empezando mientras la gráfica llega ----------
            .to(enCascada, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.05 }, '-=0.5');
    } else {
        // Versión corta: la curva se redibuja en su sitio y el contenido aparece rápido.
        tl.to(trazo, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.out' })
            .to(puntos, { scale: 1, duration: 0.35, stagger: 0.08, ease: 'back.out(3)' }, '<0.2')
            .to(enCascada, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.025 }, 0);
    }

    // Los contadores del hero suben desde 0 cuando aparecen.
    const totales = {
        'stat-modulos': document.querySelectorAll('.module').length,
        'stat-metodos': document.querySelectorAll('.method-card').length,
    };
    Object.entries(totales).forEach(function ([id, total]) {
        const nodo = document.getElementById(id);
        if (!nodo) return;
        const contador = { valor: 0 };
        tl.to(contador, {
            valor: total,
            duration: tipo === 'completa' ? 1.1 : 0.5,
            ease: 'power2.out',
            onUpdate: function () { nodo.textContent = String(Math.round(contador.valor)).padStart(2, '0'); },
        }, tipo === 'completa' ? '<0.15' : 0);
    });

    // --- 4. Movimiento sutil en reposo -------------------------------------------
    function animarReposo() {
        gsap.set(trazo, { clearProps: 'strokeDasharray,strokeDashoffset' });

        // Un destello recorre la curva de izquierda a derecha.
        const DESTELLO = 26;
        const reposo = gsap.timeline({ repeat: -1, repeatDelay: 1.6 });
        gsap.set(brillo, { strokeDasharray: `${DESTELLO} ${largo}`, strokeDashoffset: DESTELLO, autoAlpha: 1 });
        reposo.to(brillo, { strokeDashoffset: -largo, duration: 2.6, ease: 'sine.inOut' });

        // Los puntos "respiran" desfasados y la tarjeta flota apenas.
        const respiracion = gsap.to(puntos, {
            y: -3, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.35, from: 'start' },
        });
        const flotacion = gsap.to(svg, { y: -5, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });

        // Si la gráfica sale de la pantalla, se pausa para no gastar CPU.
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function ([entrada]) {
                [reposo, respiracion, flotacion].forEach((animacion) => animacion.paused(!entrada.isIntersecting));
            }).observe(svg);
        }
    }
});
