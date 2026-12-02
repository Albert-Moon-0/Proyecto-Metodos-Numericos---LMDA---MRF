"""
Panel de errores: compara el resultado de un método contra la solución exacta.

No es un método numérico: es una herramienta que usan varias páginas DESPUÉS
de calcular, para responder "¿qué tan cerca quedó realmente?". Cada método
reporta un error ESTIMADO (|pₙ − pₙ₋₁|, la diferencia entre filas de Romberg,
...); aquí se calcula el error REAL contra un valor de referencia.

La referencia tiene dos partes:

1. Valor numérico de alta precisión (30 dígitos) con mpmath: findroot para
   raíces, quad para integrales. Es rápido y casi siempre está disponible.
2. Forma cerrada con SymPy (√2, 2π, 1 − cos(1), y(t) = 2eᵗ − t² − 2t − 1...).
   SymPy puede tardar mucho o no terminar con funciones difíciles, así que
   se corre con límite de tiempo; si no alcanza, se muestra solo el valor
   numérico.

Rutas (todas POST con JSON):
    /api/referencia/raiz       {funcion, tipo: 'f'|'g', aproximaciones: [...], erroresEstimados: [...]}
    /api/referencia/integral   {funcion, a, b, aproximacion}
    /api/referencia/edo        {funcion, t0, w0, puntos: [{t, w}]}

Este archivo es independiente de los métodos: si falla, la página del método
sigue funcionando y solo el panel muestra el error.
"""

import math
import threading
from concurrent.futures import ThreadPoolExecutor

import mpmath
import sympy as sp
from flask import Blueprint, jsonify, request

from metodos.comun.parser_funciones import ErrorFuncion, crear_funcion_edo
from metodos.comun.simbolico import expresion_sympy, formato, numero_exacto, numero_reconocido
from metodos.comun.validacion import leer_numero

blueprint = Blueprint('referencia_exacta', __name__, url_prefix='/api/referencia')

DIGITOS = 30
TIEMPO_SIMBOLICO = 3.0          # segundos para que SymPy encuentre la forma cerrada
MAX_APROXIMACIONES = 1000
MAX_PUNTOS_EDO = 1000

# SymPy no se puede interrumpir: un cálculo que pasa del límite sigue en su
# hilo hasta terminar. El cupo evita que varias peticiones lentas se acumulen.
_ejecutor = ThreadPoolExecutor(max_workers=2, thread_name_prefix='sympy')
_cupo = threading.BoundedSemaphore(2)
# mp.dps es global en mpmath; el candado evita que dos peticiones se lo cambien.
_precision = threading.Lock()


class ErrorReferencia(Exception):
    """Entrada inválida para el panel de errores."""


def con_limite(funcion, segundos=TIEMPO_SIMBOLICO):
    """Corre `funcion` con límite de tiempo. None si tarda, falla o no hay cupo."""
    if not _cupo.acquire(blocking=False):
        return None
    try:
        futuro = _ejecutor.submit(funcion)
    except RuntimeError:
        _cupo.release()
        return None
    futuro.add_done_callback(lambda _: _cupo.release())
    try:
        return futuro.result(timeout=segundos)
    except Exception:  # noqa: BLE001 - incluye TimeoutError
        return None


# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------

def _leer_complejo(valor, nombre):
    if isinstance(valor, dict):
        re_ = leer_numero(valor.get('re'), f'{nombre} (parte real)', ErrorReferencia)
        im_ = leer_numero(valor.get('im'), f'{nombre} (parte imaginaria)', ErrorReferencia)
        return complex(re_, im_)
    return complex(leer_numero(valor, nombre, ErrorReferencia))


def _numero_json(valor):
    """complex/mpc -> float o {re, im}."""
    valor = complex(valor)
    if abs(valor.imag) <= 1e-14 * max(1.0, abs(valor.real)):
        return valor.real
    return {'re': valor.real, 'im': valor.imag}


def _texto_decimal(valor, digitos=DIGITOS):
    """Valor de alta precisión como texto con `digitos` cifras significativas."""
    if isinstance(valor, mpmath.mpc) and abs(valor.imag) > abs(valor.real) * mpmath.mpf(10) ** (-25):
        imaginaria = f'{mpmath.nstr(abs(valor.imag), digitos)}i'
        if valor.real == 0:
            return imaginaria if valor.imag >= 0 else f'−{imaginaria}'
        signo = '+' if valor.imag >= 0 else '−'
        return f'{mpmath.nstr(valor.real, digitos)} {signo} {imaginaria}'
    real = valor.real if isinstance(valor, mpmath.mpc) else valor
    return mpmath.nstr(real, digitos)


