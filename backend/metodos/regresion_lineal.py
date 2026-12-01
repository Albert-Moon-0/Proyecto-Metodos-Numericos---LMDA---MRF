"""
Método: Regresión lineal (mínimos cuadrados)

Dado un conjunto de valores (xᵢ, yᵢ), i = 1..m, busca la recta

    P₁(x) = a₀ + a₁x

que minimiza el error cuadrático E(a₀, a₁) = Σ hᵢ², con hᵢ = yᵢ − P₁(xᵢ).

El procedimiento es el del curso, y la respuesta trae CADA paso por separado
para poder mostrarlos en pantalla uno por uno:

  1. Tabla con xᵢ, yᵢ, xᵢ·yᵢ, xᵢ², yᵢ² y el renglón de sumatorias.
  2. Sistema de ecuaciones normales:
         m·a₀   + (Σxᵢ)·a₁  = Σyᵢ
         (Σxᵢ)·a₀ + (Σxᵢ²)·a₁ = Σxᵢyᵢ
  3. La matriz A y los términos independientes b.
  4. La matriz inversa A⁻¹.
  5. El producto A⁻¹·b término a término, que da [a₀, a₁].
  6. El polinomio, las métricas del ajuste y los datos de la gráfica.

Este archivo es una capa DELGADA: toda la matemática vive en
`comun/aproximacion.py`, que es el motor compartido del módulo. Así, cuando se
agreguen regresión polinomial, exponencial o potencial, y la página comparativa
de aproximación, no se reimplementa nada: se vuelve a llamar al mismo motor.
De hecho este mismo archivo ya acepta `grado`, porque el motor es general; la
página sólo usa grado 1.

Este archivo es independiente del resto de los métodos: si algo falla aquí,
no afecta a los demás.
"""

import math

from flask import Blueprint, jsonify, request

from metodos.comun.aproximacion import (
    ErrorAproximacion,
    ajustar_minimos_cuadrados,
    evaluar_polinomio,
    leer_puntos,
    puntos_curva,
)

blueprint = Blueprint('regresion_lineal', __name__, url_prefix='/api/regresion-lineal')

GRADO_MAXIMO = 6
PUNTOS_MAXIMOS = 500
MARGEN_GRAFICA = 0.08   # cuánto se extiende la recta más allá de los datos


class ErrorRegresionLineal(Exception):
    """Se lanza cuando la entrada del usuario no es válida."""


def armar_grafica(xs, ys, coeficientes, metricas):
    """Datos para dibujar: los puntos, la recta, los residuos y la media.

    Los residuos se mandan como segmentos verticales (xᵢ, yᵢ) → (xᵢ, P(xᵢ)):
    son los hᵢ del dibujo de la teoría, y verlos es la mejor forma de entender
    qué es lo que el método está minimizando.
    """
    x_min, x_max = min(xs), max(xs)
    ancho = x_max - x_min
    relleno = (ancho * MARGEN_GRAFICA) if ancho > 0 else max(abs(x_min), 1.0) * 0.5

    curva = puntos_curva(coeficientes, x_min - relleno, x_max + relleno, 120)

    residuos = [
        {'x': x, 'yDato': y, 'yRecta': ajustado, 'residuo': residuo}
        for x, y, ajustado, residuo in zip(xs, ys, metricas['ajustados'], metricas['residuos'])
    ]

    return {
        'puntos': [{'x': x, 'y': y} for x, y in zip(xs, ys)],
        'recta': curva,
        'residuos': residuos,
        'promedioY': metricas['promedioY'],
    }


