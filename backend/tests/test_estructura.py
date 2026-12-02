"""Pruebas de la estructura del proyecto: registro de métodos y enlaces del frontend.

Las pruebas de cada método verifican que la matemática sea correcta. Estas
verifican que las piezas estén bien conectadas, que es lo que se rompe en
silencio al renombrar o agregar archivos:

- `app.py` registra cada método dentro de un try: si uno falla al importar,
  solo se escribe en el log y la página de ese método deja de funcionar.
- La comparativa importa cada método por su nombre de módulo: si el nombre no
  coincide, ese método aparece como "no disponible" sin ningún error visible.
- Un enlace a un .html renombrado solo se nota al hacer clic en él.
"""

import re
from pathlib import Path

import pytest

from metodos import MODULOS

BACKEND = Path(__file__).resolve().parent.parent
METODOS = BACKEND / 'metodos'
FRONTEND = BACKEND.parent / 'frontend'


# ------------------------------------------------------- Registro de métodos

def test_todos_los_modulos_se_registran(cliente):
    salud = cliente.get('/api/salud').get_json()
    faltan = sorted(set(MODULOS) - set(salud['metodosDisponibles']))
    assert not faltan, f'No se pudieron registrar: {faltan} (revisa el log de app.py)'


def test_cada_archivo_de_metodo_esta_en_modulos():
    archivos = {p.stem for p in METODOS.glob('*.py') if p.stem != '__init__'}
    sin_registrar = sorted(archivos - set(MODULOS))
    assert not sin_registrar, f'Agrega estos archivos a MODULOS en metodos/__init__.py: {sin_registrar}'


def test_comparativa_encuentra_todos_sus_metodos(cliente):
    metodos = cliente.get('/api/comparativa-raices/metodos').get_json()['metodos']
    no_disponibles = {m['clave']: m['motivo'] for m in metodos if not m['disponible']}
    assert not no_disponibles, f'La comparativa no pudo cargar: {no_disponibles}'


# ------------------------------------------------------------------ Frontend

def _sin_comentarios(html):
    return re.sub(r'<!--.*?-->', '', html, flags=re.S)


def _enlaces_locales(html):
    """href y src que apuntan a archivos del proyecto (no a internet ni a anclas)."""
    for destino in re.findall(r'(?:href|src)="([^"]+)"', _sin_comentarios(html)):
        if re.match(r'^(https?:|mailto:|data:|#|javascript:)', destino):
            continue
        yield destino.split('#')[0].split('?')[0]


PAGINAS = sorted(FRONTEND.glob('*.html'))


@pytest.mark.parametrize('pagina', PAGINAS, ids=lambda p: p.name)
def test_enlaces_y_scripts_de_cada_pagina_existen(pagina):
    rotos = [d for d in _enlaces_locales(pagina.read_text(encoding='utf-8'))
             if d and not (FRONTEND / d).is_file()]
    assert not rotos, f'{pagina.name} enlaza archivos que no existen: {rotos}'


def test_navegacion_de_modulos_apunta_a_paginas_existentes():
    layout = (FRONTEND / 'js' / 'layout-metodo.js').read_text(encoding='utf-8')
    paginas = re.findall(r"\['([^']+\.html)'", layout)
    assert paginas, 'No se encontró la lista MODULOS en layout-metodo.js'
    rotas = [p for p in paginas if not (FRONTEND / p).is_file()]
    assert not rotas, f'layout-metodo.js enlaza páginas que no existen: {rotas}'


def test_cada_pagina_aparece_en_el_menu_principal():
    indice = _sin_comentarios((FRONTEND / 'index.html').read_text(encoding='utf-8'))
    enlazadas = set(re.findall(r'href="([^"#?]+\.html)"', indice))
    huerfanas = sorted(p.name for p in PAGINAS if p.name != 'index.html' and p.name not in enlazadas)
    assert not huerfanas, f'Estas páginas no tienen tarjeta en index.html: {huerfanas}'


def test_nombres_de_pagina_sin_acentos_ni_espacios():
    # Un acento en el nombre del archivo se vuelve %C3%A9 en la URL y puede
    # fallar según el servidor o el sistema operativo.
    raros = [p.name for p in PAGINAS if not re.fullmatch(r'[A-Za-z0-9]+\.html', p.name)]
    assert not raros, f'Usa solo letras y números en el nombre del archivo: {raros}'
