"""
Método: Aproximación exponencial (y potencial)

Ajusta a un conjunto de puntos (xᵢ, yᵢ) uno de estos dos modelos, o los dos
a la vez para poder compararlos:

    a)  y = b·e^(ax)        exponencial
    b)  y = b·xᵃ            potencial

Ninguno es lineal en sus incógnitas, pero los dos se vuelven una recta sacando
logaritmos:

    a)  ln y = ln b + a·x          →   z = a₀ + a₁·x      con z = ln y
    b)  ln y = ln b + a·ln x       →   z = a₀ + a₁·x'     con x' = ln x

En los dos casos se ajusta la recta con la MISMA regresión lineal por mínimos
cuadrados del método anterior y al final se deshace el cambio:

    a = a₁          b = e^(a₀)

La respuesta trae, por cada caso elegido y por separado:

  1. Tabla con los datos originales y los transformados, con sus sumatorias.
  2. Sistema de ecuaciones normales.
  3. La matriz A, los términos independientes b y la inversa A⁻¹.
  4. El producto A⁻¹·b término a término, que da [a₀, a₁].
  5. El DESPEJE paso a paso de a y de b, hasta armar la función final.
  6. Métricas en el espacio lineal y en el original, y datos para graficar.

Este archivo es una capa DELGADA: la matemática vive en `comun/linealizacion.py`
(el patrón transformar → regresión → despejar) y en `comun/aproximacion.py`
(el álgebra de mínimos cuadrados). Cuando se agregue otro modelo linealizable,
basta con describirlo en TRANSFORMACIONES: aquí no se toca nada.

Este archivo es independiente del resto de los métodos: si algo falla aquí,
no afecta a los demás.
"""

import math

from flask import Blueprint, jsonify, request

from metodos.comun.aproximacion import ErrorAproximacion, leer_puntos
from metodos.comun.linealizacion import (
    TRANSFORMACIONES,
    ajustar,
    evaluar_modelo,
    puntos_modelo,
)

blueprint = Blueprint('aproximacion_exponencial', __name__,
                      url_prefix='/api/aproximacion-exponencial')

PUNTOS_MAXIMOS = 500
CASOS_VALIDOS = ('exponencial', 'potencial')
MARGEN_GRAFICA = 0.06


class ErrorExponencial(Exception):
    """Se lanza cuando la entrada del usuario no es válida."""


def armar_grafica_caso(xs, ys, caso):
    """Datos para dibujar un caso, en los DOS espacios.

    En el original: los puntos, la curva reconstruida y los residuos.
    En el linealizado: los puntos transformados y la recta ajustada. Esa
    segunda vista es la que hace clic: los mismos datos que se veían curvos
    caen sobre una recta.
    """
    x_min, x_max = min(xs), max(xs)
    ancho = x_max - x_min
    relleno = (ancho * MARGEN_GRAFICA) if ancho > 0 else max(abs(x_min), 1.0) * 0.5

    curva = puntos_modelo(caso['clave'], caso['a'], caso['b_modelo'],
                          x_min - relleno, x_max + relleno, 160)

    original = caso['metricas']['original']
    residuos = []
    if original:
        residuos = [
            {'x': x, 'yDato': y, 'yModelo': estimado, 'residuo': residuo}
            for x, y, estimado, residuo in zip(
                xs, ys, original['estimados'], original['residuos'])
        ]

    X = caso['transformados']['x']
    Z = caso['transformados']['z']
    a0, a1 = caso['coeficientes']

    x_lin_min, x_lin_max = min(X), max(X)
    ancho_lin = x_lin_max - x_lin_min
    relleno_lin = (ancho_lin * 0.08) if ancho_lin > 0 else 0.5
    extremos = [x_lin_min - relleno_lin, x_lin_max + relleno_lin]

    return {
        'original': {
            'puntos': [{'x': x, 'y': y} for x, y in zip(xs, ys)],
            'curva': curva,
            'residuos': residuos,
        },
        'lineal': {
            'puntos': [{'x': x, 'y': z} for x, z in zip(X, Z)],
            'recta': {'x': extremos, 'y': [a0 + a1 * x for x in extremos]},
            'tituloX': caso['tituloX'],
            'tituloY': caso['tituloZ'],
        },
    }


@blueprint.route('/casos', methods=['GET'])
def listar_casos():
    """Los modelos que esta página sabe ajustar, para construir la interfaz."""
    return jsonify({'casos': [
        {
            'clave': clave,
            'nombre': transformacion['nombre'],
            'modelo': transformacion['modeloTexto'],
            'linealizacion': transformacion['linealizacion'],
            'cambio': transformacion['cambio'],
            'requiere': transformacion['requiere'],
        }
        for clave, transformacion in TRANSFORMACIONES.items()
    ]})


