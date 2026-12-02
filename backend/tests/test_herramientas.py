"""Pruebas de las herramientas transversales: raíces complejas, fractales,
paso a paso (datos extra de cada método) y referencia exacta con SymPy."""

import math

import pytest

from metodos.comun.parser_funciones import ErrorFuncion, crear_funcion_compleja
from metodos.comun.simbolico import a_arbol, derivada_legible, expresion_sympy, formato, numero_reconocido

COMUNES = {'tolerancia': 1e-10, 'maxIteraciones': 80}


# ------------------------------------------------------- Raíces complejas

def test_funcion_compleja_evalua_en_el_plano():
    f = crear_funcion_compleja('x^2 + 1')
    assert f(1j) == 0
    assert crear_funcion_compleja('sqrt(x)')(-4) == pytest.approx(2j)
    assert isinstance(f(2), float)  # resultado real -> float


def test_funcion_compleja_rechaza_floor_de_un_complejo():
    with pytest.raises(ErrorFuncion):
        crear_funcion_compleja('floor(x)')(1 + 1j)


@pytest.mark.parametrize('funcion, raiz', [
    ('x^2 + 2*x + 5', complex(-1, 2)),
    ('exp(x) + 1', complex(0, math.pi)),
])
def test_muller_encuentra_raices_complejas_desde_puntos_reales(ok, funcion, raiz):
    r = ok('muller/calcular', {'funcion': funcion, 'p0': 0, 'p1': 1, 'p2': 2, **COMUNES})
    assert r['convergio']
    obtenida = complex(r['raiz']['re'], r['raiz']['im'])
    assert abs(obtenida - raiz) < 1e-8 or abs(obtenida - raiz.conjugate()) < 1e-8


def test_muller_devuelve_los_valores_intermedios_del_paso_a_paso(ok):
    r = ok('muller/calcular', {'funcion': 'x^3 - x - 2', 'p0': 1, 'p1': 1.5, 'p2': 2, **COMUNES})
    fila = r['iteraciones'][0]
    for clave in ('h0', 'h1', 'delta0', 'delta1', 'a', 'b', 'c', 'discriminante', 'denominador'):
        assert clave in fila
    # p3 = p2 − 2c/denominador
    assert fila['p3'] == pytest.approx(fila['p2'] - 2 * fila['c'] / fila['denominador'])


# --------------------------------------------- Datos extra del paso a paso

def test_newton_devuelve_la_derivada_legible(ok):
    r = ok('newton-raphson/calcular', {'funcion': 'x^3 - 2*x - 5', 'p0': 2, **COMUNES})
    assert r['derivada'] == '3·x² − 2'


def test_euler_devuelve_la_pendiente_de_cada_paso(ok):
    r = ok('euler/calcular', {'funcion': 'y', 't0': 0, 'tn': 1, 'w0': 1, 'n': 4})
    paso = r['iteraciones'][2]
    assert paso['w'] == pytest.approx(paso['wAnterior'] + r['h'] * paso['pendiente'])


def test_taylor_devuelve_terminos_que_suman_el_incremento(ok):
    r = ok('taylor/calcular', {'funcion': 'y - t^2 + 1', 't0': 0, 'tn': 2, 'w0': 0.5, 'n': 4, 'orden': 3})
    assert r['derivadas'][0] == '−t² + y + 1'
    paso = r['iteraciones'][1]
    assert paso['w'] == pytest.approx(paso['wAnterior'] + math.fsum(paso['terminos']))


def test_trapecio_compuesto_devuelve_cada_grupo(ok):
    xs = [0, 0.5, 1, 1.5, 2]
    r = ok('trapecio_simpsons/calcular', {'funcion': 'x^2', 'tipo': 'compuesto', 'regla': 'simpson13', 'xs': xs})
    assert len(r['grupos']) == 2
    assert sum(g['valor'] for g in r['grupos']) == pytest.approx(r['aproximacion'])
    assert [n['x'] for n in r['grupos'][1]['nodos']] == [1, 1.5, 2]


# ------------------------------------------------------- Puente con SymPy

def test_formato_legible():
    expresion, _ = expresion_sympy('0.5*x^2 - sqrt(2)')
    assert formato(expresion) == 'x²/2 − √2'
    assert derivada_legible('cos(x) - x') == '−sin(x) − 1'


def test_numero_reconocido_identifica_pi_escrito_en_decimal():
    assert str(numero_reconocido(3.141592653589793)) == 'pi'
    assert str(numero_reconocido(3.14159265359)) == 'pi'   # 11 decimales, como "Generar puntos"
    assert str(numero_reconocido(0.5)) == '1/2'
    assert str(numero_reconocido(3.14)) == '157/50'        # 3.14 no es π


