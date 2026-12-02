"""
Método: Extrapolación de Richardson

Combina varias aproximaciones de baja precisión M(h), M(h/2), M(h/4), ...
de un mismo método base para obtener aproximaciones de mayor orden. Solo
hace falta conocer cómo crece el error del método base en potencias de h:

    Potencias consecutivas  (E = K1·h + K2·h² + ...)   -> q = 2
        Ej.: fórmula de 2 puntos progresiva o regresiva.  O(h) -> O(h²) -> O(h³) ...
    Solo potencias pares    (E = K1·h² + K2·h⁴ + ...)  -> q = 4
        Ej.: fórmula de 2 puntos centrada, trapecio.      O(h²) -> O(h⁴) -> O(h⁶) ...

Tabla triangular (fila k usa el paso h/2^k, columna j es la j-ésima extrapolación):

    R(k,0) = M(h/2^k)
    R(k,j) = R(k,j-1) + [R(k,j-1) - R(k-1,j-1)] / (q^j - 1)

Criterio de paro (el usuario elige uno):
    "fila":     |R(k,k) - R(k,k-1)| <= tolerancia   (las dos últimas de la fila;
                es el que usa el ejemplo resuelto de los apuntes)
    "diagonal": |R(k,k) - R(k-1,k-1)| <= tolerancia (dos valores consecutivos
                de la diagonal principal)

Hay dos formas de dar los datos:

- "funcion": el usuario escribe f(x), el punto x0, el paso inicial h y la
             fórmula base de derivación; el método aproxima f'(x0). La derivada
             exacta se calcula de forma simbólica (`comun/derivador.py`) para
             medir el error real, si la función lo permite.
- "valores": el usuario escribe directamente las aproximaciones M(h),
             M(h/2), ... de cualquier método y el tipo de error; opcionalmente
             el valor real para medir el error.

Este archivo es independiente del resto de los métodos: si algo falla
aquí, no afecta a los demás.
"""

import math
import re

from flask import Blueprint, jsonify, request

from metodos.comun.derivador import ErrorDerivada, crear_funcion_y_derivada
from metodos.comun.parser_funciones import ErrorFuncion, crear_funcion
from metodos.comun.validacion import leer_numero

blueprint = Blueprint('richardson', __name__, url_prefix='/api/richardson')

MODOS = ('funcion', 'valores')

# fórmula -> (nombre, q, orden del método base, texto de la fórmula)
FORMULAS = {
    'progresiva': ('2 puntos progresiva', 2, 1, 'M(h) = [f(x₀ + h) − f(x₀)] / h'),
    'regresiva': ('2 puntos regresiva', 2, 1, 'M(h) = [f(x₀) − f(x₀ − h)] / h'),
    'centrada': ('2 puntos centrada', 4, 2, 'M(h) = [f(x₀ + h) − f(x₀ − h)] / (2h)'),
}

# tipo de error -> (nombre, q, orden del método base)
TIPOS_ERROR = {
    'consecutivas': ('potencias consecutivas', 2, 1),
    'pares': ('solo potencias pares', 4, 2),
}

CRITERIOS = {
    'fila': '|R(k,k) − R(k,k−1)|',
    'diagonal': '|R(k,k) − R(k−1,k−1)|',
}

MIN_NIVELES = 2
MAX_NIVELES = 15
# Con muchas filas la tabla de sustituciones se vuelve enorme; a partir de
# aquí solo se muestran las primeras filas de cada columna.
MAX_FILAS_SUSTITUCION = 8

COLORES_COLUMNAS = ['#f2a4a0', '#4fd1c5', '#b892f0', '#f5b971', '#86d9a0', '#7cb8f2', '#e58fc4', '#c9d17a']


class ErrorRichardson(Exception):
    """Se lanza cuando la entrada del usuario no es válida."""


def _numero(valor, nombre):
    return leer_numero(valor, nombre, ErrorRichardson)


def _numero_opcional(valor, nombre):
    if valor is None or str(valor).strip() == '':
        return None
    return _numero(valor, nombre)


def _leer_lista(texto, nombre):
    partes = [p for p in re.split(r'[,;\s]+', str(texto or '').strip()) if p]
    if not partes:
        raise ErrorRichardson(f'Escribe los {nombre} separados por comas.')
    return [_numero(p, f'{nombre} (valor {i + 1})') for i, p in enumerate(partes)]


def _leer_niveles(valor):
    numero = _numero(valor, 'Filas máximas')
    if not float(numero).is_integer() or numero < MIN_NIVELES or numero > MAX_NIVELES:
        raise ErrorRichardson(f'Las filas máximas deben ser un entero entre {MIN_NIVELES} y {MAX_NIVELES}.')
    return int(numero)


# ---------------------------------------------------------------------------
# Formato
# ---------------------------------------------------------------------------