@blueprint.route('/calcular', methods=['POST'])
def calcular():
    try:
        datos = request.get_json(force=True, silent=True) or {}

        crudo = datos.get('puntos')
        if isinstance(crudo, (list, tuple)) and len(crudo) > PUNTOS_MAXIMOS:
            raise ErrorRegresionLineal(f'No se pueden procesar más de {PUNTOS_MAXIMOS} puntos.')

        # El motor es general; esta página usa grado 1, pero se deja abierto
        # para que la futura página de regresión polinomial use el mismo endpoint.
        grado = datos.get('grado', 1)
        try:
            grado = int(grado)
        except (TypeError, ValueError):
            raise ErrorRegresionLineal('El grado debe ser un número entero.')
        if grado < 1 or grado > GRADO_MAXIMO:
            raise ErrorRegresionLineal(f'El grado debe estar entre 1 y {GRADO_MAXIMO}.')

        xs, ys = leer_puntos(crudo, minimo=2)
        ajuste = ajustar_minimos_cuadrados(xs, ys, grado)

        metricas = ajuste['metricas']
        coeficientes = ajuste['coeficientes']

        if not all(math.isfinite(valor) for valor in coeficientes):
            raise ErrorRegresionLineal(
                'La solución no es un número finito. Revisa que los puntos no estén '
                'todos sobre la misma vertical.'
            )

        mensaje = (
            f'{ajuste["polinomio"]}   '
            f'(m = {ajuste["m"]} puntos, r² = {metricas["r2"]:.6f}, '
            f'error cuadrático E = {metricas["errorCuadratico"]:.6g})'
            if metricas['r2'] is not None else
            f'{ajuste["polinomio"]}   (m = {ajuste["m"]} puntos, '
            f'error cuadrático E = {metricas["errorCuadratico"]:.6g})'
        )

        advertencia = None
        if ajuste['malCondicionado']:
            advertencia = (
                f'La matriz del sistema está mal condicionada (número de condición ≈ '
                f'{ajuste["numeroCondicion"]:.3g}): los últimos dígitos de los coeficientes '
                'pueden no ser confiables.'
            )
            mensaje += '  ' + advertencia

        respuesta = {
            'mensaje': mensaje,
            'advertencia': advertencia,
            'grado': grado,
            'm': ajuste['m'],
            'tabla': ajuste['tabla'],
            'ecuaciones': ajuste['ecuaciones'],
            'A': ajuste['A'],
            'b': ajuste['b'],
            'determinante': ajuste['determinante'],
            'inversa': ajuste['inversa'],
            'producto': ajuste['producto'],
            'coeficientes': coeficientes,
            'polinomio': ajuste['polinomio'],
            'verificacion': ajuste['verificacion'],
            'numeroCondicion': ajuste['numeroCondicion'],
            'metricas': {
                'errorCuadratico': metricas['errorCuadratico'],
                'Sr': metricas['Sr'],
                'St': metricas['St'],
                'r2': metricas['r2'],
                'r': metricas['r'],
                'syx': metricas['syx'],
                'promedioY': metricas['promedioY'],
                'gradosLibertad': metricas['gradosLibertad'],
                'residuoMaximo': metricas['residuoMaximo'],
                'residuos': metricas['residuos'],
                'ajustados': metricas['ajustados'],
            },
        }

        # La gráfica es un extra: si falla, el cálculo se entrega igual.
        try:
            respuesta['grafica'] = armar_grafica(xs, ys, coeficientes, metricas)
        except Exception:  # noqa: BLE001
            respuesta['grafica'] = None

        return jsonify(respuesta)

    except (ErrorRegresionLineal, ErrorAproximacion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001 - aislar errores de este método
        return jsonify({'error': f'Error inesperado en Regresión lineal: {error}'}), 500


@blueprint.route('/evaluar', methods=['POST'])
def evaluar():
    """Evalúa el polinomio ya calculado en un x cualquiera.

    Sirve para la pregunta natural después de ajustar: "¿y cuánto vale en x = 12?".
    """
    try:
        datos = request.get_json(force=True, silent=True) or {}
        coeficientes = datos.get('coeficientes')
        if not isinstance(coeficientes, (list, tuple)) or not coeficientes:
            raise ErrorRegresionLineal('Primero hay que calcular la regresión.')

        try:
            x = float(str(datos.get('x')).strip())
        except (TypeError, ValueError):
            raise ErrorRegresionLineal('El valor de x debe ser un número.')

        y = evaluar_polinomio([float(c) for c in coeficientes], x)
        return jsonify({'x': x, 'y': y})

    except (ErrorRegresionLineal, ErrorAproximacion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001
        return jsonify({'error': f'Error inesperado al evaluar: {error}'}), 500
