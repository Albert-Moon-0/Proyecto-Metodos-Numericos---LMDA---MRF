"""
Comparativa de métodos de integración numérica.

Corre Trapecio, Simpson 1/3, Simpson 3/8, Romberg, cuadratura adaptativa y
Gauss-Legendre sobre la MISMA ∫ₐᵇ f(x) dx y los mide lado a lado.

Igual que la comparativa de raíces, este archivo NO reimplementa ningún método:
importa las funciones de cada módulo (`calcular_compuesto`, `romberg`,
`construir_arbol`, `gauss_compuesto`), así la comparativa nunca puede
contradecir a las páginas individuales.

Qué se mide
-----------
  error real         |aproximación − valor exacto|. El exacto sale de
                     referencia_exacta.integral_exacta (mpmath a 30 dígitos y
                     SymPy para la forma cerrada): la misma referencia que usa
                     el panel de errores de cada página.
  evaluaciones de f  El costo honesto de una regla de integración.
  tiempo             Mediana de varias corridas.
  convergencia       Cada método se repite con más esfuerzo (más subintervalos,
                     más niveles, menor tolerancia) y se grafica error contra
                     evaluaciones en escala log-log. La pendiente es el orden:
                     Trapecio ≈ −2, Simpson ≈ −4, Gauss de n puntos ≈ −2n.
"""

import math

from flask import Blueprint, jsonify, request

from metodos.comun.medicion import FuncionContada, digitos_correctos, mediana_ms, pendiente_loglog
from metodos.comun.parser_funciones import ErrorFuncion, crear_funcion
from metodos.comun.validacion import leer_entero_positivo, leer_numero
from metodos.cuadratura_adaptativa import construir_arbol
from metodos.cuadratura_gaussiana import CONSTANTES as CONSTANTES_GAUSS
from metodos.cuadratura_gaussiana import gauss_compuesto
from metodos.referencia_exacta import ErrorReferencia, integral_exacta
from metodos.romberg import romberg
from metodos.trapecio_simpsons import REGLAS, calcular_compuesto

blueprint = Blueprint('comparativa_integracion', __name__, url_prefix='/api/comparativa-integracion')

MAX_SUBINTERVALOS = 512
NIVEL_MAXIMO_ADAPTATIVA = 12


class ErrorComparativaIntegracion(Exception):
    """Entrada inválida para la comparativa."""


def _malla(a, b, n):
    paso = (b - a) / n
    return [a + i * paso for i in range(n)] + [b]


def _redondear_a_multiplo(n, multiplo):
    return max(multiplo, math.ceil(n / multiplo) * multiplo)


# ---------------------------------------------------------------------------
# Cada método: corrida principal y estudio de convergencia
# ---------------------------------------------------------------------------

def _regla(clave):
    regla = REGLAS[clave]

    def principal(f, ctx):
        n = _redondear_a_multiplo(ctx['n'], regla['grupo'])
        valor, _, _ = calcular_compuesto(regla, f, _malla(ctx['a'], ctx['b'], n))
        return valor, f'n = {n} subintervalos'

    def estudio(f, ctx):
        n = regla['grupo']
        while n <= MAX_SUBINTERVALOS:
            yield (lambda n=n: calcular_compuesto(regla, f, _malla(ctx['a'], ctx['b'], n))[0])
            n *= 2

    return principal, estudio


def _romberg_principal(f, ctx):
    filas, convergio = romberg(f, ctx['a'], ctx['b'], ctx['tolerancia'], 15)
    ultima = filas[-1]
    estado = '' if convergio else ' (no alcanzó la tolerancia)'
    return ultima['r'][-1], f'k = {ultima["k"]}, {ultima["n"]} subintervalos{estado}'


def _romberg_estudio(f, ctx):
    # Tolerancia negativa: nunca se cumple, así se fuerza el número de niveles k.
    for k in range(0, 10):
        yield (lambda k=k: romberg(f, ctx['a'], ctx['b'], -1.0, k)[0][-1]['r'][-1])


def _adaptativa_valor(f, a, b, tolerancia):
    nodos = construir_arbol(f, a, b, tolerancia, NIVEL_MAXIMO_ADAPTATIVA)
    hojas = [nodo for nodo in nodos if not nodo['hijos']]
    return math.fsum(hoja['aporte'] for hoja in hojas), len(hojas)