_SUBINDICES = str.maketrans('0123456789', '₀₁₂₃₄₅₆₇₈₉')
_SUPERINDICES = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')


def _sub(numero):
    return str(numero).translate(_SUBINDICES)


def _sup(numero):
    return str(numero).translate(_SUPERINDICES)


def _num(valor):
    """Número con 9 cifras significativas y sin ceros sobrantes."""
    texto = f'{valor:.9g}'
    return '0' if texto in ('-0', '') else texto


def _orden(potencia):
    return 'O(h)' if potencia == 1 else f'O(h{_sup(potencia)})'


def _orden_columna(j, q, orden_base):
    """Orden de la columna j: q = 2 sube de uno en uno, q = 4 de dos en dos."""
    return orden_base + j * (1 if q == 2 else 2)


def _nombre_columna(j):
    """M(h) para la base y M₂, M₃, ... para las extrapolaciones (como en los apuntes)."""
    return 'M' if j == 0 else f'M{_sub(j + 1)}'


# ---------------------------------------------------------------------------
# Método base y tabla
# ---------------------------------------------------------------------------

def _base_derivada(f, formula, x0, h):
    """Devuelve (M(h), texto de la sustitución)."""
    try:
        if formula == 'progresiva':
            f1, f0 = f(x0 + h), f(x0)
            valor = (f1 - f0) / h
            texto = (f'[f({_num(x0 + h)}) − f({_num(x0)})] / {_num(h)} = '
                     f'({_num(f1)} − {_num(f0)}) / {_num(h)}')
        elif formula == 'regresiva':
            f0, fm = f(x0), f(x0 - h)
            valor = (f0 - fm) / h
            texto = (f'[f({_num(x0)}) − f({_num(x0 - h)})] / {_num(h)} = '
                     f'({_num(f0)} − {_num(fm)}) / {_num(h)}')
        else:
            f1, fm = f(x0 + h), f(x0 - h)
            valor = (f1 - fm) / (2 * h)
            texto = (f'[f({_num(x0 + h)}) − f({_num(x0 - h)})] / (2·{_num(h)}) = '
                     f'({_num(f1)} − {_num(fm)}) / {_num(2 * h)}')
    except ErrorFuncion as error:
        raise ErrorRichardson(f'No se pudo evaluar la fórmula base con h = {h:g}: {error}') from error

    if not math.isfinite(valor):
        raise ErrorRichardson(f'La fórmula base no produjo un número finito con h = {h:g}.')
    return valor, texto


def richardson(siguiente_base, q, tolerancia, criterio, max_filas):
    """Construye la tabla fila por fila hasta cumplir el criterio de paro.

    `siguiente_base(k)` devuelve M(h/2^k) (o None si ya no hay más valores).
    Regresa (filas, convergio). Cada fila: dict con k, r (R(k,0..k)) y diferencia.
    """
    filas = []
    convergio = False

    for k in range(max_filas):
        base = siguiente_base(k)
        if base is None:
            break

        r = [base]
        for j in range(1, k + 1):
            r.append(r[j - 1] + (r[j - 1] - filas[k - 1]['r'][j - 1]) / (q ** j - 1))

        diferencia = None
        if k >= 1:
            anterior = r[k - 1] if criterio == 'fila' else filas[k - 1]['r'][k - 1]
            diferencia = abs(r[k] - anterior)
        filas.append({'k': k, 'r': r, 'diferencia': diferencia})

        if diferencia is not None and diferencia <= tolerancia:
            convergio = True
            break

    return filas, convergio


# ---------------------------------------------------------------------------
# Procedimiento paso a paso
# ---------------------------------------------------------------------------

def _secciones(filas, hs, q, orden_base, sustituciones_base):
    """Sustituciones numéricas agrupadas por columna, como en los apuntes."""
    secciones = []
    recorte = len(filas) > MAX_FILAS_SUSTITUCION

    lineas = []
    for k, fila in enumerate(filas[:MAX_FILAS_SUSTITUCION]):
        detalle = f' = {sustituciones_base[k]}' if sustituciones_base else ''
        lineas.append(f'M({_num(hs[k])}){detalle} = {_num(fila["r"][0])}')
    secciones.append({'titulo': f'Paso 1 · Columna base {_orden(orden_base)}: M(h) con h, h/2, h/4, …', 'lineas': lineas})

    for j in range(1, len(filas)):
        denominador = q ** j - 1
        base_texto = '2' if q == 2 else '4'
        nombre = _nombre_columna(j)
        lineas = []
        for k in range(j, min(len(filas), MAX_FILAS_SUSTITUCION)):
            actual = filas[k]['r'][j - 1]
            previo = filas[k - 1]['r'][j - 1]
            lineas.append(
                f'{nombre}({_num(hs[k])}) = {_num(actual)} + ({_num(actual)} − {_num(previo)}) / {denominador} '
                f'= {_num(filas[k]["r"][j])}'
            )
        if lineas:
            secciones.append({
                'titulo': (
                    f'Columna {_orden(_orden_columna(j, q, orden_base))} · '
                    f'denominador {base_texto}{_sup(j)} − 1 = {denominador}'
                ),
                'lineas': lineas,
            })

    if recorte:
        secciones.append({
            'titulo': 'Nota',
            'lineas': [f'Se muestran las sustituciones de las primeras {MAX_FILAS_SUSTITUCION} filas; '
                       'la tabla de abajo tiene todas.'],
        })
    return secciones


