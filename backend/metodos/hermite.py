"""
Método: Interpolación de Hermite (Diferencias divididas y Forma de Lagrange)

Dada una función f(x), un intervalo [a, b] y una cantidad de nodos N, se
toman N nodos equiespaciados x0 = a, ..., x(N-1) = b y se construye el
polinomio osculante H(x) de grado a lo sumo 2N - 1 que coincide con f(x)
**y con su primera derivada f'(x)** en cada nodo:

    H(xi) = f(xi)   y   H'(xi) = f'(xi),   i = 0, ..., N-1.

La derivada f'(x) se calcula de forma simbólica (exacta) con
`comun/derivador.py`, así que el usuario solo escribe f(x).

El polinomio es único; lo que cambia entre métodos es cómo se arma:

    Diferencias divididas:  se duplica cada nodo (z2i = z2i+1 = xi) y en la
                            primera columna se usa f[z2i, z2i+1] = f'(xi).
                            H(x) = f[z0] + Σ f[z0,…,zk] · Π (x - zj), j < k
    Forma de Lagrange:      H(x) = Σ f(xj)·Hj(x) + Σ f'(xj)·Ĥj(x), con
                            Hj(x) = [1 - 2(x - xj)·L'j(xj)]·Lj(x)²
                            Ĥj(x) = (x - xj)·Lj(x)²

El backend devuelve:
- el polinomio expandido (coeficientes calculados en aritmética exacta con
  fracciones, para evitar errores de cancelación al expandir),
- la forma propia del método (Newton con nodos repetidos / Lagrange),
- la tabla del procedimiento paso a paso del método elegido,
- puntos muestreados de f(x) y de H(x) y las rectas tangentes en los nodos
  para dibujar las gráficas,
- el error máximo |f(x) - H(x)| observado en las muestras y, como
  comparación, el de Lagrange con los mismos nodos (sin usar f'),
- opcionalmente, la evaluación de H en un punto x* indicado por el usuario.

Este archivo es independiente del resto de los métodos: si algo falla
aquí, no afecta a los demás.
"""

import math
from fractions import Fraction

from flask import Blueprint, jsonify, request

from metodos.comun.derivador import ErrorDerivada, crear_funcion_y_derivada
from metodos.comun.parser_funciones import ErrorFuncion
from metodos.comun.validacion import leer_numero

blueprint = Blueprint('hermite', __name__, url_prefix='/api/hermite')

METODOS = {
    'diferencias': 'Diferencias divididas de Hermite',
    'lagrange': 'Forma de Lagrange',
}

MIN_PUNTOS = 2
# Con N nodos el polinomio tiene grado 2N - 1: con 10 nodos ya es de grado 19,
# así que se mantiene un tope más bajo que en Lagrange.
MAX_PUNTOS = 10
MUESTRAS_GRAFICA = 240
# Mitad de la longitud de cada recta tangente, como fracción del ancho de la gráfica.
LARGO_TANGENTE = 0.07


class ErrorHermite(Exception):
    """Se lanza cuando la entrada del usuario no es válida."""


def _numero(valor, nombre):
    return leer_numero(valor, nombre, ErrorHermite)


def _leer_cantidad_puntos(valor):
    numero = _numero(valor, 'Número de puntos')
    if not float(numero).is_integer():
        raise ErrorHermite('El número de puntos debe ser un entero.')
    cantidad = int(numero)
    if cantidad < MIN_PUNTOS or cantidad > MAX_PUNTOS:
        raise ErrorHermite(f'El número de puntos debe estar entre {MIN_PUNTOS} y {MAX_PUNTOS}.')
    return cantidad


def _evaluar_nodo(funcion, x, nombre):
    """f(xi) o f'(xi); si no está definida en un nodo, el método no puede seguir."""
    try:
        return funcion(x)
    except ErrorFuncion as error:
        raise ErrorHermite(f'{nombre} no está definida en el nodo x = {x:g}: {error}') from error


# ---------------------------------------------------------------------------
# Nodos, tabla de diferencias divididas y polinomio
# ---------------------------------------------------------------------------

def _nodos_equiespaciados(a, b, cantidad):
    h = (b - a) / (cantidad - 1)
    return [b if i == cantidad - 1 else a + i * h for i in range(cantidad)], h


