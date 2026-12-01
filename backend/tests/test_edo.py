"""Pruebas de ecuaciones diferenciales (y' = y, y(0) = 1  ->  y(1) = e)."""

import math

import pytest

EDO = {'funcion': 'y', 't0': 0, 'tn': 1, 'w0': 1, 'n': 10}


# ------------------------------------------------------------------- Euler

def test_euler_coincide_con_formula_cerrada(ok):
    # Euler sobre y' = y da exactamente (1 + h)^n.
    r = ok('euler/calcular', EDO)
    assert r['aproximacion'] == pytest.approx(1.1 ** 10, rel=1e-12)


def test_euler_rechaza_cero_subintervalos(error):
    error('euler/calcular', {**EDO, 'n': 0})


# ------------------------------------------------------------------ Taylor

def test_taylor_orden_4(ok):
    r = ok('taylor/calcular', {**EDO, 'orden': 4})
    assert r['aproximacion'] == pytest.approx(math.e, abs=3e-6)


def test_taylor_rechaza_orden_excesivo(error):
    error('taylor/calcular', {**EDO, 'orden': 11})


# ------------------------------------------------------------- Runge-Kutta

def test_runge_kutta_4(ok):
    r = ok('runge_kutta/calcular', {**EDO, 'metodo': 'rk4', 'hEnK': True})
    assert r['aproximacion'] == pytest.approx(math.e, abs=3e-6)


def test_runge_kutta_fehlberg_paso_adaptable(ok):
    r = ok('runge_kutta/calcular', {
        'funcion': 'y', 't0': 0, 'tn': 1, 'w0': 1, 'metodo': 'rkf45',
        'tol': 1e-6, 'hmax': 0.25, 'hmin': 0.001, 'criterio': 'R',
    })
    assert r['aproximacion'] == pytest.approx(math.e, abs=1e-5)


def test_runge_kutta_rechaza_metodo_desconocido(error):
    error('runge_kutta/calcular', {**EDO, 'metodo': 'rk99'})


# ------------------------------------------------------- EDO de orden n

def test_edo_orden_2_oscilador(ok):
    # y'' = -y, y(0) = 0, y'(0) = 1  ->  y = sin(t)
    r = ok('edo-orden-n/calcular', {
        'orden': 2, 'metodo': 'rk4', 'funcion': '-y', 'a': 0, 'b': 1, 'n': 20,
        'iniciales': ['0', '1'], 'solucionExacta': '',
    })
    assert r['aproximacion'] == pytest.approx(math.sin(1), abs=1e-6)
    assert r['aproximacionFinal'][1] == pytest.approx(math.cos(1), abs=1e-6)


def test_edo_orden_n_rechaza_condiciones_incompletas(error):
    error('edo-orden-n/calcular', {
        'orden': 2, 'metodo': 'rk4', 'funcion': '-y', 'a': 0, 'b': 1, 'n': 20,
        'iniciales': ['0'], 'solucionExacta': '',
    })
