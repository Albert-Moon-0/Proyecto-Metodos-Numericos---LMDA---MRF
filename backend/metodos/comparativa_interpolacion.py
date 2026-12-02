"""
Comparativa de métodos de interpolación.

Interpola la MISMA f(x) con N nodos equiespaciados en [a, b] usando:
  - Polinomio de Lagrange (Neville y diferencias divididas dan el MISMO
    polinomio, así que basta uno),
  - Hermite (además usa f'(x) en cada nodo),
  - Spline cúbico natural (polinomios de grado 3 por tramos).

No reimplementa la matemática: usa las funciones de lagrange.py, hermite.py y
spline_cubico.py (algunas son internas de esos archivos; se importan tal cual
para que la comparativa coincida siempre con las páginas individuales).

Qué se mide
-----------
  error máximo     max |f(x) − P(x)| en 400 puntos de [a, b].
  datos usados     Lagrange y spline usan N valores de f; Hermite usa 2N
                   (N valores de f y N de f').
  convergencia     Se repite con N creciente. Con funciones como
                   1/(1 + 25x²) en [−1, 1] el error de Lagrange CRECE con N
                   (fenómeno de Runge) mientras el spline sigue mejorando.
"""

import math

from flask import Blueprint, jsonify, request

from metodos import hermite as modulo_hermite
from metodos import lagrange as modulo_lagrange
from metodos import spline_cubico as modulo_spline
from metodos.comun.derivador import crear_funcion_y_derivada
from metodos.comun.medicion import mediana_ms
from metodos.comun.parser_funciones import ErrorFuncion, crear_funcion
from metodos.comun.validacion import leer_entero_positivo, leer_numero

blueprint = Blueprint('comparativa_interpolacion', __name__, url_prefix='/api/comparativa-interpolacion')

MUESTRAS_ERROR = 400
MUESTRAS_CURVA = 240
SERIE_N = (3, 4, 5, 6, 7, 9, 11, 13, 15, 17, 20, 25, 30, 40)


class ErrorComparativaInterpolacion(Exception):
    """Entrada inválida para la comparativa."""


# ---------------------------------------------------------------------------
# Construcción de cada interpolante (devuelve P(x))
# ---------------------------------------------------------------------------

def _lagrange(ctx, n):
    xs, _ = modulo_lagrange._nodos_equiespaciados(ctx['a'], ctx['b'], n)
    ys = [ctx['f'](x) for x in xs]
    pesos = modulo_lagrange._pesos(xs)
    return lambda x: modulo_lagrange.evaluar_polinomio(xs, ys, pesos, x)


def _hermite(ctx, n):
    if ctx['df'] is None:
        raise ErrorFuncion(ctx['motivoDerivada'])
    xs, _ = modulo_hermite._nodos_equiespaciados(ctx['a'], ctx['b'], n)
    ys = [ctx['f'](x) for x in xs]
    dys = [ctx['df'](x) for x in xs]
    zs, tabla, _ = modulo_hermite._tabla_hermite(xs, ys, dys)
    coeficientes = [float(tabla[j][0]) for j in range(len(zs))]
    return lambda x: modulo_hermite.evaluar_newton(zs, coeficientes, x)


def _spline(ctx, n):
    xs, _ = modulo_spline._nodos_equiespaciados(ctx['a'], ctx['b'], n)
    a = [ctx['f'](x) for x in xs]
    h = [xs[j + 1] - xs[j] for j in range(n - 1)]
    c = modulo_spline._resolver_tridiagonal(h, modulo_spline._vector_b(a, h))
    b, d = modulo_spline._coeficientes(a, h, c)
    return lambda x: modulo_spline._evaluar(xs, a, b, c, d, x)[1]


METODOS = [
    {'clave': 'lagrange', 'nombre': 'Polinomio de Lagrange', 'construir': _lagrange,
     'minimo': modulo_lagrange.MIN_PUNTOS, 'maximo': modulo_lagrange.MAX_PUNTOS,
     'datos': lambda n: f'{n} valores de f', 'forma': lambda n: f'un polinomio de grado {n - 1}',
     'nota': 'Neville y diferencias divididas construyen este mismo polinomio.'},
    {'clave': 'hermite', 'nombre': 'Hermite', 'construir': _hermite,
     'minimo': modulo_hermite.MIN_PUNTOS, 'maximo': modulo_hermite.MAX_PUNTOS,
     'datos': lambda n: f'{n} valores de f y {n} de f′', 'forma': lambda n: f'un polinomio de grado {2 * n - 1}',
     'nota': 'Coincide con f y con su pendiente en cada nodo.'},
    {'clave': 'spline', 'nombre': 'Spline cúbico natural', 'construir': _spline,
     'minimo': modulo_spline.MIN_PUNTOS, 'maximo': modulo_spline.MAX_PUNTOS,
     'datos': lambda n: f'{n} valores de f', 'forma': lambda n: f'{n - 1} cúbicas unidas con S″ continua',
     'nota': 'Grado bajo por tramos: no oscila aunque haya muchos nodos.'},
]
POR_CLAVE = {metodo['clave']: metodo for metodo in METODOS}


def _malla(a, b, cantidad):
    return [a + (b - a) * i / (cantidad - 1) for i in range(cantidad)]


def _valor_o_none(funcion, x):
    try:
        valor = funcion(x)
        return valor if math.isfinite(valor) else None
    except Exception:  # noqa: BLE001
        return None


def _error_maximo(ctx, p):
    peor = 0.0
    for x in ctx['muestras']:
        fx = ctx['valoresF'].get(x)
        if fx is None:
            continue
        px = _valor_o_none(p, x)
        if px is None:
            return math.inf
        peor = max(peor, abs(fx - px))
    return peor


