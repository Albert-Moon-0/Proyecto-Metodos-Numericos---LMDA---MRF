"""Pruebas de los métodos de búsqueda de raíces."""

import math

import pytest

from metodos.comun.validacion import MAX_ITERACIONES

RAIZ_2 = math.sqrt(2)
PUNTO_FIJO_COS = 0.7390851332151607  # solución de x = cos(x)
COMUNES = {'tolerancia': 1e-10, 'maxIteraciones': 100}


# --------------------------------------------------------------- Bisección

def test_biseccion_encuentra_raiz_de_2(ok):
    r = ok('biseccion/calcular', {'funcion': 'x^2 - 2', 'a': 1, 'b': 2, **COMUNES})
    assert r['convergio']
    assert r['raiz'] == pytest.approx(RAIZ_2, abs=1e-9)


def test_biseccion_rechaza_intervalo_sin_cambio_de_signo(error):
    mensaje = error('biseccion/calcular', {'funcion': 'x^2 + 1', 'a': -1, 'b': 1, **COMUNES})
    assert 'signos opuestos' in mensaje


# ----------------------------------------------------------------- Secante

def test_secante_encuentra_raiz_de_2(ok):
    r = ok('secante/calcular', {'funcion': 'x^2 - 2', 'a': 1, 'b': 2, **COMUNES})
    assert r['convergio']
    assert r['raiz'] == pytest.approx(RAIZ_2, abs=1e-9)


def test_secante_rechaza_valores_iniciales_iguales(error):
    error('secante/calcular', {'funcion': 'x^2 - 2', 'a': 1, 'b': 1, **COMUNES})


# --------------------------------------------------------- Falsa posición

def test_falsa_posicion_converge_con_extremo_fijo(ok):
    # En x² - 2 sobre [1, 2] el extremo b = 2 nunca se mueve: antes el error se
    # medía contra b y el método nunca declaraba convergencia.
    r = ok('falsa-posicion/calcular', {'funcion': 'x^2 - 2', 'a': 1, 'b': 2, **COMUNES})
    assert r['convergio']
    assert r['raiz'] == pytest.approx(RAIZ_2, abs=1e-9)
    assert len(r['iteraciones']) < 50


def test_falsa_posicion_rechaza_intervalo_sin_cambio_de_signo(error):
    error('falsa-posicion/calcular', {'funcion': 'x^2 + 1', 'a': -1, 'b': 1, **COMUNES})


# ----------------------------------------- Raíz exactamente en un extremo

@pytest.mark.parametrize('ruta', ['biseccion/calcular', 'falsa-posicion/calcular'])
@pytest.mark.parametrize('a, b, raiz', [(2, 5, 2), (-1, 2, 2)])
def test_metodos_de_intervalo_aceptan_raiz_en_un_extremo(ok, ruta, a, b, raiz):
    # f(a)·f(b) = 0 no es un intervalo inválido: el extremo ya es la raíz.
    r = ok(ruta, {'funcion': 'x^2 - 4', 'a': a, 'b': b, **COMUNES})
    assert r['convergio']
    assert r['raiz'] == raiz
    assert len(r['iteraciones']) == 1


# ---------------------------------------------------------- Newton-Raphson

def test_newton_raphson_converge_rapido(ok):
    r = ok('newton-raphson/calcular', {'funcion': 'x^2 - 2', 'p0': 1, **COMUNES})
    assert r['convergio']
    assert r['raiz'] == pytest.approx(RAIZ_2, abs=1e-12)
    assert len(r['iteraciones']) <= 7  # convergencia cuadrática


def test_newton_raphson_rechaza_funcion_peligrosa(error):
    error('newton-raphson/calcular', {'funcion': "__import__('os')", 'p0': 1, **COMUNES})


# --------------------------------------------------------------- Punto fijo

def test_punto_fijo_de_coseno_cumple_teorema(ok):
    r = ok('punto-fijo/calcular', {'funcion': 'cos(x)', 'p0': 0.5, 'a': 0, 'b': 1, **COMUNES})
    assert r['convergio']
    assert r['raiz'] == pytest.approx(PUNTO_FIJO_COS, abs=1e-8)
    assert r['analisisIntervalo']['cumpleAmbos']


def test_punto_fijo_rechaza_iteraciones_cero(error):
    error('punto-fijo/calcular',
          {'funcion': 'cos(x)', 'p0': 0.5, 'a': 0, 'b': 1, 'tolerancia': 1e-8, 'maxIteraciones': 0})