def errores(aproximado, exacto):
    """Error absoluto, relativo y dígitos significativos correctos."""
    absoluto = abs(complex(aproximado) - complex(exacto))
    magnitud = abs(complex(exacto))
    relativo = absoluto / magnitud if magnitud > 0 else None
    if absoluto == 0:
        digitos = 16
    elif relativo is None:
        digitos = None
    else:
        digitos = max(0, min(16, math.floor(-math.log10(2 * relativo))))
    return {'errorAbsoluto': absoluto, 'errorRelativo': relativo, 'digitos': digitos}


def _cerca(a, b, tolerancia=1e-9):
    return abs(complex(a) - complex(b)) <= tolerancia * max(1.0, abs(complex(b)))


def _orden_experimental(errores):
    """p ≈ ln(eₙ₊₁/eₙ) / ln(eₙ/eₙ₋₁) con los últimos errores útiles."""
    utiles = [e for e in errores if e and e > 1e-14]
    for i in range(len(utiles) - 1, 1, -1):
        e0, e1, e2 = utiles[i - 2], utiles[i - 1], utiles[i]
        try:
            denominador = math.log(e1 / e0)
            if abs(denominador) > 1e-12:
                return math.log(e2 / e1) / denominador
        except ValueError:
            continue
    return None


def _expresion(texto, variables=('x',), nombre='f(x)'):
    try:
        return expresion_sympy(texto, variables=variables, nombre_funcion=nombre)
    except ErrorFuncion:
        raise
    except Exception as error:  # noqa: BLE001
        raise ErrorReferencia(f'SymPy no pudo interpretar la función: {error}') from error


# ---------------------------------------------------------------------------
# Raíces
# ---------------------------------------------------------------------------

def _raiz_numerica(expresion, x, inicio):
    """Refina `inicio` hasta 30 dígitos con mpmath.findroot."""
    funcion = sp.lambdify(x, expresion, modules='mpmath')
    with _precision, mpmath.workdps(DIGITOS + 10):
        try:
            raiz = mpmath.findroot(funcion, mpmath.mpc(inicio))
        except Exception:  # noqa: BLE001 - p. ej. no converge
            return None
        residuo = abs(funcion(raiz))
        escala = max(mpmath.mpf(1), abs(raiz))
        if residuo > mpmath.mpf(10) ** (-(DIGITOS - 5)) * escala:
            return None
        # Ruido de findroot: una parte de 1e-48 junto a otra de orden 1 es cero.
        ruido = mpmath.mpf(10) ** (-(DIGITOS - 2)) * escala
        if abs(raiz.imag) <= ruido:
            return mpmath.mpf(raiz.real)
        if abs(raiz.real) <= ruido:
            return mpmath.mpc(0, raiz.imag)
        return raiz


def _raiz_cerrada(expresion, x, raiz):
    """Busca entre las soluciones de SymPy la que coincide con `raiz`."""
    objetivo = complex(raiz)

    def buscar():
        soluciones = sp.solveset(expresion, x, domain=sp.S.Complexes)
        if isinstance(soluciones, sp.FiniteSet):
            for solucion in soluciones:
                if _cerca(complex(solucion.evalf(DIGITOS)), objetivo, 1e-20):
                    return solucion
        # Soluciones periódicas (sin x = 0 -> x = kπ) o sin solución simbólica:
        # se intenta reconocer el número con constantes conocidas y se verifica.
        candidato = sp.nsimplify(sp.Float(objetivo.real, DIGITOS) if objetivo.imag == 0 else
                                 sp.Float(objetivo.real, DIGITOS) + sp.I * sp.Float(objetivo.imag, DIGITOS),
                                 [sp.pi, sp.E], tolerance=1e-20)
        if candidato.is_number and len(sp.sstr(candidato)) <= 30:
            if abs(complex(expresion.subs(x, candidato).evalf(DIGITOS))) < 1e-20:
                return candidato
        return None

    solucion = con_limite(buscar)
    return formato(solucion, maximo=60) if solucion is not None else None


