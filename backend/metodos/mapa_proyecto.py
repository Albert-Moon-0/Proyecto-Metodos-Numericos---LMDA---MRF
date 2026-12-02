"""
Mapa del proyecto: el grafo de graphify resumido por archivo.

graphify (graphify-out/graph.json) tiene un nodo por función, clase,
concepto o sección de documentación, más de mil en total: dibujado tal cual
es una maraña. Aquí se agrupa por ARCHIVO: cada archivo es un nodo y las
relaciones entre sus símbolos (imports, llamadas, referencias) se suman en una
sola arista con su peso. Así se ve la arquitectura: página HTML -> su script ->
la API -> el método en Python -> el núcleo común.

Si el grafo no existe (por ejemplo en el .exe empaquetado), la ruta responde
404 con un mensaje claro y el resto del proyecto no se entera.
"""

import glob
import json
import os
import re
from collections import Counter, defaultdict

from flask import Blueprint, jsonify

blueprint = Blueprint('mapa_proyecto', __name__, url_prefix='/api/mapa')

RAIZ_PROYECTO = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
RUTA_GRAFO = os.path.join(RAIZ_PROYECTO, 'graphify-out', 'graph.json')
EXCLUIDOS = ('frontend/js/vendor/', 'graphify-out/', '.claude/', '.venv/')
MAX_SIMBOLOS = 30

# (prefijo, área) en orden: gana el primero que coincida.
AREAS = [
    ('backend/metodos/comun/', 'Núcleo común (Python)'),
    ('backend/metodos/', 'Métodos (Python)'),
    ('backend/tests/', 'Pruebas'),
    ('backend/', 'Servidor'),
    ('frontend/js/graficas/', 'Gráficas (JS)'),
    ('frontend/js/', 'Interfaz (JS)'),
    ('frontend/', 'Páginas (HTML/CSS)'),
    ('', 'Documentación'),
]
ORDEN_AREAS = [area for _, area in AREAS]

_cache = {'mtime': None, 'datos': None}


def _area(ruta):
    return next(area for prefijo, area in AREAS if ruta.startswith(prefijo))


def _leer(ruta):
    try:
        with open(ruta, encoding='utf-8') as archivo:
            return archivo.read()
    except OSError:
        return ''


def _aristas_frontend(raiz):
    """Relaciones que graphify no extrae del código: qué scripts carga cada
    página HTML y qué ruta de la API llama cada script (y qué archivo de Python
    la atiende). Con ellas se ve la cadena completa página -> script -> método.
    """
    prefijos = {}
    for ruta in glob.glob(os.path.join(raiz, 'backend', 'metodos', '*.py')):
        encontrado = re.search(r"url_prefix='(/api/[^']+)'", _leer(ruta))
        if encontrado:
            prefijos[encontrado.group(1)] = 'backend/metodos/' + os.path.basename(ruta)

    aristas = []
    for ruta in glob.glob(os.path.join(raiz, 'frontend', '*.html')):
        pagina = 'frontend/' + os.path.basename(ruta)
        for script in re.findall(r'<script src="(js/[^"]+)"', _leer(ruta)):
            if 'vendor/' not in script:
                aristas.append((pagina, 'frontend/' + script, 'carga'))
    for ruta in glob.glob(os.path.join(raiz, 'frontend', 'js', '**', '*.js'), recursive=True):
        relativa = os.path.relpath(ruta, raiz).replace(os.sep, '/')
        if relativa.startswith(EXCLUIDOS):
            continue
        for api in set(re.findall(r"['`\"](/api/[a-z0-9_-]+)", _leer(ruta))):
            if api in prefijos:
                aristas.append((relativa, prefijos[api], 'llama a la API'))
    return aristas


