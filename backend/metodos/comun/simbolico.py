"""
Puente entre el parser seguro de funciones y SymPy.

El texto de la función se valida SIEMPRE con `parser_funciones._preparar_arbol`
(el mismo filtro de seguridad que usan todos los métodos) y solo después se
traduce, nodo por nodo, a una expresión de SymPy. Nunca se llama a
`sympify` sobre el texto del usuario.

A diferencia de la traducción de Taylor (que usa Float a propósito), aquí los
números se traducen de forma EXACTA: 0.5 -> 1/2, 2 -> 2. Así SymPy puede dar
formas cerradas como √2 o 2π en lugar de 1.41421356...

Lo usan:
- `referencia_exacta.py`: solución exacta para el panel de errores.
- `fractal_newton.py`: f(z) y f'(z) como árbol JSON para el navegador.
- Newton-Raphson, Euler y Taylor: mostrar f'(x) y las derivadas legibles.
"""

import ast
import math
import re
from decimal import Decimal

import sympy as sp

from metodos.comun.parser_funciones import ErrorFuncion, _preparar_arbol

FUNCIONES_SYMPY = {
    'sin': sp.sin, 'cos': sp.cos, 'tan': sp.tan,
    'asin': sp.asin, 'acos': sp.acos, 'atan': sp.atan,
    'sinh': sp.sinh, 'cosh': sp.cosh, 'tanh': sp.tanh,
    'exp': sp.exp, 'log': sp.log, 'ln': sp.log,
    'log10': lambda a: sp.log(a, 10), 'log2': lambda a: sp.log(a, 2),
    'sqrt': sp.sqrt, 'abs': sp.Abs, 'fabs': sp.Abs,
    'floor': sp.floor, 'ceil': sp.ceiling,
}

EXPONENTE_EXACTO_MAXIMO = 64


def numero_exacto(valor):
    """float/int -> número exacto de SymPy usando su escritura decimal (0.1 -> 1/10)."""
    if isinstance(valor, bool):
        raise ErrorFuncion('La función solo puede contener números y operaciones matemáticas.')
    if isinstance(valor, int):
        return sp.Integer(valor)
    if not math.isfinite(valor):
        raise ErrorFuncion('La función contiene un número demasiado grande.')
    numerador, denominador = Decimal(repr(float(valor))).as_integer_ratio()
    return sp.Rational(numerador, denominador)


def numero_reconocido(valor):
    """Como `numero_exacto`, pero reconoce π, e y sus fracciones simples.

    Sirve para límites de integración: si el usuario escribe 3.141592653589793
    se integra hasta π (y la forma cerrada sale "2" y no "1 − cos(31415.../10¹⁵)").
    """
    exacto = numero_exacto(valor)
    if len(sp.sstr(exacto)) <= 12:
        return exacto
    # Se acepta π (o e) si coincide en todas las cifras que se escribieron:
    # 3.14159265359 tiene 11 decimales, así que basta con |π − valor| < 5·10⁻¹².
    decimales = len(repr(float(valor)).split('.')[1]) if '.' in repr(float(valor)) else 0
    tolerancia = max(0.5 * 10 ** -decimales, 1e-14 * max(1.0, abs(valor)))
    candidato = sp.nsimplify(sp.Float(valor, 17), [sp.pi, sp.E], tolerance=tolerancia)
    if len(sp.sstr(candidato)) <= 12 and abs(float(candidato) - valor) <= tolerancia:
        return candidato
    return exacto


def _potencia(base, exponente):
    # 9**9**9 en enteros exactos dejaría al servidor calculando "para siempre":
    # si ambos son números y el exponente no es un entero pequeño, se usa float.
    if base.is_Number and exponente.is_Number:
        if exponente.is_Integer and abs(int(exponente)) <= EXPONENTE_EXACTO_MAXIMO:
            return sp.Pow(base, exponente)
        try:
            return sp.Float(float(base) ** float(exponente))
        except (OverflowError, ZeroDivisionError, TypeError) as error:
            raise ErrorFuncion('La función contiene una potencia demasiado grande o indefinida.') from error
    return sp.Pow(base, exponente)


def _traducir(nodo, simbolos):
    if isinstance(nodo, ast.Constant):
        return numero_exacto(nodo.value)

    if isinstance(nodo, ast.Name):
        if nodo.id in simbolos:
            return simbolos[nodo.id]
        if nodo.id == 'e':
            return sp.E
        if nodo.id == 'pi':
            return sp.pi
        raise ErrorFuncion(f'"{nodo.id}" es una función: escríbela con paréntesis, por ejemplo {nodo.id}(x).')

    if isinstance(nodo, ast.UnaryOp):
        operando = _traducir(nodo.operand, simbolos)
        return -operando if isinstance(nodo.op, ast.USub) else operando

    if isinstance(nodo, ast.BinOp):
        izquierda = _traducir(nodo.left, simbolos)
        derecha = _traducir(nodo.right, simbolos)
        operador = nodo.op
        if isinstance(operador, ast.Add):
            return izquierda + derecha
        if isinstance(operador, ast.Sub):
            return izquierda - derecha
        if isinstance(operador, ast.Mult):
            return izquierda * derecha
        if isinstance(operador, ast.Div):
            return izquierda / derecha
        if isinstance(operador, ast.Mod):
            return sp.Mod(izquierda, derecha)
        if isinstance(operador, ast.Pow):
            return _potencia(izquierda, derecha)

    if isinstance(nodo, ast.Call):
        if len(nodo.args) != 1:
            raise ErrorFuncion(f'{nodo.func.id}() recibe exactamente un argumento.')
        return FUNCIONES_SYMPY[nodo.func.id](_traducir(nodo.args[0], simbolos))

    raise ErrorFuncion('La función contiene una expresión no permitida.')