@blueprint.route('/calcular', methods=['POST'])
def calcular():
    try:
        datos = request.get_json(force=True, silent=True) or {}

        crudo = datos.get('puntos')
        if isinstance(crudo, (list, tuple)) and len(crudo) > PUNTOS_MAXIMOS:
            raise ErrorExponencial(f'No se pueden procesar más de {PUNTOS_MAXIMOS} puntos.')

        # Ojo con el `or`: una lista vacía es falsa, y si el usuario desmarcó
        # los dos casos hay que avisarle, no elegirle uno por su cuenta.
        seleccionados = datos.get('casos')
        if seleccionados is None:
            seleccionados = ['exponencial']
        if isinstance(seleccionados, str):
            seleccionados = [seleccionados]
        if not isinstance(seleccionados, (list, tuple)) or not seleccionados:
            raise ErrorExponencial('Elige al menos un caso: exponencial o potencial.')

        # Sin repetidos y en el orden del catálogo, para que la salida sea estable.
        seleccionados = [c for c in CASOS_VALIDOS if c in seleccionados] or list(seleccionados)

        desconocidos = [c for c in seleccionados if c not in CASOS_VALIDOS]
        if desconocidos:
            raise ErrorExponencial(f'Caso desconocido: {", ".join(desconocidos)}.')

        xs, ys = leer_puntos(crudo, minimo=2)

        # Cada caso se corre aislado: si el potencial no puede (porque hay una
        # x ≤ 0) el exponencial se entrega igual, con la nota de por qué faltó.
        casos = []
        for clave in seleccionados:
            try:
                caso = ajustar(xs, ys, clave)
            except ErrorAproximacion as error:
                casos.append({
                    'clave': clave,
                    'nombre': TRANSFORMACIONES[clave]['nombre'],
                    'modeloTexto': TRANSFORMACIONES[clave]['modeloTexto'],
                    'ok': False,
                    'error': str(error),
                })
                continue

            if not all(math.isfinite(valor) for valor in
                       (caso['a'], caso['b_modelo'], *caso['coeficientes'])):
                casos.append({
                    'clave': clave,
                    'nombre': caso['nombre'],
                    'modeloTexto': caso['modeloTexto'],
                    'ok': False,
                    'error': 'La solución no dio números finitos: los datos no siguen este modelo.',
                })
                continue

            caso['ok'] = True
            try:
                caso['grafica'] = armar_grafica_caso(xs, ys, caso)
            except Exception:  # noqa: BLE001 - la gráfica es un extra
                caso['grafica'] = None
            casos.append(caso)

        exitosos = [caso for caso in casos if caso.get('ok')]
        if not exitosos:
            # Los dos casos suelen fallar por lo mismo (una y ≤ 0): se dice una vez.
            motivos = []
            for caso in casos:
                motivo = caso.get('error', '')
                if motivo and motivo not in motivos:
                    motivos.append(motivo)
            raise ErrorExponencial('Ningún caso se pudo ajustar. ' + ' '.join(motivos))

        # Cuál ajusta mejor estos datos: se compara el error en el espacio
        # ORIGINAL, no en el linealizado. El usuario quiere saber qué tan cerca
        # queda la curva de SUS datos, no de los logaritmos de sus datos.
        mejor = None
        comparacion = []
        for caso in exitosos:
            original = caso['metricas']['original']
            comparacion.append({
                'clave': caso['clave'],
                'nombre': caso['nombre'],
                'modelo': caso['modelo'],
                'Sr': original['Sr'] if original else None,
                'r2': original['r2'] if original else None,
                'syx': original['syx'] if original else None,
                'r2Lineal': caso['metricas']['lineal']['r2'],
            })

        comparables = [c for c in comparacion
                       if c['Sr'] is not None and math.isfinite(c['Sr'])]
        if len(comparables) > 1:
            mejor = min(comparables, key=lambda c: c['Sr'])['clave']

        nombres = {caso['clave']: caso['nombre'] for caso in exitosos}
        modelos = '   ·   '.join(caso['modelo'] for caso in exitosos)

        mensaje = modelos
        if mejor:
            mensaje += f'   →   ajusta mejor el caso {nombres[mejor].lower()} ' \
                       '(menor error cuadrático sobre los datos originales).'

        return jsonify({
            'mensaje': mensaje,
            'm': len(xs),
            'casos': casos,
            'comparacion': comparacion,
            'mejor': mejor,
            'puntos': [{'x': x, 'y': y} for x, y in zip(xs, ys)],
        })

    except (ErrorExponencial, ErrorAproximacion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001 - aislar errores de este método
        return jsonify({'error': f'Error inesperado en Aproximación exponencial: {error}'}), 500


@blueprint.route('/evaluar', methods=['POST'])
def evaluar():
    """Evalúa el modelo ya construido en un x cualquiera."""
    try:
        datos = request.get_json(force=True, silent=True) or {}

        clave = datos.get('caso')
        if clave not in CASOS_VALIDOS:
            raise ErrorExponencial('Primero hay que calcular la aproximación.')

        try:
            a = float(datos.get('a'))
            b = float(datos.get('b'))
            x = float(str(datos.get('x')).strip())
        except (TypeError, ValueError):
            raise ErrorExponencial('El valor de x debe ser un número.')

        if clave == 'potencial' and x <= 0:
            raise ErrorExponencial('En el caso potencial, x debe ser mayor que cero.')

        try:
            y = evaluar_modelo(clave, a, b, x)
        except (OverflowError, ValueError):
            raise ErrorExponencial('El resultado se desborda para ese valor de x.')

        return jsonify({'x': x, 'y': y, 'caso': clave})

    except (ErrorExponencial, ErrorAproximacion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'Error inesperado al evaluar: {error}'}), 500