def _adaptativa_principal(f, ctx):
    valor, hojas = _adaptativa_valor(f, ctx['a'], ctx['b'], ctx['tolerancia'])
    return valor, f'{hojas} subintervalos finales (E = {ctx["tolerancia"]:g})'


def _adaptativa_estudio(f, ctx):
    for exponente in range(2, 13):
        yield (lambda e=exponente: _adaptativa_valor(f, ctx['a'], ctx['b'], 10.0 ** -e)[0])


def _gauss_principal(f, ctx):
    valor, _, _ = gauss_compuesto(f, ctx['a'], ctx['b'], ctx['grado'], ctx['n'])
    return valor, f'{ctx["grado"]} puntos en {ctx["n"]} subintervalos'


def _gauss_estudio(f, ctx):
    m = 1
    while m <= 128:
        yield (lambda m=m: gauss_compuesto(f, ctx['a'], ctx['b'], ctx['grado'], m)[0])
        m *= 2


TRAPECIO, TRAPECIO_ESTUDIO = _regla('trapecio')
SIMPSON13, SIMPSON13_ESTUDIO = _regla('simpson13')
SIMPSON38, SIMPSON38_ESTUDIO = _regla('simpson38')

METODOS = [
    {'clave': 'trapecio', 'nombre': 'Trapecio compuesto', 'teorico': 'Error O(h²): pendiente −2',
     'pendienteTeorica': -2, 'principal': TRAPECIO, 'estudio': TRAPECIO_ESTUDIO},
    {'clave': 'simpson13', 'nombre': 'Simpson 1/3 compuesto', 'teorico': 'Error O(h⁴): pendiente −4',
     'pendienteTeorica': -4, 'principal': SIMPSON13, 'estudio': SIMPSON13_ESTUDIO},
    {'clave': 'simpson38', 'nombre': 'Simpson 3/8 compuesto', 'teorico': 'Error O(h⁴): pendiente −4',
     'pendienteTeorica': -4, 'principal': SIMPSON38, 'estudio': SIMPSON38_ESTUDIO},
    {'clave': 'romberg', 'nombre': 'Romberg', 'teorico': 'Cada nivel elimina un término del error: la curva se acelera',
     'pendienteTeorica': None, 'principal': _romberg_principal, 'estudio': _romberg_estudio},
    {'clave': 'adaptativa', 'nombre': 'Cuadratura adaptativa', 'teorico': 'Subdivide solo donde hace falta',
     'pendienteTeorica': None, 'principal': _adaptativa_principal, 'estudio': _adaptativa_estudio},
    {'clave': 'gauss', 'nombre': 'Gauss-Legendre compuesto', 'teorico': 'Con n puntos es exacta hasta grado 2n − 1: pendiente −2n',
     'pendienteTeorica': None, 'principal': _gauss_principal, 'estudio': _gauss_estudio},
]
POR_CLAVE = {metodo['clave']: metodo for metodo in METODOS}


# ---------------------------------------------------------------------------
# Ejecución
# ---------------------------------------------------------------------------

def _medir_metodo(metodo, f_base, ctx, exacto):
    f = FuncionContada(f_base)
    valor, detalle = metodo['principal'](f, ctx)
    if not math.isfinite(valor):
        raise ErrorFuncion('El resultado no es un número finito.')
    evaluaciones = f.evaluaciones
    tiempo = mediana_ms(lambda: metodo['principal'](f_base, ctx))

    # Cada corrida del estudio se vuelve a crear con una f contada nueva, así
    # cada punto de la curva tiene su propio número de evaluaciones.
    convergencia = []
    total = len(list(metodo['estudio'](f_base, ctx)))
    for indice in range(total):
        contada = FuncionContada(f_base)
        try:
            aproximado = list(metodo['estudio'](contada, ctx))[indice]()
        except Exception:  # noqa: BLE001 - p. ej. la adaptativa pasa de 255 nodos: el estudio se corta ahí
            break
        if math.isfinite(aproximado):
            convergencia.append({'evaluaciones': contada.evaluaciones, 'error': abs(aproximado - exacto)})

    error = abs(valor - exacto)
    pendiente = pendiente_loglog([p['evaluaciones'] for p in convergencia], [p['error'] for p in convergencia])
    teorica = -2 * ctx['grado'] if metodo['clave'] == 'gauss' else metodo['pendienteTeorica']
    return {
        'clave': metodo['clave'], 'nombre': metodo['nombre'], 'teorico': metodo['teorico'],
        'disponible': True, 'detalle': detalle,
        'aproximacion': valor, 'errorAbsoluto': error,
        'errorRelativo': error / abs(exacto) if exacto else None,
        'digitos': digitos_correctos(error, exacto),
        'evaluaciones': evaluaciones, 'tiempoMs': tiempo,
        'pendiente': pendiente, 'pendienteTeorica': teorica,
        'convergencia': convergencia,
    }