def _tabla(filas, hs, q, orden_base, criterio, exacta):
    n = len(filas)
    columnas = ['k', 'h', f'M(h) · {_orden(orden_base)}']
    columnas += [f'{_nombre_columna(j)} · {_orden(_orden_columna(j, q, orden_base))}' for j in range(1, n)]
    columnas.append(f'Criterio {CRITERIOS[criterio]}')
    if exacta is not None:
        columnas.append('Error real |VR − R(k,k)|')

    tabla = []
    for k, fila in enumerate(filas):
        valores = [k, hs[k]] + [fila['r'][j] if j <= k else None for j in range(n)]
        valores.append(fila['diferencia'])
        if exacta is not None:
            valores.append(abs(exacta - fila['r'][k]))
        tabla.append(valores)

    resaltar = [[k, k + 2] for k in range(n)]
    return columnas, tabla, resaltar


# ---------------------------------------------------------------------------
# Gráficas
# ---------------------------------------------------------------------------

def _graficas(filas, hs, q, orden_base, exacta):
    convergencia = {
        'base': [{'x': k, 'y': fila['r'][0]} for k, fila in enumerate(filas)],
        'diagonal': [{'x': k, 'y': fila['r'][k]} for k, fila in enumerate(filas)],
        'exacta': None,
    }
    if exacta is not None:
        convergencia['exacta'] = [{'x': 0, 'y': exacta}, {'x': len(filas) - 1, 'y': exacta}]

    errores = None
    if exacta is not None:
        errores = []
        for j in range(min(len(filas), len(COLORES_COLUMNAS))):
            puntos = []
            for k in range(j, len(filas)):
                error = abs(exacta - filas[k]['r'][j])
                puntos.append({'x': math.log10(hs[k]), 'y': math.log10(error)} if error > 0 else None)
            if any(puntos):
                errores.append({
                    'etiqueta': f'{_nombre_columna(j)} · {_orden(_orden_columna(j, q, orden_base))}',
                    'color': COLORES_COLUMNAS[j],
                    'puntos': puntos,
                })
        if not errores:
            errores = None

    return {'convergencia': convergencia, 'errores': errores}


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------