# --------------------------------------------------------------- Steffensen

def test_steffensen_acelera_punto_fijo(ok):
    r = ok('steffensen/calcular', {'funcion': 'cos(x)', 'x0': 0.5, **COMUNES})
    assert r['convergio']
    assert r['raiz'] == pytest.approx(PUNTO_FIJO_COS, abs=1e-8)
    assert len(r['iteraciones']) <= 6


def test_steffensen_rechaza_funcion_vacia(error):
    error('steffensen/calcular', {'funcion': '', 'x0': 0.5, **COMUNES})


# ------------------------------------------------------------------ Müller

def test_muller_encuentra_raiz_de_2(ok):
    r = ok('muller/calcular', {'funcion': 'x^2 - 2', 'p0': 0, 'p1': 1, 'p2': 2, **COMUNES})
    assert r['convergio']
    assert r['raiz'] == pytest.approx(RAIZ_2, abs=1e-9)


def test_muller_rechaza_nombre_desconocido(error):
    mensaje = error('muller/calcular', {'funcion': 'z^2 - 2', 'p0': 0, 'p1': 1, 'p2': 2, **COMUNES})
    assert '"z"' in mensaje


# --------------------------------------------------------------- Deflación

def test_deflacion_encuentra_todas_las_raices(ok):
    # (x - 1)(x - 2)(x - 3) = x³ - 6x² + 11x - 6
    r = ok('deflacion/calcular',
           {'coeficientes': '1, -6, 11, -6', 'p0': 0, 'p1': 0.5, 'p2': 1, **COMUNES})
    raices = sorted(fila['raiz'] for fila in r['raices'])
    assert raices == pytest.approx([1, 2, 3], abs=1e-8)


def test_deflacion_rechaza_coeficientes_no_numericos(error):
    error('deflacion/calcular', {'coeficientes': 'a, b, c', 'p0': 0, 'p1': 0.5, 'p2': 1, **COMUNES})


# ---------------------------------------------- Tope de iteraciones (todos)

METODOS_CON_ITERACIONES = [
    ('biseccion/calcular', {'funcion': 'x^2 - 2', 'a': 1, 'b': 2}),
    ('secante/calcular', {'funcion': 'x^2 - 2', 'a': 1, 'b': 2}),
    ('falsa-posicion/calcular', {'funcion': 'x^2 - 2', 'a': 1, 'b': 2}),
    ('newton-raphson/calcular', {'funcion': 'x^2 - 2', 'p0': 1}),
    ('punto-fijo/calcular', {'funcion': 'cos(x)', 'p0': 0.5, 'a': 0, 'b': 1}),
    ('steffensen/calcular', {'funcion': 'cos(x)', 'x0': 0.5}),
    ('muller/calcular', {'funcion': 'x^2 - 2', 'p0': 0, 'p1': 1, 'p2': 2}),
    ('deflacion/calcular', {'coeficientes': '1, -3, 2', 'p0': 0, 'p1': 0.5, 'p2': 1}),
]


@pytest.mark.parametrize('ruta, datos', METODOS_CON_ITERACIONES)
def test_tope_de_iteraciones(ruta, datos, ok, error):
    ok(ruta, {**datos, 'tolerancia': 1e-8, 'maxIteraciones': MAX_ITERACIONES})
    mensaje = error(ruta, {**datos, 'tolerancia': 1e-8, 'maxIteraciones': MAX_ITERACIONES + 1})
    assert str(MAX_ITERACIONES) in mensaje


# ---------------------------------------------------- Comparativa de raíces

def test_comparativa_coincide_en_la_raiz(ok):
    r = ok('comparativa-raices/comparar', {
        'funcion': 'x^2 - 2', 'funcionG': 'x - (x^2 - 2)/3',
        'a': 1, 'b': 2, 'p0': 1, 'p1': 2, 'p2': 1.5,
        'tolerancia': 1e-10, 'maxIteraciones': 100, 'repeticiones': 1,
    })
    assert r['referencia'] == pytest.approx(RAIZ_2, abs=1e-9)


def test_comparativa_respeta_su_tope_de_iteraciones(error):
    error('comparativa-raices/comparar',
          {'funcion': 'x^2 - 2', 'a': 1, 'b': 2, 'tolerancia': 1e-8, 'maxIteraciones': 201})