def test_arbol_json_de_un_polinomio():
    expresion, simbolos = expresion_sympy('x^3 - 1')
    arbol = a_arbol(expresion, simbolos['x'])
    assert arbol['t'] == '+'
    assert {'t': '^', 'a': {'t': 'x'}, 'b': {'t': 'n', 're': 3.0, 'im': 0.0}} in arbol['a']


# --------------------------------------------------------- Fractal de Newton

def test_fractal_prepara_f_y_derivada(ok):
    r = ok('fractal-newton/preparar', {'funcion': 'z^3 - 1'})
    assert r['fTexto'] == 'z³ − 1'
    assert r['dfTexto'] == '3·z²'
    assert sorted(x['texto'] for x in r['raices']) == sorted(['1', '−1/2 − √3·i/2', '−1/2 + √3·i/2'])


def test_fractal_acepta_funciones_trascendentes(ok):
    r = ok('fractal-newton/preparar', {'funcion': 'sin(z)'})
    assert r['dfTexto'] == 'cos(z)'
    assert r['raices'] == []  # no es polinomio: las raíces las descubre el navegador


@pytest.mark.parametrize('funcion', ['floor(z)', '5', "__import__('os')"])
def test_fractal_rechaza_funciones_invalidas(error, funcion):
    error('fractal-newton/preparar', {'funcion': funcion})


# ------------------------------------------------------- Referencia exacta

def test_referencia_raiz_da_forma_cerrada_y_errores(ok):
    r = ok('referencia/raiz', {
        'funcion': 'x^2 - 2',
        'aproximaciones': [1.5, 1.4166666666666667, 1.4142156862745099, 1.4142135623746899],
        'erroresEstimados': [0.5, 0.083, 0.0025, 2.1e-6],
    })
    assert r['exacta']['cerrada'] == '√2'
    assert r['exacta']['decimal'].startswith('1.41421356237309504880')
    assert r['iteraciones'][0]['errorAbsoluto'] == pytest.approx(1.5 - math.sqrt(2))
    assert r['iteraciones'][0]['errorEstimado'] == 0.5
    assert r['ordenReal'] == pytest.approx(2, abs=0.2)  # Newton: cuadrático


def test_referencia_raiz_reconoce_multiplos_de_pi(ok):
    r = ok('referencia/raiz', {'funcion': 'sin(x)', 'aproximaciones': [6.2831853]})
    assert r['exacta']['cerrada'] == '2·π'


def test_referencia_punto_fijo_resuelve_g_igual_a_x(ok):
    r = ok('referencia/raiz', {'funcion': 'cos(x)', 'tipo': 'g', 'aproximaciones': [0.739085]})
    assert r['exacta']['valor'] == pytest.approx(0.7390851332151607)


def test_referencia_raiz_compleja(ok):
    r = ok('referencia/raiz', {'funcion': 'exp(x) + 1', 'aproximaciones': [{'re': 0, 'im': 3.14159265}]})
    assert r['exacta']['cerrada'] == 'i·π'
    assert r['exacta']['decimal'].startswith('3.14159265358979')


def test_referencia_raiz_sin_raiz_cercana(error):
    error('referencia/raiz', {'funcion': 'x^2 + 1', 'aproximaciones': [0.0001]})


def test_referencia_integral_con_primitiva(ok):
    r = ok('referencia/integral', {'funcion': 'sin(x)', 'a': 0, 'b': math.pi, 'aproximacion': 2.00003})
    assert r['exacta']['cerrada'] == '2'
    assert r['exacta']['primitiva'] == '−cos(x)'
    assert r['errorAbsoluto'] == pytest.approx(3e-5)
    assert r['digitos'] == 4  # 2.00003 y 2 coinciden en "2.000"


def test_referencia_integral_sin_primitiva_elemental(ok):
    r = ok('referencia/integral', {'funcion': 'exp(-x^2)', 'a': 0, 'b': 1, 'aproximacion': 0.7468})
    assert r['exacta']['valor'] == pytest.approx(0.746824132812427)


def test_referencia_edo_con_solucion_cerrada(ok):
    r = ok('referencia/edo', {
        'funcion': 'y - t^2 + 1', 't0': 0, 'w0': 0.5,
        'puntos': [{'t': 1, 'w': 2.6}, {'t': 2, 'w': 5.3}],
    })
    assert r['exacta']['fuente'] == 'sympy'
    assert r['exacta']['valor'] == pytest.approx((2 + 1) ** 2 - 0.5 * math.exp(2))
    assert r['errorAbsoluto'] == pytest.approx(abs(5.3 - r['exacta']['valor']))


def test_referencia_edo_numerica_cuando_no_hay_forma_cerrada(ok):
    r = ok('referencia/edo', {
        'funcion': 'y', 't0': 0, 'w0': 1, 'puntos': [{'t': 0.5, 'w': 1.6}, {'t': 1, 'w': 2.7}],
    })
    assert r['exacta']['valor'] == pytest.approx(math.e)