@blueprint.route('/calcular', methods=['POST'])
def calcular():
    try:
        datos = request.get_json(force=True, silent=True) or {}

        modo = str(datos.get('modo') or 'funcion').strip().lower()
        if modo not in MODOS:
            raise ErrorRichardson('Modo no válido. Elige Función f(x) o Valores M(h).')

        criterio = str(datos.get('criterio') or 'fila').strip().lower()
        if criterio not in CRITERIOS:
            raise ErrorRichardson('Criterio de paro no válido.')

        tolerancia = _numero(datos.get('tolerancia'), 'Error máximo (tolerancia)')
        if tolerancia <= 0:
            raise ErrorRichardson('El error máximo debe ser mayor que 0.')

        h = _numero(datos.get('h'), 'Paso inicial h')
        if h <= 0:
            raise ErrorRichardson('El paso inicial h debe ser mayor que 0.')

        sustituciones_base = []

        if modo == 'funcion':
            formula = str(datos.get('formula') or 'progresiva').strip().lower()
            if formula not in FORMULAS:
                raise ErrorRichardson('Fórmula base no válida. Elige progresiva, regresiva o centrada.')
            nombre_base, q, orden_base, texto_formula = FORMULAS[formula]

            x0 = _numero(datos.get('x0'), 'Punto x₀')
            max_filas = _leer_niveles(datos.get('maxFilas'))

            # La derivada exacta es solo una referencia: si la función no se puede
            # derivar simbólicamente, el método sigue funcionando sin ella.
            exacta = None
            try:
                f, f_prima = crear_funcion_y_derivada(datos.get('funcion'))
                try:
                    exacta = f_prima(x0)
                except ErrorFuncion:
                    exacta = None
            except ErrorDerivada:
                f = crear_funcion(datos.get('funcion'))

            def siguiente_base(k):
                valor, texto = _base_derivada(f, formula, x0, h / 2 ** k)
                sustituciones_base.append(texto)
                return valor

            objetivo = f"f′({_num(x0)})"
        else:
            tipo = str(datos.get('tipoError') or 'consecutivas').strip().lower()
            if tipo not in TIPOS_ERROR:
                raise ErrorRichardson('Tipo de error no válido. Elige potencias consecutivas o solo pares.')
            nombre_base, q, orden_base = TIPOS_ERROR[tipo]
            texto_formula = None
            formula = None
            x0 = None

            valores = _leer_lista(datos.get('valores'), 'valores M(h)')
            if len(valores) < MIN_NIVELES:
                raise ErrorRichardson('Escribe al menos 2 aproximaciones: M(h) y M(h/2).')
            if len(valores) > MAX_NIVELES:
                raise ErrorRichardson(f'Escribe como máximo {MAX_NIVELES} aproximaciones.')
            max_filas = len(valores)
            exacta = _numero_opcional(datos.get('exacta'), 'Valor real (VR)')

            def siguiente_base(k):
                return valores[k] if k < len(valores) else None

            objetivo = 'VR'

        filas, convergio = richardson(siguiente_base, q, tolerancia, criterio, max_filas)
        hs = [h / 2 ** k for k in range(len(filas))]

        ultima = filas[-1]
        aproximacion = ultima['r'][-1]
        if not math.isfinite(aproximacion):
            raise ErrorRichardson('La extrapolación no produjo un número finito. Revisa los datos.')

        orden_final = _orden(_orden_columna(len(filas) - 1, q, orden_base))
        columnas, tabla, resaltar = _tabla(filas, hs, q, orden_base, criterio, exacta)
        secciones = _secciones(filas, hs, q, orden_base, sustituciones_base if modo == 'funcion' else None)

        if convergio:
            mensaje = (
                f'{objetivo} ≈ {aproximacion:.10f}  (Richardson sobre {nombre_base}, {len(filas)} filas, '
                f'orden {orden_final}; {CRITERIOS[criterio]} = {ultima["diferencia"]:.3e} ≤ {tolerancia:g})'
            )
        else:
            diferencia = ultima['diferencia']
            texto_dif = f'{diferencia:.3e}' if diferencia is not None else '—'
            mensaje = (
                f'{objetivo} ≈ {aproximacion:.10f}  No se alcanzó el error máximo con {len(filas)} filas '
                f'({CRITERIOS[criterio]} = {texto_dif}). '
                + ('Aumenta las filas máximas o el error máximo.' if modo == 'funcion'
                   else 'Agrega más aproximaciones o aumenta el error máximo.')
            )

        q_texto = '2ᵏ − 1' if q == 2 else '4ᵏ − 1'
        descripcion = (
            f'Cada fila reduce el paso a la mitad. El método base ({nombre_base}) tiene error con '
            f'{"potencias consecutivas" if q == 2 else "solo potencias pares"} de h, así que cada columna usa '
            f'el denominador {q_texto}: R(k,j) = R(k,j−1) + [R(k,j−1) − R(k−1,j−1)] / ({q_texto.replace("ᵏ", "ʲ")}). '
            f'La diagonal (resaltada) es la mejor aproximación de cada fila; el proceso se detiene cuando '
            f'{CRITERIOS[criterio]} ≤ {tolerancia:g}.'
        )

        resumen = f'Mejor aproximación: R({len(filas) - 1},{len(filas) - 1}) = {aproximacion:.10f}  ·  orden {orden_final}'
        if exacta is not None:
            resumen += f'  ·  error real |VR − R| = {abs(exacta - aproximacion):.3e}'

        return jsonify({
            'modo': modo,
            'formula': formula,
            'formulaTexto': texto_formula,
            'metodoBase': nombre_base,
            'q': q,
            'x0': x0,
            'h': h,
            'tolerancia': tolerancia,
            'criterio': criterio,
            'aproximacion': aproximacion,
            'ordenFinal': orden_final,
            'convergio': convergio,
            'diferenciaFinal': ultima['diferencia'],
            'exacta': exacta,
            'errorReal': abs(exacta - aproximacion) if exacta is not None else None,
            'iteraciones': [
                {'k': fila['k'], 'h': hs[k], 'r': fila['r'], 'diferencia': fila['diferencia']}
                for k, fila in enumerate(filas)
            ],
            'pasos': {
                'titulo': 'Tabla triangular de Richardson',
                'descripcion': descripcion,
                'secciones': secciones,
                'columnas': columnas,
                'filas': tabla,
                'resaltar': resaltar,
                'resumen': resumen,
            },
            'grafica': _graficas(filas, hs, q, orden_base, exacta),
            'mensaje': mensaje,
        })
    except (ErrorRichardson, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001 - aislar errores de este método
        return jsonify({'error': f'Error inesperado en la extrapolación de Richardson: {error}'}), 500