def _tabla_hermite(xs, ys, dys):
    """Tabla de diferencias divididas con nodos duplicados.

    Devuelve (zs, tabla, derivadas) donde tabla[j][i] = f[zi, ..., z(i+j)]
    en aritmética exacta (Fraction) y `derivadas` es el conjunto de
    posiciones (j, i) donde se sustituyó la división 0/0 por f'(xi).
    """
    zs = [x for x in xs for _ in range(2)]
    Z = [Fraction(z) for z in zs]
    m = len(zs)

    columna = [Fraction(y) for y in ys for _ in range(2)]
    tabla = [columna]
    derivadas = set()

    primera = []
    for i in range(m - 1):
        if i % 2 == 0:
            # z(2k) = z(2k+1) = xk: la división sería 0/0, se usa f'(xk).
            primera.append(Fraction(dys[i // 2]))
            derivadas.add((1, i))
        else:
            primera.append((columna[i + 1] - columna[i]) / (Z[i + 1] - Z[i]))
    tabla.append(primera)

    for j in range(2, m):
        previa = tabla[-1]
        tabla.append([(previa[i + 1] - previa[i]) / (Z[i + j] - Z[i]) for i in range(m - j)])

    return zs, tabla, derivadas


def _a_float(valor):
    try:
        return float(valor)
    except OverflowError as error:
        raise ErrorHermite('Los coeficientes del polinomio son demasiado grandes.') from error


def calcular_coeficientes(zs, coeficientes_newton):
    """Expande H(x) = Σ ck · Π (x - zj), j < k, a [c0, c1, ..., cm] en base x^k."""
    m = len(zs)
    total = [Fraction(0)] * m
    base = [Fraction(1)]  # Π (x - zj), j < k; coeficientes en orden ascendente

    for k in range(m):
        for p, c in enumerate(base):
            total[p] += coeficientes_newton[k] * c
        if k < m - 1:
            z = Fraction(zs[k])
            nueva = [Fraction(0)] * (len(base) + 1)
            for p, c in enumerate(base):
                nueva[p] -= c * z
                nueva[p + 1] += c
            base = nueva

    return [_a_float(c) for c in total]


def evaluar_newton(zs, coeficientes, x):
    """Evalúa la forma de Newton con el esquema de Horner anidado."""
    valor = coeficientes[-1]
    for k in range(len(coeficientes) - 2, -1, -1):
        valor = valor * (x - zs[k]) + coeficientes[k]
    return valor


def _evaluar_lagrange_simple(xs, ys, x):
    """P(x) de Lagrange con los mismos nodos (sin derivadas), solo para comparar."""
    total = 0.0
    for i, xi in enumerate(xs):
        termino = ys[i]
        for j, xj in enumerate(xs):
            if j != i:
                termino *= (x - xj) / (xi - xj)
        total += termino
    return total


def _formatear_polinomio(coeficientes):
    """Texto copiable: 0.5*x^3 - 2*x + 1 (se puede pegar como f(x) en otros métodos)."""
    mayor = max((abs(c) for c in coeficientes), default=0.0)
    umbral = mayor * 1e-10
    terminos = []

    for grado in range(len(coeficientes) - 1, -1, -1):
        c = coeficientes[grado]
        if abs(c) <= umbral:
            continue

        magnitud = f'{abs(c):.6g}'
        if grado == 0:
            cuerpo = magnitud
        else:
            variable = 'x' if grado == 1 else f'x^{grado}'
            cuerpo = variable if magnitud == '1' else f'{magnitud}*{variable}'

        signo = '-' if c < 0 else '+'
        terminos.append((signo, cuerpo))

    if not terminos:
        return '0'

    signo, cuerpo = terminos[0]
    texto = ('-' if signo == '-' else '') + cuerpo
    for signo, cuerpo in terminos[1:]:
        texto += f' {signo} {cuerpo}'
    return texto


# ---------------------------------------------------------------------------
# Procedimiento paso a paso de cada método
# ---------------------------------------------------------------------------

_SUBINDICES = str.maketrans('0123456789', '₀₁₂₃₄₅₆₇₈₉')
_SUPERINDICES = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
_ORDINALES = {
    1: '1ra', 2: '2da', 3: '3ra', 4: '4ta', 5: '5ta', 6: '6ta', 7: '7ma', 8: '8va', 9: '9na', 10: '10ma',
}


def _sub(numero):
    return str(numero).translate(_SUBINDICES)


def _sup(numero):
    return str(numero).translate(_SUPERINDICES)


def _ordinal(k):
    return _ORDINALES.get(k, f'{k}.ª')


def _num4(valor):
    """Número con hasta 4 decimales y sin ceros sobrantes."""
    texto = f'{round(valor, 4):.4f}'.rstrip('0').rstrip('.')
    return '0' if texto in ('-0', '') else texto


def _escala(xs):
    return max((abs(x) for x in xs), default=1.0) or 1.0


def _factor(xi, escala):
    """Factor (x - xi) escrito como (x+3), (x-1) o x cuando xi = 0."""
    if abs(xi) <= 1e-12 * escala:
        return 'x'
    return f'(x+{abs(xi):.6g})' if xi < 0 else f'(x-{xi:.6g})'


def _producto_factores(zs, hasta, escala):
    """Π (x - zj), j < hasta, agrupando los nodos repetidos como potencias: (x+1)²(x-2)."""
    texto = ''
    j = 0
    while j < hasta:
        repeticiones = 1
        while j + repeticiones < hasta and zs[j + repeticiones] == zs[j]:
            repeticiones += 1
        factor = _factor(zs[j], escala)
        if repeticiones > 1:
            factor = f'({factor})' if factor == 'x' else factor
            factor += _sup(repeticiones)
        texto += factor
        j += repeticiones
    return texto


def _forma_newton(zs, coeficientes):
    escala = _escala(zs)
    texto = _num4(coeficientes[0])
    for k in range(1, len(coeficientes)):
        texto += f' + ({_num4(coeficientes[k])}){_producto_factores(zs, k, escala)}'
    return 'H(x) = ' + texto


def _paso_diferencias(zs, tabla, derivadas, x_eval):
    m = len(zs)
    coeficientes = [_a_float(tabla[j][0]) for j in range(m)]

    columnas = ['k', 'zₖ', 'f[zₖ]'] + [f'{_ordinal(j)} Dif' for j in range(1, m)]
    filas = []
    for i in range(m):
        fila = [i, zs[i]]
        for j in range(m):
            fila.append(_a_float(tabla[j][i]) if i + j < m else None)
        filas.append(fila)

    valor = None
    resumen = None
    if x_eval is not None:
        valor = evaluar_newton(zs, coeficientes, x_eval)
        resumen = f'H({x_eval:.6g}) = {valor:.6f}'

    # Las columnas de la tabla van desplazadas 2 lugares (k y zₖ).
    return {
        'tipo': 'diferencias',
        'titulo': 'Tabla de diferencias divididas de Hermite',
        'descripcion': (
            'Cada nodo se duplica: z₂ᵢ = z₂ᵢ₊₁ = xᵢ. En la 1ra columna, cuando los dos nodos son '
            'iguales la división sería 0/0 y se usa f[z₂ᵢ, z₂ᵢ₊₁] = f′(xᵢ) (celdas marcadas). '
            'El resto sigue la recurrencia de Newton: f[zᵢ,…,zᵢ₊ⱼ] = (f[zᵢ₊₁,…,zᵢ₊ⱼ] − f[zᵢ,…,zᵢ₊ⱼ₋₁]) / (zᵢ₊ⱼ − zᵢ). '
            'Los coeficientes del polinomio son los de la primera fila (resaltados).'
        ),
        'formulas': [],
        'columnas': columnas,
        'filas': filas,
        'resaltar': [[0, j + 2] for j in range(m)],
        'derivadas': sorted([[i, j + 2] for (j, i) in derivadas]),
        'resumen': resumen,
    }, valor, _forma_newton(zs, coeficientes), coeficientes


def _paso_lagrange(xs, ys, dys, x_eval):
    n = len(xs)
    escala = _escala(xs)

    denominadores = []
    derivadas_l = []  # L'j(xj) = Σ 1/(xj - xk), k ≠ j
    for j, xj in enumerate(xs):
        producto = 1.0
        suma = 0.0
        for k, xk in enumerate(xs):
            if k != j:
                producto *= xj - xk
                suma += 1.0 / (xj - xk)
        denominadores.append(producto)
        derivadas_l.append(suma)

    columnas = ['j', 'xⱼ', 'f(xⱼ)', 'f′(xⱼ)', 'L′ⱼ(xⱼ)']
    filas = [[j, xs[j], ys[j], dys[j], derivadas_l[j]] for j in range(n)]

    valor = None
    resumen = None
    resaltar = []
    if x_eval is not None:
        etiqueta_x = f'{x_eval:.6g}'
        columnas += [
            f'Lⱼ({etiqueta_x})', f'Hⱼ({etiqueta_x})', f'Ĥⱼ({etiqueta_x})',
            'f(xⱼ)·Hⱼ + f′(xⱼ)·Ĥⱼ',
        ]
        valor = 0.0
        for j in range(n):
            numerador = 1.0
            for k in range(n):
                if k != j:
                    numerador *= x_eval - xs[k]
            l_j = numerador / denominadores[j]
            h_j = (1 - 2 * (x_eval - xs[j]) * derivadas_l[j]) * l_j ** 2
            h_gorro = (x_eval - xs[j]) * l_j ** 2
            aporte = ys[j] * h_j + dys[j] * h_gorro
            valor += aporte
            filas[j] += [l_j, h_j, h_gorro, aporte]
        resumen = f'H({etiqueta_x}) = Σ [f(xⱼ)·Hⱼ({etiqueta_x}) + f′(xⱼ)·Ĥⱼ({etiqueta_x})] = {valor:.6f}'
        resaltar = [[j, len(columnas) - 1] for j in range(n)]

    formulas = []
    if n <= 6:
        for j in range(n):
            numerador = ''.join(_factor(xs[k], escala) for k in range(n) if k != j)
            factor_j = _factor(xs[j], escala)
            formulas.append(f'L{_sub(j)}(x) = {numerador} / {denominadores[j]:.6g}')
            formulas.append(
                f'H{_sub(j)}(x) = [1 − 2{factor_j}·({_num4(derivadas_l[j])})]·L{_sub(j)}(x)²,   '
                f'Ĥ{_sub(j)}(x) = {factor_j}·L{_sub(j)}(x)²'
            )

    return {
        'tipo': 'lagrange',
        'titulo': 'Funciones base de Hermite (forma de Lagrange)',
        'descripcion': (
            'Hⱼ(x) = [1 − 2(x − xⱼ)·L′ⱼ(xⱼ)]·Lⱼ(x)² y Ĥⱼ(x) = (x − xⱼ)·Lⱼ(x)², donde Lⱼ es la base de '
            'Lagrange y L′ⱼ(xⱼ) = Σ 1/(xⱼ − xₖ), k ≠ j. Hⱼ reproduce el valor f(xⱼ) y Ĥⱼ la pendiente f′(xⱼ).'
        ),
        'formulas': formulas,
        'columnas': columnas,
        'filas': filas,
        'resaltar': resaltar,
        'derivadas': [],
        'resumen': resumen,
    }, valor


def _forma_lagrange(ys, dys):
    terminos = [f'{_num4(y)}·H{_sub(j)}(x)' for j, y in enumerate(ys)]
    terminos += [f'{_num4(d)}·Ĥ{_sub(j)}(x)' for j, d in enumerate(dys)]
    return 'H(x) = ' + ' + '.join(terminos).replace('+ -', '− ')


# ---------------------------------------------------------------------------
# Muestreo para las gráficas
# ---------------------------------------------------------------------------

def _evaluar_o_none(f, x):
    try:
        return f(x)
    except ErrorFuncion:
        return None


def _muestrear(f, zs, coeficientes, xs, ys, a, b):
    """Puntos de f(x) y H(x) en [a, b], más el error máximo de Hermite y el de
    Lagrange con los mismos nodos. Si f no está definida en un punto, esa
    muestra va como null para cortar la línea."""
    puntos_f, puntos_h = [], []
    error_hermite = None
    error_lagrange = None

    for k in range(MUESTRAS_GRAFICA + 1):
        x = b if k == MUESTRAS_GRAFICA else a + (b - a) * k / MUESTRAS_GRAFICA
        h = evaluar_newton(zs, coeficientes, x)
        fx = _evaluar_o_none(f, x)

        puntos_h.append({'x': x, 'y': h} if math.isfinite(h) else None)
        puntos_f.append({'x': x, 'y': fx} if fx is not None else None)

        if fx is not None:
            if math.isfinite(h):
                diferencia = abs(fx - h)
                if error_hermite is None or diferencia > error_hermite:
                    error_hermite = diferencia
            p = _evaluar_lagrange_simple(xs, ys, x)
            if math.isfinite(p):
                diferencia = abs(fx - p)
                if error_lagrange is None or diferencia > error_lagrange:
                    error_lagrange = diferencia

    return puntos_f, puntos_h, error_hermite, error_lagrange


def _tangentes(xs, ys, dys, a, b, puntos_f):
    """Segmentos cortos de las rectas tangentes y = f(xi) + f'(xi)(x - xi).

    Van en una sola serie separados por null. El largo se normaliza con el
    rango de f para que todas se vean de un tamaño parecido sin importar la
    pendiente.
    """
    valores = [p['y'] for p in puntos_f if p is not None] + list(ys)
    rango_y = (max(valores) - min(valores)) or 1.0
    ancho = b - a

    puntos = []
    for xi, yi, di in zip(xs, ys, dys):
        pendiente_normalizada = di * ancho / rango_y
        mitad = LARGO_TANGENTE * ancho / math.sqrt(1 + pendiente_normalizada ** 2)
        puntos.append({'x': xi - mitad, 'y': yi - di * mitad})
        puntos.append({'x': xi + mitad, 'y': yi + di * mitad})
        puntos.append(None)
    return puntos


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------

@blueprint.route('/calcular', methods=['POST'])
def calcular():
    try:
        datos = request.get_json(force=True, silent=True) or {}

        a = _numero(datos.get('a'), 'Punto inicial a')
        b = _numero(datos.get('b'), 'Punto final b')
        if a >= b:
            raise ErrorHermite('El punto inicial a debe ser menor que el punto final b.')

        cantidad = _leer_cantidad_puntos(datos.get('puntos'))
        metodo = str(datos.get('metodo') or 'diferencias').strip().lower()
        if metodo not in METODOS:
            raise ErrorHermite('Método no válido. Elige Diferencias divididas o Forma de Lagrange.')

        f, f_prima = crear_funcion_y_derivada(datos.get('funcion'))

        texto_x = datos.get('xEvaluar')
        x_eval = None
        if texto_x is not None and str(texto_x).strip() != '':
            x_eval = _numero(texto_x, 'Evaluar en x')

        xs, h = _nodos_equiespaciados(a, b, cantidad)
        ys = [_evaluar_nodo(f, x, 'f(x)') for x in xs]
        dys = [_evaluar_nodo(f_prima, x, "f'(x)") for x in xs]

        zs, tabla, derivadas = _tabla_hermite(xs, ys, dys)
        coeficientes_newton = [tabla[j][0] for j in range(len(zs))]
        coeficientes = calcular_coeficientes(zs, coeficientes_newton)
        polinomio = _formatear_polinomio(coeficientes)

        if metodo == 'diferencias':
            pasos, valor_metodo, texto_newton, newton_float = _paso_diferencias(zs, tabla, derivadas, x_eval)
            forma_metodo = {'etiqueta': 'Forma de Newton (nodos repetidos)', 'texto': texto_newton}
        else:
            pasos, valor_metodo = _paso_lagrange(xs, ys, dys, x_eval)
            forma_metodo = {'etiqueta': 'Forma de Lagrange', 'texto': _forma_lagrange(ys, dys)}
            newton_float = [_a_float(c) for c in coeficientes_newton]

        puntos_f, puntos_h, error_maximo, error_lagrange = _muestrear(f, zs, newton_float, xs, ys, a, b)
        tangentes = _tangentes(xs, ys, dys, a, b, puntos_f)

        evaluacion = None
        if x_eval is not None:
            f_eval = _evaluar_o_none(f, x_eval)
            evaluacion = {
                'x': x_eval,
                'p': valor_metodo,
                'f': f_eval,
                'error': abs(f_eval - valor_metodo) if f_eval is not None else None,
                'fueraDeIntervalo': x_eval < a or x_eval > b,
            }

        grado = 2 * cantidad - 1
        mensaje = (
            f'{METODOS[metodo]}: polinomio de grado ≤ {grado} con {cantidad} nodos '
            f'equiespaciados (h = {h:g}), usando f(xᵢ) y f′(xᵢ).'
        )

        return jsonify({
            'metodo': metodo,
            'a': a,
            'b': b,
            'h': h,
            'cantidad': cantidad,
            'grado': grado,
            'nodos': [{'i': i, 'x': xs[i], 'fx': ys[i], 'dfx': dys[i]} for i in range(cantidad)],
            'coeficientes': coeficientes,
            'polinomio': polinomio,
            'formaMetodo': forma_metodo,
            'pasos': pasos,
            'grafica': {'puntosF': puntos_f, 'puntosH': puntos_h, 'tangentes': tangentes},
            'errorMaximo': error_maximo,
            'errorMaximoLagrange': error_lagrange,
            'evaluacion': evaluacion,
            'mensaje': mensaje,
        })
    except (ErrorHermite, ErrorDerivada, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001 - aislar errores de este método
        return jsonify({'error': f'Error inesperado en la interpolación de Hermite: {error}'}), 500