@blueprint.route('/raiz', methods=['POST'])
def raiz():
    try:
        datos = request.get_json(force=True, silent=True) or {}
        tipo = datos.get('tipo', 'f')
        crudas = datos.get('aproximaciones')
        if not isinstance(crudas, list) or not crudas:
            raise ErrorReferencia('Faltan las aproximaciones del método.')
        crudas = crudas[:MAX_APROXIMACIONES]
        aproximaciones = [_leer_complejo(v, f'Aproximación {i + 1}') for i, v in enumerate(crudas)]
        estimados = datos.get('erroresEstimados') or []

        expresion, simbolos = _expresion(datos.get('funcion'))
        x = simbolos['x']
        # Punto fijo y Steffensen buscan g(x) = x, es decir, raíz de g(x) − x.
        ecuacion = expresion - x if tipo == 'g' else expresion

        referencia = _raiz_numerica(ecuacion, x, aproximaciones[-1])
        if referencia is None:
            raise ErrorReferencia(
                'No se encontró una raíz exacta cerca de la última aproximación '
                '(el método probablemente no convergió).'
            )

        exacto = complex(referencia)
        iteraciones = []
        for n, aproximacion in enumerate(aproximaciones, start=1):
            fila = {'n': n, 'x': _numero_json(aproximacion), **errores(aproximacion, exacto)}
            if n - 1 < len(estimados) and isinstance(estimados[n - 1], (int, float)):
                fila['errorEstimado'] = estimados[n - 1]
            iteraciones.append(fila)

        return jsonify({
            'exacta': {
                'valor': _numero_json(exacto),
                'decimal': _texto_decimal(referencia),
                'cerrada': _raiz_cerrada(ecuacion, x, referencia),
            },
            'aproximacion': _numero_json(aproximaciones[-1]),
            **errores(aproximaciones[-1], exacto),
            'ordenReal': _orden_experimental([fila['errorAbsoluto'] for fila in iteraciones]),
            'iteraciones': iteraciones,
        })
    except (ErrorReferencia, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'No se pudo calcular la referencia exacta: {error}'}), 500


# ---------------------------------------------------------------------------
# Integrales
# ---------------------------------------------------------------------------

def integral_exacta(texto, a, b, simbolica=True):
    """Valor de ∫ₐᵇ f(x) dx con 30 dígitos (mpmath) y, si se puede, su forma cerrada.

    La usan esta ruta y la comparativa de integración, así todas las páginas
    miden el error contra la misma referencia.
    """
    expresion, simbolos = _expresion(texto)
    x = simbolos['x']

    funcion = sp.lambdify(x, expresion, modules='mpmath')
    with _precision, mpmath.workdps(DIGITOS + 5):
        try:
            valor, error_quad = mpmath.quad(funcion, [a, b], error=True)
        except Exception as error:  # noqa: BLE001
            raise ErrorReferencia(f'No se pudo integrar f(x) con alta precisión en [{a:g}, {b:g}].') from error
        if isinstance(valor, mpmath.mpc):
            if abs(valor.imag) > mpmath.mpf(10) ** -20 * max(1, abs(valor.real)):
                raise ErrorReferencia('La integral no es un número real (f(x) sale de su dominio en el intervalo).')
            valor = valor.real
        confiable = error_quad < mpmath.mpf(10) ** -15 * max(1, abs(valor))
        decimal = _texto_decimal(valor)
        exacto = float(valor)

    primitiva = definida = None
    if simbolica:
        def buscar():
            candidata = sp.integrate(expresion, (x, numero_reconocido(a), numero_reconocido(b)))
            if candidata.has(sp.Integral) or not candidata.is_number:
                return None, None
            if not _cerca(complex(candidata.evalf(DIGITOS)), exacto, 1e-12):
                return None, None
            indefinida = sp.integrate(expresion, x)
            return (None if indefinida.has(sp.Integral) else indefinida), candidata

        primitiva, definida = con_limite(buscar) or (None, None)

    return {
        'valor': exacto,
        'decimal': decimal,
        'cerrada': formato(definida, maximo=60) if definida is not None else None,
        'primitiva': formato(primitiva, maximo=90) if primitiva is not None else None,
        'confiable': bool(confiable),
    }


@blueprint.route('/integral', methods=['POST'])
def integral():
    try:
        datos = request.get_json(force=True, silent=True) or {}
        a = leer_numero(datos.get('a'), 'Punto a', ErrorReferencia)
        b = leer_numero(datos.get('b'), 'Punto b', ErrorReferencia)
        aproximacion = leer_numero(datos.get('aproximacion'), 'Aproximación', ErrorReferencia)
        exacta = integral_exacta(datos.get('funcion'), a, b)
        return jsonify({'exacta': exacta, 'aproximacion': aproximacion, **errores(aproximacion, exacta['valor'])})
    except (ErrorReferencia, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'No se pudo calcular la referencia exacta: {error}'}), 500


# ---------------------------------------------------------------------------
# Ecuaciones diferenciales
# ---------------------------------------------------------------------------

def _solucion_cerrada(expresion, t, y, t0, w0):
    """y(t) exacta con dsolve, o None si no hay o tarda demasiado."""
    Y = sp.Function('Y')
    t0_exacto, w0_exacto = numero_exacto(t0), numero_exacto(w0)

    def resolver():
        ecuacion = sp.Eq(Y(t).diff(t), expresion.subs(y, Y(t)))
        solucion = sp.dsolve(ecuacion, Y(t), ics={Y(t0_exacto): w0_exacto})
        soluciones = solucion if isinstance(solucion, list) else [solucion]
        for candidata in soluciones:
            lado = candidata.rhs
            if lado.has(sp.Integral, sp.Function('Y')) or lado.free_symbols - {t}:
                continue
            if _cerca(complex(lado.subs(t, t0_exacto).evalf(20)), w0, 1e-10):
                return sp.simplify(lado) if sp.count_ops(lado) < 40 else lado
        return None

    return con_limite(resolver)