def _medir_metodo(metodo, ctx):
    # Si N pasa del límite de la página del método, se usa el límite y se avisa.
    n = min(max(ctx['n'], metodo['minimo']), metodo['maximo'])
    ajuste = None if n == ctx['n'] else f'Se usaron {n} nodos: es el {"máximo" if n < ctx["n"] else "mínimo"} que admite.'

    p = metodo['construir'](ctx, n)
    tiempo = mediana_ms(lambda: metodo['construir'](ctx, n))
    error_maximo = _error_maximo(ctx, p)

    evaluacion = None
    if ctx['xEvaluar'] is not None:
        px = _valor_o_none(p, ctx['xEvaluar'])
        fx = _valor_o_none(ctx['f'], ctx['xEvaluar'])
        evaluacion = {'x': ctx['xEvaluar'], 'p': px, 'f': fx,
                      'error': abs(fx - px) if px is not None and fx is not None else None}

    convergencia = []
    for m in SERIE_N:
        if not metodo['minimo'] <= m <= metodo['maximo']:
            continue
        try:
            error = _error_maximo(ctx, metodo['construir'](ctx, m))
        except Exception:  # noqa: BLE001
            break
        if math.isfinite(error):
            convergencia.append({'n': m, 'error': error})

    errores = [p_['error'] for p_ in convergencia]
    diverge = len(errores) >= 3 and errores[-1] > 10 * min(errores)

    return {
        'clave': metodo['clave'], 'nombre': metodo['nombre'], 'disponible': True, 'nota': metodo['nota'],
        'nodos': n, 'ajuste': ajuste,
        'datos': metodo['datos'](n), 'forma': metodo['forma'](n),
        'errorMaximo': error_maximo, 'evaluacion': evaluacion, 'tiempoMs': tiempo,
        'curva': [_valor_o_none(p, x) for x in ctx['curvaX']],
        'convergencia': convergencia, 'diverge': diverge,
    }


@blueprint.route('/metodos', methods=['GET'])
def listar_metodos():
    return jsonify({'metodos': [
        {'clave': m['clave'], 'nombre': m['nombre'], 'minimo': m['minimo'], 'maximo': m['maximo'], 'nota': m['nota']}
        for m in METODOS
    ]})


@blueprint.route('/comparar', methods=['POST'])
def comparar():
    try:
        datos = request.get_json(force=True, silent=True) or {}
        a = leer_numero(datos.get('a'), 'Punto a', ErrorComparativaInterpolacion)
        b = leer_numero(datos.get('b'), 'Punto b', ErrorComparativaInterpolacion)
        if a >= b:
            raise ErrorComparativaInterpolacion('El punto a debe ser menor que el punto b.')
        n = leer_entero_positivo(datos.get('puntos', 7), 'Número de nodos N', ErrorComparativaInterpolacion)
        texto_x = datos.get('xEvaluar')
        x_evaluar = None
        if texto_x is not None and str(texto_x).strip() != '':
            x_evaluar = leer_numero(texto_x, 'Evaluar en x', ErrorComparativaInterpolacion)

        seleccion = datos.get('metodos') or [m['clave'] for m in METODOS]
        if not isinstance(seleccion, list) or not seleccion:
            raise ErrorComparativaInterpolacion('Elige al menos un método.')
        desconocidos = [c for c in seleccion if c not in POR_CLAVE]
        if desconocidos:
            raise ErrorComparativaInterpolacion(f'Método desconocido: {desconocidos[0]}.')

        texto = datos.get('funcion')
        f = crear_funcion(texto)
        try:
            _, df = crear_funcion_y_derivada(texto)
            motivo_derivada = None
        except ErrorFuncion as error:
            df, motivo_derivada = None, f'Hermite necesita f′(x) y no se pudo derivar: {error}'

        muestras = _malla(a, b, MUESTRAS_ERROR)
        curva_x = _malla(a, b, MUESTRAS_CURVA)
        ctx = {
            'f': f, 'df': df, 'motivoDerivada': motivo_derivada, 'a': a, 'b': b, 'n': n, 'xEvaluar': x_evaluar,
            'muestras': muestras, 'valoresF': {x: _valor_o_none(f, x) for x in muestras}, 'curvaX': curva_x,
        }

        resultados = []
        for clave in seleccion:
            metodo = POR_CLAVE[clave]
            try:
                resultados.append(_medir_metodo(metodo, ctx))
            except Exception as error:  # noqa: BLE001 - un método que falla no tumba a los demás
                resultados.append({'clave': clave, 'nombre': metodo['nombre'], 'disponible': False, 'motivo': str(error)})

        validos = [r for r in resultados if r['disponible'] and math.isfinite(r['errorMaximo'])]
        ganadores = {}
        if validos:
            ganadores['masPreciso'] = min(validos, key=lambda r: r['errorMaximo'])['clave']
            estables = [r for r in validos if r['convergencia']]
            if estables:
                ganadores['masEstable'] = min(estables, key=lambda r: r['convergencia'][-1]['error'])['clave']

        nodos = modulo_lagrange._nodos_equiespaciados(a, b, n)[0]
        return jsonify({
            'curva': {'x': curva_x, 'f': [_valor_o_none(f, x) for x in curva_x]},
            'nodos': [{'x': x, 'fx': _valor_o_none(f, x)} for x in nodos],
            'resultados': resultados,
            'ganadores': ganadores,
            'runge': any(r.get('diverge') for r in resultados if r.get('clave') == 'lagrange'),
        })
    except (ErrorComparativaInterpolacion, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'Error inesperado en la comparativa de interpolación: {error}'}), 500