def _resumir(grafo, raiz=None):
    nodos = {n['id']: n for n in grafo['nodes']}
    enlaces = grafo.get('links') or grafo.get('edges') or []

    grado = Counter()
    for e in enlaces:
        grado[e['source']] += 1
        grado[e['target']] += 1

    def archivo_de(id_nodo):
        ruta = (nodos.get(id_nodo) or {}).get('source_file') or ''
        ruta = ruta.replace('\\', '/')
        return None if not ruta or ruta.startswith(EXCLUIDOS) else ruta

    archivos = defaultdict(lambda: {'simbolos': [], 'comunidades': Counter()})
    for id_nodo, nodo in nodos.items():
        ruta = archivo_de(id_nodo)
        if not ruta:
            continue
        info = archivos[ruta]
        info['comunidades'][nodo.get('community_name') or ''] += 1
        if nodo.get('file_type') == 'code' and nodo.get('label') and not nodo['label'].endswith(('.py', '.js', '.html')):
            info['simbolos'].append((grado[id_nodo], nodo['label'], nodo.get('source_location')))

    aristas = defaultdict(Counter)
    for origen, destino, relacion in (_aristas_frontend(raiz) if raiz else []):
        for ruta in (origen, destino):
            archivos[ruta]  # un archivo sin símbolos (p. ej. una página HTML) también es nodo
        aristas[tuple(sorted((origen, destino)))][relacion] += 1
    for e in enlaces:
        origen, destino = archivo_de(e['source']), archivo_de(e['target'])
        if origen and destino and origen != destino:
            clave = tuple(sorted((origen, destino)))
            aristas[clave][e.get('relation', 'relacion')] += 1

    conexiones = Counter()
    for (a, b), relaciones in aristas.items():
        peso = sum(relaciones.values())
        conexiones[a] += peso
        conexiones[b] += peso

    lista_archivos = []
    for ruta, info in sorted(archivos.items()):
        simbolos = sorted(info['simbolos'], reverse=True)
        if not simbolos and not conexiones[ruta]:
            continue  # archivo sin nada que mostrar (p. ej. CLAUDE.md)
        lista_archivos.append({
            'id': ruta,
            'nombre': ruta.rsplit('/', 1)[-1],
            'area': _area(ruta),
            'simbolos': len(simbolos),
            'principales': [{'nombre': s[1], 'linea': s[2], 'conexiones': s[0]} for s in simbolos[:MAX_SIMBOLOS]],
            'conexiones': conexiones[ruta],
            'comunidad': info['comunidades'].most_common(1)[0][0] if info['comunidades'] else '',
        })

    lista_aristas = [
        {'origen': a, 'destino': b, 'peso': sum(rel.values()), 'relaciones': dict(rel.most_common(4))}
        for (a, b), rel in aristas.items()
    ]

    dioses = []
    for id_nodo, g in grado.most_common(40):
        nodo = nodos[id_nodo]
        ruta = archivo_de(id_nodo)
        if (ruta and nodo.get('file_type') == 'code' and not ruta.startswith('backend/tests/')
                and not nodo['label'].endswith(('.py', '.js', '.html'))):
            dioses.append({'nombre': nodo['label'], 'archivo': ruta, 'conexiones': g})
        if len(dioses) == 10:
            break

    return {
        'resumen': {
            'archivos': len(lista_archivos),
            'simbolos': len(nodos),
            'relaciones': len(enlaces),
            'comunidades': len({n.get('community') for n in nodos.values()}),
            'commit': (grafo.get('built_at_commit') or '')[:8],
        },
        'areas': ORDEN_AREAS,
        'archivos': lista_archivos,
        'aristas': lista_aristas,
        'nodosDios': dioses,
    }


@blueprint.route('/proyecto', methods=['GET'])
def proyecto():
    try:
        mtime = os.path.getmtime(RUTA_GRAFO)
    except OSError:
        return jsonify({'error': 'El grafo del proyecto no está disponible en esta instalación '
                                 '(falta graphify-out/graph.json). Genéralo con "graphify update ."'}), 404
    try:
        if _cache['mtime'] != mtime:
            with open(RUTA_GRAFO, encoding='utf-8') as archivo:
                _cache['datos'] = _resumir(json.load(archivo), RAIZ_PROYECTO)
            _cache['mtime'] = mtime
        return jsonify(_cache['datos'])
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'No se pudo leer el grafo del proyecto: {error}'}), 500
