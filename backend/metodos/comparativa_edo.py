"""
Comparativa de métodos para EDO de valor inicial  y' = f(t, y),  y(t₀) = w₀.

Corre Euler, Taylor (órdenes 2 a 4) y los Runge-Kutta del módulo (órdenes 2 a
6) sobre el MISMO problema y los mide lado a lado. No reimplementa nada:
llama a `calcular_euler`, `calcular_taylor` y `resolver_rk`.

Qué se mide
-----------
  error en tₙ y error máximo   contra la solución exacta (dsolve de SymPy) o,
                               si no hay forma cerrada, contra RK4 con paso muy
                               fino (referencia_exacta.edo_exacta).
  evaluaciones de f            Euler: n; RK de s etapas: s·n. Taylor no se
                               puede contar igual (evalúa derivadas totales).
  convergencia                 Se repite con n = 5, 10, 20, ... y se grafica el
                               error en tₙ contra h en log-log. La pendiente es
                               el orden: Euler ≈ 1, RK4 ≈ 4.
"""

import math

from flask import Blueprint, jsonify, request

from metodos.comun.medicion import FuncionContada, digitos_correctos, mediana_ms, pendiente_loglog
from metodos.comun.parser_funciones import ErrorFuncion, crear_funcion_edo
from metodos.comun.validacion import leer_entero_positivo, leer_numero
from metodos.euler import calcular_euler
from metodos.referencia_exacta import ErrorReferencia, edo_exacta
from metodos.runge_kutta import METODOS as TABLAS_RK
from metodos.runge_kutta import resolver_rk
from metodos.taylor import calcular_taylor, crear_expresion_edo

blueprint = Blueprint('comparativa_edo', __name__, url_prefix='/api/comparativa-edo')

MAX_SUBINTERVALOS = 2000
SERIE_N = (5, 10, 20, 40, 80, 160)
PUNTOS_ASINTOTICOS = 4
ORDENES_TAYLOR = (2, 4)
# RK2 de punto medio tiene el mismo orden que Heun: se deja fuera para que la
# comparativa quepa en 8 métodos (8 colores distinguibles en las gráficas).
RK_EXCLUIDOS = ('rk2m',)


class ErrorComparativaEdo(Exception):
    """Entrada inválida para la comparativa."""


def _metodos():
    metodos = [{
        'clave': 'euler', 'nombre': 'Euler', 'orden': 1, 'etapas': 1,
        'resolver': lambda f, ctx, n: calcular_euler(f, ctx['t0'], ctx['tn'], n, ctx['w0'])[1],
    }]
    for orden in ORDENES_TAYLOR:
        metodos.append({
            'clave': f'taylor{orden}', 'nombre': f'Taylor de orden {orden}', 'orden': orden, 'etapas': None,
            'resolver': lambda f, ctx, n, p=orden: calcular_taylor(
                ctx['expresion'], ctx['t'], ctx['y'], ctx['t0'], ctx['tn'], n, ctx['w0'], p)[1],
        })
    for clave, tabla in TABLAS_RK.items():
        if clave in RK_EXCLUIDOS:
            continue
        metodos.append({
            'clave': clave, 'nombre': tabla['nombre'], 'orden': tabla['orden'], 'etapas': len(tabla['b']),
            'resolver': lambda f, ctx, n, c=clave: resolver_rk(f, c, ctx['t0'], ctx['tn'], n, ctx['w0'], True)['iteraciones'],
        })
    return metodos


METODOS = _metodos()
POR_CLAVE = {metodo['clave']: metodo for metodo in METODOS}
PREDETERMINADOS = ['euler', 'taylor2', 'rk2', 'rk4']


def _malla(t0, tn, n):
    h = (tn - t0) / n
    return [tn if i == n else t0 + i * h for i in range(n + 1)]


