"""
Configuración común de las pruebas.

Las pruebas llaman a la API igual que lo hace el frontend (POST con JSON),
usando el cliente de pruebas de Flask: no hace falta levantar el servidor.

Para correrlas:
    cd backend
    pip install -r requirements-dev.txt
    pytest
"""

import logging
import os
import sys

import pytest

# Permite `from app import app` y `from metodos...` al correr pytest desde backend/.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
logging.disable(logging.INFO)  # el registro de métodos no ensucia la salida

from app import app as aplicacion  # noqa: E402


@pytest.fixture(scope='session')
def cliente():
    return aplicacion.test_client()


@pytest.fixture(scope='session')
def api(cliente):
    """Hace POST a /api/<ruta> y devuelve (código de estado, JSON)."""

    def llamar(ruta, datos):
        respuesta = cliente.post(f'/api/{ruta}', json=datos)
        return respuesta.status_code, respuesta.get_json()

    return llamar


@pytest.fixture(scope='session')
def ok(api):
    """Como `api`, pero exige respuesta 200 y devuelve solo el JSON."""

    def llamar(ruta, datos):
        estado, cuerpo = api(ruta, datos)
        assert estado == 200, cuerpo
        return cuerpo

    return llamar


@pytest.fixture(scope='session')
def error(api):
    """Exige una respuesta 400 (entrada inválida) y devuelve el mensaje."""

    def llamar(ruta, datos):
        estado, cuerpo = api(ruta, datos)
        assert estado == 400, cuerpo
        assert cuerpo['error']
        return cuerpo['error']

    return llamar
