"""Pruebas de aproximación (mínimos cuadrados), punto flotante y el parser."""

import math

import pytest

from metodos.comun.parser_funciones import ErrorFuncion, crear_funcion, crear_funcion_edo


# ------------------------------------------------------- Regresión lineal

def test_regresion_recupera_la_recta(ok):
    puntos = [{'x': x, 'y': 1 + 2 * x} for x in range(5)]
    r = ok('regresion-lineal/calcular', {'puntos': puntos})
    assert r['coeficientes'] == pytest.approx([1, 2], abs=1e-12)


def test_regresion_evalua_el_modelo(ok):
    r = ok('regresion-lineal/evaluar', {'coeficientes': [1, 2], 'x': 3})
    assert r['y'] == pytest.approx(7)


def test_regresion_rechaza_un_solo_punto(error):
    error('regresion-lineal/calcular', {'puntos': [{'x': 0, 'y': 1}]})


# ---------------------------------------------- Aproximación exponencial

def test_aproximacion_exponencial_recupera_el_modelo(ok):
    # y = 2·e^(0.5x): el caso exponencial debe dar a = 0.5 y b = 2.
    puntos = [{'x': x, 'y': 2 * math.exp(0.5 * x)} for x in range(5)]
    r = ok('aproximacion-exponencial/calcular', {'puntos': puntos, 'casos': ['exponencial']})
    caso = r['casos'][0]
    assert caso['a'] == pytest.approx(0.5, abs=1e-10)
    assert caso['b_modelo'] == pytest.approx(2, abs=1e-10)


def test_aproximacion_exponencial_exige_un_caso(error):
    puntos = [{'x': x, 'y': x + 1} for x in range(3)]
    error('aproximacion-exponencial/calcular', {'puntos': puntos, 'casos': []})


# ----------------------------------------------------------- Punto flotante

def test_punto_flotante_decimal_a_binario(ok):
    r = ok('punto-flotante/decimal-a-binario', {'valor': '0.5', 'bits': '32'})
    assert r['binario'] == '0' + '01111110' + '0' * 23


def test_punto_flotante_ida_y_vuelta(ok):
    binario = ok('punto-flotante/decimal-a-binario', {'valor': '-13.625', 'bits': '64'})['binario']
    r = ok('punto-flotante/binario-a-decimal', {'binario': binario, 'bits': '64'})
    assert r['decimal'] == -13.625


def test_punto_flotante_rechaza_bits_invalidos(error):
    error('punto-flotante/decimal-a-binario', {'valor': '0.5', 'bits': '12'})


# ------------------------------------------------------------------ Parser

def test_parser_acepta_notacion_habitual():
    f = crear_funcion('2^x + sin(pi/2) + ln(e)')
    assert f(3) == pytest.approx(10)


def test_parser_funcion_edo():
    f = crear_funcion_edo('t*y + 1')
    assert f(2, 3) == pytest.approx(7)


@pytest.mark.parametrize('texto', [
    "__import__('os')",
    'x.__class__',
    'open("a")',
    '[x for x in (1,)]',
    'x' * 301,
])
def test_parser_rechaza_expresiones_peligrosas(texto):
    with pytest.raises(ErrorFuncion):
        crear_funcion(texto)


def test_parser_no_se_cuelga_con_potencias_gigantes():
    with pytest.raises(ErrorFuncion):
        crear_funcion('9**9**9**9')(1)