def _ganadores(resultados):
    validos = [r for r in resultados if r.get('disponible')]
    if not validos:
        return {}
    mas_preciso = min(validos, key=lambda r: r['errorAbsoluto'])
    menos_evaluaciones = min(validos, key=lambda r: r['evaluaciones'])
    mas_rapido = min(validos, key=lambda r: r['tiempoMs'])
    # Precisión por costo: el menor error × evaluaciones (premia llegar lejos gastando poco).
    eficiente = min(validos, key=lambda r: r['errorAbsoluto'] * max(1, r['evaluaciones']))
    return {
        'masPreciso': mas_preciso['clave'], 'menosEvaluaciones': menos_evaluaciones['clave'],
        'masRapido': mas_rapido['clave'], 'masEficiente': eficiente['clave'],
    }


@blueprint.route('/metodos', methods=['GET'])
def listar_metodos():
    return jsonify({
        'metodos': [{'clave': m['clave'], 'nombre': m['nombre'], 'teorico': m['teorico']} for m in METODOS],
        'gradosGauss': sorted(CONSTANTES_GAUSS),
    })


@blueprint.route('/comparar', methods=['POST'])
def comparar():
    try:
        datos = request.get_json(force=True, silent=True) or {}
        a = leer_numero(datos.get('a'), 'Punto a', ErrorComparativaIntegracion)
        b = leer_numero(datos.get('b'), 'Punto b', ErrorComparativaIntegracion)
        if a >= b:
            raise ErrorComparativaIntegracion('El punto a debe ser menor que el punto b.')
        n = leer_entero_positivo(datos.get('n', 8), 'Subintervalos n', ErrorComparativaIntegracion)
        if n > MAX_SUBINTERVALOS:
            raise ErrorComparativaIntegracion(f'Los subintervalos no pueden pasar de {MAX_SUBINTERVALOS}.')
        tolerancia = leer_numero(datos.get('tolerancia', 1e-8), 'Tolerancia', ErrorComparativaIntegracion)
        if tolerancia <= 0:
            raise ErrorComparativaIntegracion('La tolerancia debe ser mayor que cero.')
        grado = leer_entero_positivo(datos.get('grado', 3), 'Puntos de Gauss', ErrorComparativaIntegracion)
        if grado not in CONSTANTES_GAUSS:
            raise ErrorComparativaIntegracion(f'Gauss-Legendre admite de {min(CONSTANTES_GAUSS)} a {max(CONSTANTES_GAUSS)} puntos.')

        seleccion = datos.get('metodos') or [m['clave'] for m in METODOS]
        if not isinstance(seleccion, list) or not seleccion:
            raise ErrorComparativaIntegracion('Elige al menos un método.')
        desconocidos = [c for c in seleccion if c not in POR_CLAVE]
        if desconocidos:
            raise ErrorComparativaIntegracion(f'Método desconocido: {desconocidos[0]}.')

        texto = datos.get('funcion')
        f = crear_funcion(texto)
        exacta = integral_exacta(texto, a, b)
        exacto = exacta['valor']
        ctx = {'a': a, 'b': b, 'n': n, 'tolerancia': tolerancia, 'grado': grado}

        resultados = []
        for clave in seleccion:
            metodo = POR_CLAVE[clave]
            try:
                resultados.append(_medir_metodo(metodo, f, ctx, exacto))
            except Exception as error:  # noqa: BLE001 - un método que falla no tumba a los demás
                resultados.append({'clave': clave, 'nombre': metodo['nombre'], 'disponible': False, 'motivo': str(error)})

        return jsonify({'exacta': exacta, 'resultados': resultados, 'ganadores': _ganadores(resultados)})
    except (ErrorComparativaIntegracion, ErrorReferencia, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'Error inesperado en la comparativa de integración: {error}'}), 500
