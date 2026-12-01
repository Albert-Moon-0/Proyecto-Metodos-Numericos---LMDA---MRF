"""Pruebas de integración numérica."""

import math

import pytest


# ------------------------------------------------------ Trapecio y Simpson

@pytest.mark.parametrize('regla, esperado', [
    ('trapecio', 0.5),        # trapecio simple de x² en [0, 1] sobreestima
    ('simpson13', 1 / 3),     # Simpson es exacto para polinomios de grado ≤ 3
    ('simpson38', 1 / 3),
])
def test_reglas_simples(ok, regla, esperado):
    r = ok('trapecio_simpsons/calcular', {'funcion': 'x^2', 'tipo': 'simple', 'regla': regla, 'x0': 0, 'xn': 1})
    assert r['aproximacion'] == pytest.approx(esperado, abs=1e-12)


def test_trapecio_compuesto(ok):
    # Trapecio con h = 0.25 sobre x²: 1/3 + h²/6 = 0.34375
    r = ok('trapecio_simpsons/calcular',
           {'funcion': 'x^2', 'tipo': 'compuesto', 'regla': 'trapecio', 'xs': ['0', '0.25', '0.5', '0.75', '1']})
    assert r['aproximacion'] == pytest.approx(0.34375, abs=1e-12)


def test_trapecio_rechaza_regla_desconocida(error):
    error('trapecio_simpsons/calcular', {'funcion': 'x^2', 'tipo': 'simple', 'regla': 'xyz', 'x0': 0, 'xn': 1})


# ----------------------------------------------------------------- Romberg

def test_romberg_integra_seno(ok):
    r = ok('romberg/calcular', {'funcion': 'sin(x)', 'a': 0, 'b': math.pi, 'tolerancia': 1e-10, 'maxIteraciones': 10})
    assert r['convergio']
    assert r['aproximacion'] == pytest.approx(2, abs=1e-9)


def test_romberg_rechaza_demasiadas_iteraciones(error):
    error('romberg/calcular', {'funcion': 'x^2', 'a': 0, 'b': 1, 'tolerancia': 1e-8, 'maxIteraciones': 16})


# ---------------------------------------------------- Cuadratura adaptativa

def test_cuadratura_adaptativa_integra_seno(ok):
    r = ok('cuadratura_adaptativa/calcular',
           {'funcion': 'sin(x)', 'a': 0, 'b': math.pi, 'tolerancia': 1e-6, 'nivelMaximo': 10})
    assert r['convergio']
    assert r['aproximacion'] == pytest.approx(2, abs=1e-6)
    assert r['hojas'] > 1  # tuvo que subdividir


def test_cuadratura_adaptativa_rechaza_tolerancia_negativa(error):
    error('cuadratura_adaptativa/calcular',
          {'funcion': 'x^2', 'a': 0, 'b': 1, 'tolerancia': -1, 'nivelMaximo': 5})


# ---------------------------------------------------- Cuadratura gaussiana

def test_gauss_grado_2_es_exacto_para_cubicas(ok):
    r = ok('cuadratura_gaussiana/calcular', {'funcion': 'x^3', 'tipo': 'simple', 'grado': '2', 'a': 0, 'b': 1})
    assert r['aproximacion'] == pytest.approx(0.25, abs=1e-14)


def test_gauss_compuesto(ok):
    r = ok('cuadratura_gaussiana/calcular',
           {'funcion': 'exp(x)', 'tipo': 'compuesto', 'grado': '3', 'a': 0, 'b': 1, 'subintervalos': 4})
    # Error teórico de Gauss de 3 nodos con h = 0.25: del orden de 1e-10.
    assert r['aproximacion'] == pytest.approx(math.e - 1, abs=1e-9)


def test_gauss_rechaza_grado_inexistente(error):
    error('cuadratura_gaussiana/calcular', {'funcion': 'x^2', 'tipo': 'simple', 'grado': '99', 'a': 0, 'b': 1})


# -------------------------------------------------------- Integral doble

def test_integral_doble_en_rectangulo(ok):
    # El trapecio es exacto para x·y (bilineal): ∫∫ xy en [0,1]² = 1/4
    r = ok('integracion_multiple/calcular',
           {'tipo': 'intervalos', 'funcion': 'x*y', 'a': 0, 'b': 1, 'c': 0, 'd': 1, 'n': 4, 'm': 4})
    assert r['aproximacion'] == pytest.approx(0.25, abs=1e-12)


def test_integral_doble_con_limites_variables(ok):
    # Área del triángulo 0 ≤ y ≤ x, x ∈ [0, 1] = 1/2
    r = ok('integracion_multiple/calcular',
           {'tipo': 'funciones', 'funcion': '1', 'a': 0, 'b': 1, 'f1': '0', 'f2': 'x', 'n': 10, 'm': 10})
    assert r['aproximacion'] == pytest.approx(0.5, abs=1e-12)


def test_integral_doble_rechaza_subintervalos_cero(error):
    error('integracion_multiple/calcular',
          {'tipo': 'intervalos', 'funcion': 'x*y', 'a': 0, 'b': 1, 'c': 0, 'd': 1, 'n': 0, 'm': 4})