def _rk4_referencia(f, t0, w0, tiempos):
    """Referencia numérica: RK4 con un paso muy fino entre cada punto pedido.

    Se resuelve con paso h y con h/2; la diferencia estima el error de la propia
    referencia (debe ser mucho menor que el error del método que se evalúa).
    """
    def resolver(pasos_por_unidad):
        valores, t, w = [], t0, w0
        for objetivo in tiempos:
            pasos = max(1, math.ceil(abs(objetivo - t) * pasos_por_unidad))
            h = (objetivo - t) / pasos
            for _ in range(pasos):
                k1 = f(t, w)
                k2 = f(t + h / 2, w + h / 2 * k1)
                k3 = f(t + h / 2, w + h / 2 * k2)
                k4 = f(t + h, w + h * k3)
                w += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
                t += h
            t = objetivo
            valores.append(w)
        return valores

    fino = resolver(2000)
    grueso = resolver(1000)
    estimacion = max((abs(a - b) for a, b in zip(fino, grueso)), default=0.0)
    return fino, estimacion


def edo_exacta(texto, t0, w0, tiempos):
    """y(tᵢ) exacta para cada t pedido: con dsolve si hay forma cerrada, si no con RK4 fino.

    Devuelve (valores, info) con info = {solucion, fuente, errorReferencia}.
    Los tiempos deben ir en orden a partir de t0 (como los produce un método).
    """
    expresion, simbolos = _expresion(texto, variables=('t', 'y'), nombre='f(t, y)')
    t, y = simbolos['t'], simbolos['y']
    cerrada = _solucion_cerrada(expresion, t, y, t0, w0)

    if cerrada is not None:
        evaluar = sp.lambdify(t, cerrada, modules='mpmath')
        with _precision, mpmath.workdps(DIGITOS):
            exactos = [float(mpmath.re(evaluar(tp))) for tp in tiempos]
        return exactos, {'solucion': formato(cerrada, maximo=90), 'fuente': 'sympy', 'errorReferencia': 0.0}

    avance = sorted(tiempos) == list(tiempos) and all(tp >= t0 for tp in tiempos)
    retroceso = sorted(tiempos, reverse=True) == list(tiempos) and all(tp <= t0 for tp in tiempos)
    if not (avance or retroceso):
        raise ErrorReferencia('Los puntos t deben ir en orden a partir de t0.')
    exactos, error_referencia = _rk4_referencia(crear_funcion_edo(texto), t0, w0, list(tiempos))
    return exactos, {'solucion': None, 'fuente': 'rk4', 'errorReferencia': error_referencia}


@blueprint.route('/edo', methods=['POST'])
def edo():
    try:
        datos = request.get_json(force=True, silent=True) or {}
        t0 = leer_numero(datos.get('t0'), 'Punto t0', ErrorReferencia)
        w0 = leer_numero(datos.get('w0'), 'Valor inicial y(t0)', ErrorReferencia)
        crudos = datos.get('puntos')
        if not isinstance(crudos, list) or not crudos:
            raise ErrorReferencia('Faltan los puntos (t, w) del método.')
        puntos = [
            (leer_numero(p.get('t'), f't{i}', ErrorReferencia), leer_numero(p.get('w'), f'w{i}', ErrorReferencia))
            for i, p in enumerate(crudos[:MAX_PUNTOS_EDO]) if isinstance(p, dict)
        ]

        tiempos = [tp for tp, _ in puntos]
        exactos, info = edo_exacta(datos.get('funcion'), t0, w0, tiempos)

        filas = [
            {'t': tp, 'w': wp, 'y': ye, **errores(wp, ye)}
            for (tp, wp), ye in zip(puntos, exactos)
        ]
        final = filas[-1]
        return jsonify({
            'exacta': {
                **info,
                'valor': final['y'],
                'decimal': mpmath.nstr(mpmath.mpf(final['y']), 16),
            },
            'aproximacion': final['w'],
            'errorAbsoluto': final['errorAbsoluto'],
            'errorRelativo': final['errorRelativo'],
            'digitos': final['digitos'],
            'errorMaximo': max(fila['errorAbsoluto'] for fila in filas),
            'puntos': filas,
        })
    except (ErrorReferencia, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'No se pudo calcular la referencia exacta: {error}'}), 500