def _medir_metodo(metodo, f_base, ctx, exactos, exacto_final):
    contada = FuncionContada(f_base)
    filas = metodo['resolver'](contada, ctx, ctx['n'])
    puntos = [(fila['t'], fila['w']) for fila in filas]
    if len(puntos) == ctx['n']:  # RK no incluye la fila 0
        puntos = [(ctx['t0'], ctx['w0'])] + puntos
    errores = [abs(w - y) for (_, w), y in zip(puntos, exactos)]
    aproximacion = puntos[-1][1]
    if not math.isfinite(aproximacion):
        raise ErrorFuncion('La aproximación se volvió infinita.')
    error_final = abs(aproximacion - exacto_final)

    tiempo = mediana_ms(lambda: metodo['resolver'](f_base, ctx, ctx['n']))

    convergencia = []
    for n in SERIE_N:
        try:
            ultima = metodo['resolver'](f_base, ctx, n)[-1]
        except Exception:  # noqa: BLE001
            break
        if math.isfinite(ultima['w']):
            convergencia.append({'n': n, 'h': abs(ctx['tn'] - ctx['t0']) / n, 'error': abs(ultima['w'] - exacto_final)})

    # El orden es un concepto ASINTÓTICO (h → 0): se mide con los pasos más
    # pequeños. Con h grande el método puede ser inestable (problemas rígidos)
    # y esa parte de la curva no dice nada del orden.
    asintotica = convergencia[-PUNTOS_ASINTOTICOS:]
    pendiente = pendiente_loglog([p['h'] for p in asintotica], [p['error'] for p in asintotica])
    escala = max(abs(y) for y in exactos)
    inestable = abs(aproximacion) > 2 * escala + 1e-12
    return {
        'clave': metodo['clave'], 'nombre': metodo['nombre'], 'disponible': True,
        'ordenTeorico': metodo['orden'],
        'detalle': f'{metodo["etapas"]} evaluaciones de f por paso' if metodo['etapas']
                   else f'f y {metodo["orden"] - 1} derivadas totales por paso',
        'aproximacion': aproximacion, 'errorAbsoluto': error_final,
        'errorMaximo': max(errores),
        'digitos': digitos_correctos(error_final, exacto_final),
        'evaluaciones': contada.evaluaciones if metodo['etapas'] else None,
        'tiempoMs': tiempo, 'ordenMedido': pendiente, 'inestable': inestable,
        'h': abs(ctx['tn'] - ctx['t0']) / ctx['n'],
        'errorEnT': [{'t': t, 'w': w, 'error': e} for (t, w), e in zip(puntos, errores)][1:],
        'convergencia': convergencia,
    }


def _ganadores(resultados):
    validos = [r for r in resultados if r.get('disponible')]
    if not validos:
        return {}
    contables = [r for r in validos if r['evaluaciones']]
    resultado = {
        'masPreciso': min(validos, key=lambda r: r['errorAbsoluto'])['clave'],
        'masRapido': min(validos, key=lambda r: r['tiempoMs'])['clave'],
        'mayorOrden': max(validos, key=lambda r: r['ordenMedido'] or 0)['clave'],
    }
    if contables:
        # Precisión por costo: el menor error × evaluaciones (premia llegar lejos gastando poco).
        resultado['masEficiente'] = min(contables, key=lambda r: r['errorAbsoluto'] * r['evaluaciones'])['clave']
    return resultado


@blueprint.route('/metodos', methods=['GET'])
def listar_metodos():
    return jsonify({'metodos': [
        {'clave': m['clave'], 'nombre': m['nombre'], 'orden': m['orden'], 'etapas': m['etapas'],
         'predeterminado': m['clave'] in PREDETERMINADOS}
        for m in METODOS
    ]})


@blueprint.route('/comparar', methods=['POST'])
def comparar():
    try:
        datos = request.get_json(force=True, silent=True) or {}
        t0 = leer_numero(datos.get('t0'), 'Punto t0', ErrorComparativaEdo)
        tn = leer_numero(datos.get('tn'), 'Punto tn', ErrorComparativaEdo)
        w0 = leer_numero(datos.get('w0'), 'Valor inicial y(t0)', ErrorComparativaEdo)
        n = leer_entero_positivo(datos.get('n', 10), 'Subintervalos n', ErrorComparativaEdo)
        if t0 == tn:
            raise ErrorComparativaEdo('Los puntos t0 y tn deben ser distintos.')
        if n > MAX_SUBINTERVALOS:
            raise ErrorComparativaEdo(f'Los subintervalos no pueden pasar de {MAX_SUBINTERVALOS}.')

        seleccion = datos.get('metodos') or PREDETERMINADOS
        if not isinstance(seleccion, list) or not seleccion:
            raise ErrorComparativaEdo('Elige al menos un método.')
        desconocidos = [c for c in seleccion if c not in POR_CLAVE]
        if desconocidos:
            raise ErrorComparativaEdo(f'Método desconocido: {desconocidos[0]}.')

        texto = datos.get('funcion')
        f = crear_funcion_edo(texto)
        expresion, t, y = crear_expresion_edo(texto)
        ctx = {'t0': t0, 'tn': tn, 'w0': w0, 'n': n, 'expresion': expresion, 't': t, 'y': y}

        malla = _malla(t0, tn, n)
        exactos, info = edo_exacta(texto, t0, w0, malla)
        exacto_final = exactos[-1]

        resultados = []
        for clave in seleccion:
            metodo = POR_CLAVE[clave]
            try:
                resultados.append(_medir_metodo(metodo, f, ctx, exactos, exacto_final))
            except Exception as error:  # noqa: BLE001 - un método que falla no tumba a los demás
                resultados.append({'clave': clave, 'nombre': metodo['nombre'], 'disponible': False, 'motivo': str(error)})

        return jsonify({
            'exacta': {**info, 'valor': exacto_final, 'tn': tn},
            'solucionEnMalla': [{'t': tp, 'y': yp} for tp, yp in zip(malla, exactos)],
            'resultados': resultados,
            'ganadores': _ganadores(resultados),
        })
    except (ErrorComparativaEdo, ErrorReferencia, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'Error inesperado en la comparativa de EDO: {error}'}), 500
