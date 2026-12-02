"""Pruebas de las comparativas de integración, EDO e interpolación y del mapa del proyecto.

Lo importante no es solo que respondan, sino que lo que MIDEN sea correcto:
el orden de convergencia medido debe coincidir con el teórico de cada método.
"""

import math

import pytest


# ------------------------------------------------------------- Integración

def test_integracion_mide_el_orden_teorico_de_cada_regla(ok):
    r = ok('comparativa-integracion/comparar', {'funcion': 'sin(x)', 'a': 0, 'b': math.pi, 'n': 8, 'grado': 3})
    assert r['exacta']['cerrada'] == '2'
    por_clave = {m['clave']: m for m in r['resultados']}
    assert all(m['disponible'] for m in por_clave.values())
    assert por_clave['trapecio']['pendiente'] == pytest.approx(-2, abs=0.2)
    assert por_clave['simpson13']['pendiente'] == pytest.approx(-4, abs=0.3)
    assert por_clave['gauss']['pendiente'] == pytest.approx(-6, abs=0.5)   # 3 puntos -> -2·3
    # Trapecio con n = 8 usa 9 puntos... pero se evalúa por grupos (2 por subintervalo).
    assert por_clave['trapecio']['evaluaciones'] == 16
    assert por_clave['romberg']['errorAbsoluto'] < 1e-9


def test_integracion_con_singularidad_pierde_orden(ok):
    # √x tiene derivada infinita en 0: ninguna regla mantiene su orden teórico.
    r = ok('comparativa-integracion/comparar', {'funcion': 'sqrt(x)', 'a': 0, 'b': 1, 'metodos': ['simpson13', 'gauss']})
    for metodo in r['resultados']:
        assert metodo['pendiente'] > -2


def test_integracion_un_metodo_que_falla_no_tumba_a_los_demas(ok):
    # 1/sqrt(x) no se puede evaluar en x = 0: Trapecio falla, Gauss (no evalúa extremos) no.
    r = ok('comparativa-integracion/comparar', {'funcion': '1/sqrt(x)', 'a': 0, 'b': 1, 'metodos': ['trapecio', 'gauss']})
    por_clave = {m['clave']: m for m in r['resultados']}
    assert not por_clave['trapecio']['disponible']
    assert por_clave['trapecio']['motivo']
    assert por_clave['gauss']['disponible']


def test_integracion_rechaza_intervalo_invertido(error):
    error('comparativa-integracion/comparar', {'funcion': 'x', 'a': 1, 'b': 0})


# --------------------------------------------------------------------- EDO

def test_edo_mide_el_orden_de_cada_metodo(ok):
    r = ok('comparativa-edo/comparar', {
        'funcion': 'y - t^2 + 1', 't0': 0, 'tn': 2, 'w0': 0.5, 'n': 10,
        'metodos': ['euler', 'taylor2', 'rk2', 'rk4'],
    })
    assert r['exacta']['fuente'] == 'sympy'
    por_clave = {m['clave']: m for m in r['resultados']}
    assert por_clave['euler']['ordenMedido'] == pytest.approx(1, abs=0.2)
    assert por_clave['taylor2']['ordenMedido'] == pytest.approx(2, abs=0.2)
    assert por_clave['rk4']['ordenMedido'] == pytest.approx(4, abs=0.2)
    assert por_clave['euler']['evaluaciones'] == 10
    assert por_clave['rk4']['evaluaciones'] == 40
    assert por_clave['taylor2']['evaluaciones'] is None   # Taylor evalúa derivadas, no se cuenta igual
    assert len(por_clave['rk4']['errorEnT']) == 10
    assert r['ganadores']['masPreciso'] == 'rk4'


def test_edo_ofrece_ocho_metodos(cliente):
    metodos = cliente.get('/api/comparativa-edo/metodos').get_json()['metodos']
    assert len(metodos) == 8   # 8 colores distinguibles en las gráficas


def test_edo_rechaza_metodo_desconocido(error):
    error('comparativa-edo/comparar', {'funcion': 'y', 't0': 0, 'tn': 1, 'w0': 1, 'metodos': ['rk99']})


# ------------------------------------------------------------- Interpolación

def test_interpolacion_detecta_el_fenomeno_de_runge(ok):
    r = ok('comparativa-interpolacion/comparar', {'funcion': '1/(1 + 25*x^2)', 'a': -1, 'b': 1, 'puntos': 11})
    assert r['runge']
    por_clave = {m['clave']: m for m in r['resultados']}
    assert por_clave['spline']['errorMaximo'] < por_clave['lagrange']['errorMaximo'] / 10
    assert r['ganadores']['masPreciso'] == 'spline'
    # Hermite admite como máximo 10 nodos: se usa el máximo y se avisa.
    assert por_clave['hermite']['nodos'] == 10
    assert por_clave['hermite']['ajuste']


def test_interpolacion_hermite_gana_con_funcion_suave(ok):
    r = ok('comparativa-interpolacion/comparar', {'funcion': 'sin(x)', 'a': 0, 'b': math.pi, 'puntos': 5, 'xEvaluar': 1})
    assert not r['runge']
    assert r['ganadores']['masPreciso'] == 'hermite'
    for metodo in r['resultados']:
        assert metodo['evaluacion']['f'] == pytest.approx(math.sin(1))


def test_interpolacion_sin_derivada_deja_fuera_solo_a_hermite(ok):
    r = ok('comparativa-interpolacion/comparar', {'funcion': 'abs(x)', 'a': -1, 'b': 1, 'puntos': 7})
    por_clave = {m['clave']: m for m in r['resultados']}
    assert not por_clave['hermite']['disponible']
    assert por_clave['lagrange']['disponible'] and por_clave['spline']['disponible']


# ---------------------------------------------------------- Mapa del proyecto

def test_mapa_del_proyecto(cliente):
    respuesta = cliente.get('/api/mapa/proyecto')
    if respuesta.status_code == 404:
        pytest.skip('graphify-out/graph.json no está en esta copia del proyecto')
    datos = respuesta.get_json()
    assert datos['resumen']['archivos'] > 50
    ids = {a['id'] for a in datos['archivos']}
    assert 'backend/metodos/comun/parser_funciones.py' in ids
    assert all(e['origen'] in ids and e['destino'] in ids for e in datos['aristas'])
    assert not any(a['id'].startswith('frontend/js/vendor/') for a in datos['archivos'])