def expresion_sympy(texto, variables=('x',), nombre_funcion='f(x)', real=False):
    """Texto validado -> (expresión de SymPy, {nombre: símbolo})."""
    nodo = _preparar_arbol(texto, variables=variables, nombre_funcion=nombre_funcion)
    simbolos = {nombre: sp.Symbol(nombre, real=real) for nombre in variables}
    return _traducir(nodo, simbolos), simbolos


# ---------------------------------------------------------------------------
# Texto legible: 3·x² − 2, √2, 2π
# ---------------------------------------------------------------------------

_SUPERINDICES = str.maketrans('0123456789-', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻')


def formato(expresion, maximo=120):
    """Expresión de SymPy -> texto corto y legible (None si queda demasiado largo)."""
    texto = sp.sstr(expresion)
    texto = re.sub(r'\*\*\((-?\d+)\)', r'^\1', texto)
    texto = re.sub(r'\*\*(-?\d+)\b', lambda m: m.group(1).translate(_SUPERINDICES), texto)
    texto = texto.replace('**', '^').replace('*', '·')
    texto = re.sub(r'\bsqrt\(', '√(', texto)
    texto = re.sub(r'\bpi\b', 'π', texto)
    texto = re.sub(r'\bE\b', 'e', texto)
    texto = re.sub(r'\bI\b', 'i', texto)
    texto = re.sub(r'\blog\(', 'ln(', texto)
    texto = re.sub(r'√\((\d+)\)', r'√\1', texto)
    texto = texto.replace(' - ', ' − ')
    if texto.startswith('-'):
        texto = '−' + texto[1:]
    return texto if len(texto) <= maximo else None


def derivada_legible(texto, variable='x'):
    """Texto de f -> texto de f' simplificado, o None si no se puede."""
    try:
        expresion, simbolos = expresion_sympy(texto, variables=(variable,))
        return formato(sp.diff(expresion, simbolos[variable]))
    except Exception:  # noqa: BLE001 - solo es para mostrar
        return None


# ---------------------------------------------------------------------------
# Árbol JSON para evaluar f(z) en el navegador (fractales de Newton)
# ---------------------------------------------------------------------------

FUNCIONES_ARBOL = {
    sp.sin: 'sin', sp.cos: 'cos', sp.tan: 'tan',
    sp.asin: 'asin', sp.acos: 'acos', sp.atan: 'atan',
    sp.sinh: 'sinh', sp.cosh: 'cosh', sp.tanh: 'tanh',
    sp.exp: 'exp', sp.log: 'log', sp.Abs: 'abs',
}


def a_arbol(expresion, variable):
    """Expresión de SymPy -> árbol JSON con nodos:

        {"t": "n", "re": .., "im": ..}     número (real o complejo)
        {"t": "x"}                          la variable
        {"t": "+", "a": [hijos]}            suma n-aria
        {"t": "*", "a": [hijos]}            producto n-ario
        {"t": "^", "a": base, "b": exp}     potencia
        {"t": "f", "f": "sin", "a": arg}    función de una variable
    """

    if expresion == variable:
        return {'t': 'x'}
    if expresion.is_number:
        valor = complex(expresion.evalf(17))
        if not (math.isfinite(valor.real) and math.isfinite(valor.imag)):
            raise ErrorFuncion('La función contiene un valor infinito o indefinido.')
        return {'t': 'n', 're': valor.real, 'im': valor.imag}
    if isinstance(expresion, sp.Add):
        return {'t': '+', 'a': [a_arbol(arg, variable) for arg in expresion.args]}
    if isinstance(expresion, sp.Mul):
        return {'t': '*', 'a': [a_arbol(arg, variable) for arg in expresion.args]}
    if isinstance(expresion, sp.Pow):
        base, exponente = expresion.args
        return {'t': '^', 'a': a_arbol(base, variable), 'b': a_arbol(exponente, variable)}
    if expresion.func in FUNCIONES_ARBOL and len(expresion.args) == 1:
        return {'t': 'f', 'f': FUNCIONES_ARBOL[expresion.func], 'a': a_arbol(expresion.args[0], variable)}
    raise ErrorFuncion(
        f'{expresion.func.__name__}() no se puede evaluar en el plano complejo; '
        'usa funciones algebraicas, trigonométricas, hiperbólicas, exp o log.'
    )
