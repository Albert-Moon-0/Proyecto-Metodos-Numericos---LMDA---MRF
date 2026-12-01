"""Pruebas de interpolación, splines, extrapolación y derivación numérica."""

import math

import pytest


# ---------------------------------------------------------------- Lagrange

@pytest.mark.parametrize('metodo', ['lagrange', 'diferencias', 'neville'])
def test_lagrange_reproduce_un_polinomio(ok, metodo):
    # Con 3 nodos, el polinomio interpolante de x² es exactamente x².
    r = ok('lagrange/calcular',
           {'metodo': metodo, 'funcion': 'x^2', 'a': 0, 'b': 2, 'puntos': 3, 'xEvaluar': 1.5})
    assert r['evaluacion']['p'] == pytest.approx(2.25, abs=1e-12)


def test_lagrange_rechaza_un_solo_punto(error):
    error('lagrange/calcular',
          {'metodo': 'lagrange', 'funcion': 'x^2', 'a': 0, 'b': 2, 'puntos': 1, 'xEvaluar': 1})


# ----------------------------------------------------------------- Hermite

@pytest.mark.parametrize('metodo', ['diferencias', 'lagrange'])
def test_hermite_es_exacto_para_cubica_con_dos_nodos(ok, metodo):
    # 2 nodos con f y f' -> grado ≤ 3: reproduce x³ exactamente.
    r = ok('hermite/calcular',
           {'metodo': metodo, 'funcion': 'x^3', 'a': 0, 'b': 1, 'puntos': 2, 'xEvaluar': 0.5})
    assert r['evaluacion']['error'] == pytest.approx(0, abs=1e-12)


def test_hermite_rechaza_metodo_desconocido(error):
    error('hermite/calcular',
          {'metodo': 'xyz', 'funcion': 'x^3', 'a': 0, 'b': 1, 'puntos': 2, 'xEvaluar': 0.5})


# ------------------------------------------------------------ Spline cúbico

def test_spline_reproduce_una_recta(ok):
    r = ok('spline-cubico/calcular', {'funcion': '2*x + 1', 'a': 0, 'b': 2, 'puntos': 4, 'xEvaluar': 0.7})
    assert r['evaluacion']['s'] == pytest.approx(2.4, abs=1e-12)
    assert r['tramos'] == 3


def test_spline_rechaza_un_solo_punto(error):
    error('spline-cubico/calcular', {'funcion': 'x^2', 'a': 0, 'b': 2, 'puntos': 1, 'xEvaluar': 1})


# --------------------------------------------------------------- Richardson

def test_richardson_mejora_la_derivada_de_exp(ok):
    r = ok('richardson/calcular', {
        'modo': 'funcion', 'funcion': 'exp(x)', 'x0': 0, 'formula': 'centrada',
        'h': 0.4, 'tolerancia': 1e-10, 'criterio': 'fila', 'maxFilas': 6,
    })
    assert r['aproximacion'] == pytest.approx(1, abs=1e-9)  # (eˣ)' en 0


def test_richardson_rechaza_criterio_desconocido(error):
    error('richardson/calcular', {
        'modo': 'funcion', 'funcion': 'exp(x)', 'x0': 0, 'formula': 'centrada',
        'h': 0.4, 'tolerancia': 1e-10, 'criterio': 'xyz', 'maxFilas': 6,
    })


# ------------------------------------------------------- Derivación numérica

def test_derivacion_con_funcion_usa_5_puntos(ok):
    # La fórmula de 5 puntos es exacta hasta grado 4: d/dx x³ en 1 = 3.
    r = ok('derivacion-numerica/calcular',
           {'modo': 'funcion', 'metodo': 'auto', 'funcion': 'x^3', 'a': 0, 'b': 2, 'puntos': 5, 'x0': 1})
    assert r['metodo'] == '5p'
    assert r['principal']['valor'] == pytest.approx(3, abs=1e-12)
    assert r['exacta'] == pytest.approx(3)


def test_derivacion_con_tabla(ok):
    xs = [0.0, 0.1, 0.2]
    fs = [math.exp(x) for x in xs]
    r = ok('derivacion-numerica/calcular', {
        'modo': 'tabla', 'metodo': 'auto', 'k': 1, 'x0': 0.1,
        'xs': ', '.join(map(str, xs)), 'fs': ', '.join(map(str, fs)),
    })
    assert r['principal']['valor'] == pytest.approx(math.exp(0.1), rel=1e-2)


def test_derivacion_rechaza_tabla_desigual(error):
    error('derivacion-numerica/calcular',
          {'modo': 'tabla', 'metodo': 'auto', 'k': 0, 'x0': 1, 'xs': '0, 1, 2', 'fs': '0, 1'})
