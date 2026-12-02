"""Pruebas de comun/validacion.py, que leen los datos numéricos de todos los métodos."""

import pytest

from metodos.comun.validacion import (
    MAX_ITERACIONES,
    leer_entero_positivo,
    leer_max_iteraciones,
    leer_numero,
)


class ErrorPrueba(Exception):
    pass


@pytest.mark.parametrize('valor, esperado', [
    (2, 2.0),
    ('3.5', 3.5),
    ('  -1e-3 ', -0.001),
    ('1,5', 1.5),  # coma decimal
])
def test_leer_numero_acepta_formatos_habituales(valor, esperado):
    assert leer_numero(valor, 'Campo', ErrorPrueba) == esperado


@pytest.mark.parametrize('valor', [None, '', '   ', 'abc', 'inf', 'nan', True, [1]])
def test_leer_numero_rechaza_lo_que_no_es_un_numero_finito(valor):
    with pytest.raises(ErrorPrueba, match='Campo'):
        leer_numero(valor, 'Campo', ErrorPrueba)


def test_leer_entero_positivo():
    assert leer_entero_positivo('5', 'n', ErrorPrueba) == 5
    assert leer_entero_positivo('5.0', 'n', ErrorPrueba) == 5
    for malo in ('0', '-3', '2.5'):
        with pytest.raises(ErrorPrueba, match='entero positivo'):
            leer_entero_positivo(malo, 'n', ErrorPrueba)


def test_leer_max_iteraciones_tiene_tope():
    assert leer_max_iteraciones(MAX_ITERACIONES, ErrorPrueba) == MAX_ITERACIONES
    with pytest.raises(ErrorPrueba, match=str(MAX_ITERACIONES)):
        leer_max_iteraciones(MAX_ITERACIONES + 1, ErrorPrueba)


def test_un_metodo_responde_400_con_su_propio_mensaje(error):
    # Antes cada método tenía una copia de estas funciones; ahora todos usan
    # validacion.py, y el error debe seguir llegando como 400 con el campo.
    mensaje = error('newton-raphson/calcular',
                    {'funcion': 'x^2 - 2', 'p0': 'abc', 'tolerancia': 1e-6, 'maxIteraciones': 50})
    assert 'p0' in mensaje
