"""
Fractales de Newton: cuencas de atracción de Newton-Raphson en el plano complejo.

Newton-Raphson zₙ₊₁ = zₙ − f(zₙ)/f'(zₙ) también funciona con números
complejos. Si se toma CADA punto del plano como valor inicial z₀ y se pinta
del color de la raíz a la que converge, aparecen las "cuencas de atracción";
sus fronteras son fractales. Es la versión visual de algo que se ve en la
tabla de Newton: el resultado depende muchísimo del valor inicial.

Pintar una imagen de 600×600 son 360 000 corridas de Newton; hacerlo en
Python tardaría demasiado. Por eso este archivo solo PREPARA la función:
la valida con el parser seguro, la deriva con SymPy y devuelve f y f' como
árboles JSON (ver `comun/simbolico.a_arbol`). El navegador compila esos
árboles a aritmética compleja y pinta el fractal (js/fractal-newton.js).
En ningún momento se ejecuta texto del usuario como código.

Además se buscan las raíces con SymPy (si es un polinomio, todas) para
mostrarlas en la leyenda con su valor exacto.
"""

import re

import sympy as sp
from flask import Blueprint, jsonify, request

from metodos.comun.parser_funciones import ErrorFuncion
from metodos.comun.simbolico import a_arbol, expresion_sympy, formato

blueprint = Blueprint('fractal_newton', __name__, url_prefix='/api/fractal-newton')

GRADO_MAXIMO_RAICES = 12


class ErrorFractal(Exception):
    """La función no se puede usar para el fractal."""


def _raices_polinomio(expresion, x):
    """Todas las raíces si f es un polinomio de grado razonable; si no, []."""
    try:
        polinomio = sp.Poly(expresion, x)
    except sp.PolynomialError:
        return []
    if polinomio.degree() < 1 or polinomio.degree() > GRADO_MAXIMO_RAICES:
        return []
    exactas = sp.roots(polinomio, multiple=True) if polinomio.degree() <= 4 else []
    raices = []
    for raiz in polinomio.nroots(n=15, maxsteps=200):
        valor = complex(raiz)
        texto = None
        for exacta in exactas:
            if abs(complex(exacta.evalf(20)) - valor) < 1e-9:
                texto = formato(exacta, maximo=28)
                break
        raices.append({'re': valor.real, 'im': valor.imag, 'texto': _en_z(texto or _decimal(valor))})
    return raices


def _decimal(valor):
    real = f'{valor.real:.6g}'.replace('-', '−')
    if abs(valor.imag) < 1e-12:
        return real
    signo = '+' if valor.imag >= 0 else '−'
    return f'{real} {signo} {abs(valor.imag):.6g}i'


def _en_z(texto):
    """Los textos se muestran con la variable z (la del plano complejo)."""
    # Sin \b: "x³" no tiene límite de palabra entre x y ³ (³ cuenta como dígito).
    return re.sub(r'(?<![A-Za-z_])x(?![A-Za-z_])', 'z', texto) if texto else texto


@blueprint.route('/preparar', methods=['POST'])
def preparar():
    try:
        datos = request.get_json(force=True, silent=True) or {}
        # En el plano complejo se escribe f(z): z se trata igual que x.
        texto = re.sub(r'\bz\b', 'x', str(datos.get('funcion') or ''))
        expresion, simbolos = expresion_sympy(texto, variables=('x',), nombre_funcion='f(z)')
        x = simbolos['x']

        if not expresion.has(x):
            raise ErrorFractal('f(z) debe depender de z (escríbela con la variable x o z).')
        if expresion.has(sp.Mod, sp.floor, sp.ceiling):
            raise ErrorFractal('%, floor() y ceil() no se pueden usar en el plano complejo.')

        derivada = sp.diff(expresion, x)
        if derivada == 0:
            raise ErrorFractal("f'(z) es cero: Newton-Raphson no puede avanzar.")

        try:
            raices = _raices_polinomio(expresion, x)
        except Exception:  # noqa: BLE001 - la leyenda puede vivir sin ellas
            raices = []

        return jsonify({
            'f': a_arbol(expresion, x),
            'df': a_arbol(derivada, x),
            'fTexto': _en_z(formato(expresion, maximo=80)),
            'dfTexto': _en_z(formato(derivada, maximo=80)),
            'raices': raices,
        })
    except (ErrorFractal, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'No se pudo preparar el fractal: {error}'}), 500
