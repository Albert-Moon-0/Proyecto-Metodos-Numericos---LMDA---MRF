"""
Motor común de aproximación por LINEALIZACIÓN

Hay modelos que no son polinomios pero que se vuelven una recta con un cambio
de variable. Una vez transformados, se les aplica exactamente la misma
regresión lineal de `aproximacion.py` y al final se deshace el cambio.

Los dos casos del curso:

  a) y = b·e^(ax)      →   ln y = ln b + a·x
                           z = c + a·x        con z = ln y, c = ln b

  b) y = b·x^a         →   ln y = ln b + a·ln x
                           z = c + a·x'       con z = ln y, x' = ln x, c = ln b

En los dos, la recta que se ajusta es z = a₀ + a₁·x', y el despeje es el mismo:

      a = a₁              b = e^(a₀)

Lo que cambia entre un caso y otro es ÚNICAMENTE cómo se transforma x: en (a)
se deja igual y en (b) se le saca logaritmo. Por eso aquí no hay dos
implementaciones sino una sola, parametrizada por una "transformación".

Agregar otro modelo linealizable es agregar una entrada a TRANSFORMACIONES.
Por ejemplo, y = 1/(a + bx) se linealiza con z = 1/y, y y = a + b·ln x con
x' = ln x: ninguno de los dos necesita código nuevo, sólo su descripción.

Una advertencia honesta que la página muestra: al ajustar sobre los datos
transformados se minimiza el error de ln y, NO el de y. Eso le da más peso a
los valores chicos, así que el resultado no es el mismo que daría un ajuste
no lineal directo sobre los datos originales. Por eso aquí se reportan las
métricas en los dos espacios.

Este archivo se apoya en `aproximacion.py` y no reimplementa nada de álgebra.
"""

import math

from metodos.comun.aproximacion import (
    ErrorAproximacion,
    detalle_producto,
    determinante,
    ecuaciones_legibles,
    inversa,
    multiplicar_matriz_vector,
    sistema_normal,
)


# ---------------------------------------------------------------------------
# Catálogo de transformaciones
# ---------------------------------------------------------------------------
#
#   transformarX / transformarZ   el cambio de variable
#   validar                       qué datos admite (logaritmos piden positivos)
#   modelo(a, b, x)               la función reconstruida
#   despeje                       cómo salen a y b de a₀ y a₁
#   columnas                      qué columnas lleva la tabla de ese caso

def _ln_positivo(valor, etiqueta, indice):
    if valor <= 0:
        raise ErrorAproximacion(
            f'El punto {indice} tiene {etiqueta} = {valor:g}, y este caso necesita '
            f'sacarle logaritmo: todos los valores de {etiqueta} deben ser mayores que cero.'
        )
    return math.log(valor)


TRANSFORMACIONES = {
    'exponencial': {
        'nombre': 'Exponencial',
        'modeloTexto': 'y = b·e^(ax)',
        'linealizacion': 'ln y = ln b + a·x',
        'cambio': "z = ln y,  x' = x",
        'transformarX': lambda x, i: x,
        'transformarZ': lambda y, i: _ln_positivo(y, 'y', i),
        'modelo': lambda a, b, x: b * math.exp(a * x),
        'tituloX': 'xᵢ',
        'tituloZ': "yᵢ' = ln(yᵢ)",
        'columnas': [
            {'clave': 'x', 'titulo': 'xᵢ'},
            {'clave': 'y', 'titulo': 'yᵢ'},
            {'clave': 'z', 'titulo': "yᵢ' = ln(yᵢ)"},
            {'clave': 'x2', 'titulo': 'xᵢ²'},
            {'clave': 'xz', 'titulo': "yᵢ'·xᵢ"},
        ],
        'requiere': 'Todos los valores de y deben ser mayores que cero.',
    },
    'potencial': {
        'nombre': 'Potencial',
        'modeloTexto': 'y = b·xᵃ',
        'linealizacion': 'ln y = ln b + a·ln x',
        'cambio': "z = ln y,  x' = ln x",
        'transformarX': lambda x, i: _ln_positivo(x, 'x', i),
        'transformarZ': lambda y, i: _ln_positivo(y, 'y', i),
        'modelo': lambda a, b, x: b * (x ** a),
        'tituloX': "xᵢ' = ln(xᵢ)",
        'tituloZ': "yᵢ' = ln(yᵢ)",
        'columnas': [
            {'clave': 'x', 'titulo': 'xᵢ'},
            {'clave': 'y', 'titulo': 'yᵢ'},
            {'clave': 'xt', 'titulo': 'ln(xᵢ)'},
            {'clave': 'z', 'titulo': 'ln(yᵢ)'},
            {'clave': 'x2', 'titulo': 'ln(xᵢ)²'},
            {'clave': 'xz', 'titulo': 'ln(xᵢ)·ln(yᵢ)'},
        ],
        'requiere': 'Todos los valores de x y de y deben ser mayores que cero.',
    },
}


# ---------------------------------------------------------------------------
# Tabla con los datos originales y los transformados juntos
# ---------------------------------------------------------------------------

def construir_tabla(xs, ys, clave):
    """Tabla al estilo de la libreta: primero xᵢ y yᵢ, luego las transformadas.

    Se dejan las columnas originales a propósito, para que se vea de dónde
    salió cada logaritmo y no parezca que los números aparecieron solos.
    """
    transformacion = TRANSFORMACIONES[clave]
    columnas = transformacion['columnas']

    filas = []
    for indice, (x, y) in enumerate(zip(xs, ys), start=1):
        xt = transformacion['transformarX'](x, indice)
        z = transformacion['transformarZ'](y, indice)
        filas.append({
            'i': indice,
            'x': x, 'y': y,
            'xt': xt, 'z': z,
            'x2': xt * xt,
            'xz': xt * z,
        })

    sumas = {columna['clave']: math.fsum(fila[columna['clave']] for fila in filas)
             for columna in columnas}

    return {'columnas': columnas, 'filas': filas, 'sumas': sumas, 'm': len(xs)}


def transformar(xs, ys, clave):
    """Devuelve (x', z) ya transformados, validando el dominio de cada log."""
    transformacion = TRANSFORMACIONES[clave]
    X, Z = [], []
    for indice, (x, y) in enumerate(zip(xs, ys), start=1):
        X.append(transformacion['transformarX'](x, indice))
        Z.append(transformacion['transformarZ'](y, indice))
    return X, Z


# ---------------------------------------------------------------------------
# El despeje: de a₀ y a₁ a los parámetros del modelo
# ---------------------------------------------------------------------------

def despejar(clave, a0, a1, decimales=6):
    """Reconstruye a y b, y devuelve el razonamiento escrito paso por paso.

    Éste es el paso que más se salta la gente: la regresión NO devuelve b,
    devuelve ln b. Hay que exponenciar.
    """
    transformacion = TRANSFORMACIONES[clave]

    a = a1
    try:
        b = math.exp(a0)
    except OverflowError:
        raise ErrorAproximacion(
            f'Al despejar b = e^(a₀) con a₀ = {a0:g} el resultado se desborda. '
            'Revisa los datos: probablemente no siguen este modelo.'
        )

    def formatear(valor):
        if valor != 0 and (abs(valor) < 1e-4 or abs(valor) >= 1e7):
            return f'{valor:.{decimales}e}'
        return f'{valor:.{decimales}f}'.rstrip('0').rstrip('.') or '0'

    variable_x = 'x' if clave == 'exponencial' else 'ln x'

    pasos = [
        {
            'titulo': 'Modelo original',
            'formula': transformacion['modeloTexto'],
            'nota': 'Las incógnitas son a y b; así no es lineal.',
        },
        {
            'titulo': 'Se le saca logaritmo a los dos lados',
            'formula': transformacion['linealizacion'],
            'nota': f'Queda lineal en {variable_x}: ya se puede usar mínimos cuadrados.',
        },
        {
            'titulo': 'Se compara con la recta ajustada',
            'formula': "z = a₀ + a₁·x'     con   " + transformacion['cambio'],
            'nota': 'Término a término: a₀ ocupa el lugar de ln b, y a₁ el de a.',
        },
        {
            'titulo': 'Despeje de a',
            'formula': f'a = a₁ = {formatear(a1)}',
            'nota': 'El exponente sale directo: es la pendiente de la recta.',
        },
        {
            'titulo': 'Despeje de b',
            'formula': f'a₀ = ln b   ⇒   b = e^(a₀) = e^({formatear(a0)}) = {formatear(b)}',
            'nota': 'Aquí está el detalle que más se olvida: la regresión da ln b, no b. '
                    'Hay que exponenciar para recuperarlo.',
        },
    ]

    if clave == 'exponencial':
        modelo_texto = f'y = {formatear(b)}·e^({formatear(a)}x)'
    else:
        modelo_texto = f'y = {formatear(b)}·x^({formatear(a)})'

    pasos.append({
        'titulo': 'Función de aproximación',
        'formula': modelo_texto,
        'nota': 'Sustituyendo a y b en el modelo original.',
    })

    return {'a': a, 'b': b, 'pasos': pasos, 'modeloTexto': modelo_texto}


# ---------------------------------------------------------------------------
# Métricas en los dos espacios
# ---------------------------------------------------------------------------

def _metricas_basicas(observados, estimados, parametros):
    """Sr, St, r² y error estándar para cualquier par (observado, estimado)."""
    m = len(observados)
    residuos = [o - e for o, e in zip(observados, estimados)]

    Sr = math.fsum(r * r for r in residuos)
    promedio = math.fsum(observados) / m
    St = math.fsum((o - promedio) ** 2 for o in observados)

    r2 = (St - Sr) / St if St > 0 else None
    grados = m - parametros
    syx = math.sqrt(Sr / grados) if grados > 0 else None

    return {
        'residuos': residuos,
        'estimados': estimados,
        'Sr': Sr,
        'St': St,
        'r2': r2,
        'promedio': promedio,
        'syx': syx,
        'gradosLibertad': grados,
        'residuoMaximo': max((abs(r) for r in residuos), default=None),
    }


def metricas_dobles(xs, ys, X, Z, clave, a, b, coeficientes):
    """Calidad del ajuste medida en el espacio LINEAL y en el ORIGINAL.

    No son lo mismo y la diferencia importa: el método minimiza el error de la
    recta (espacio lineal), pero al usuario le interesa el error sobre sus
    datos de verdad (espacio original). Un r² lineal muy bueno puede venir
    acompañado de un ajuste mediocre sobre los datos sin transformar.
    """
    transformacion = TRANSFORMACIONES[clave]

    estimados_z = [coeficientes[0] + coeficientes[1] * x for x in X]
    lineal = _metricas_basicas(Z, estimados_z, 2)

    estimados_y = []
    for x in xs:
        try:
            valor = transformacion['modelo'](a, b, x)
        except (OverflowError, ValueError):
            valor = math.inf
        estimados_y.append(valor)

    if all(math.isfinite(valor) for valor in estimados_y):
        original = _metricas_basicas(ys, estimados_y, 2)
    else:
        original = None

    return {'lineal': lineal, 'original': original}


# ---------------------------------------------------------------------------
# El ajuste completo de un caso
# ---------------------------------------------------------------------------

def ajustar(xs, ys, clave):
    """Hace todo el camino de un caso y devuelve CADA paso por separado.

    Igual que `ajustar_minimos_cuadrados`: quien sólo quiera el modelo toma
    ['a'] y ['b']; quien quiera enseñar el procedimiento toma la tabla, A, b,
    A⁻¹, el producto y el despeje.
    """
    if clave not in TRANSFORMACIONES:
        raise ErrorAproximacion(f'Caso de aproximación desconocido: {clave}.')

    transformacion = TRANSFORMACIONES[clave]

    tabla = construir_tabla(xs, ys, clave)
    X, Z = transformar(xs, ys, clave)

    if len(set(X)) < 2:
        raise ErrorAproximacion(
            f'Caso {transformacion["nombre"].lower()}: después del cambio de variable '
            'todos los valores de x quedan iguales, así que la recta no queda determinada.'
        )

    # A partir de aquí es regresión lineal normal sobre los datos transformados:
    # se reutiliza tal cual el álgebra de aproximacion.py.
    A, b_vector = sistema_normal(X, Z, 1)
    det = determinante(A)
    A_inv = inversa(A)
    producto = detalle_producto(A_inv, b_vector)
    coeficientes = [paso['total'] for paso in producto]

    despeje = despejar(clave, coeficientes[0], coeficientes[1])
    metricas = metricas_dobles(xs, ys, X, Z, clave, despeje['a'], despeje['b'], coeficientes)

    return {
        'clave': clave,
        'nombre': transformacion['nombre'],
        'modeloTexto': transformacion['modeloTexto'],
        'linealizacion': transformacion['linealizacion'],
        'cambio': transformacion['cambio'],
        'tituloX': transformacion['tituloX'],
        'tituloZ': transformacion['tituloZ'],
        'm': len(xs),
        'tabla': tabla,
        'transformados': {'x': X, 'z': Z},
        'A': A,
        'b': b_vector,
        'ecuaciones': ecuaciones_legibles(A, b_vector),
        'determinante': det,
        'inversa': A_inv,
        'producto': producto,
        'coeficientes': coeficientes,
        'verificacion': multiplicar_matriz_vector(A, coeficientes),
        'a': despeje['a'],
        'b_modelo': despeje['b'],
        'despeje': despeje,
        'modelo': despeje['modeloTexto'],
        'metricas': metricas,
    }


def evaluar_modelo(clave, a, b, x):
    return TRANSFORMACIONES[clave]['modelo'](a, b, x)


def puntos_modelo(clave, a, b, x_min, x_max, cantidad=200):
    """Muestreo de la curva reconstruida, para dibujarla sobre los datos."""
    transformacion = TRANSFORMACIONES[clave]

    if x_max <= x_min:
        margen = max(abs(x_min), 1.0) * 0.5
        x_min, x_max = x_min - margen, x_max + margen

    # En el caso potencial x debe ser positivo: la curva no existe en x ≤ 0.
    if clave == 'potencial':
        x_min = max(x_min, 1e-9)
        if x_max <= x_min:
            x_max = x_min * 10

    paso = (x_max - x_min) / cantidad
    xs, ys = [], []
    for i in range(cantidad + 1):
        x = x_min + i * paso
        xs.append(x)
        try:
            valor = transformacion['modelo'](a, b, x)
            ys.append(valor if math.isfinite(valor) else None)
        except (OverflowError, ValueError):
            ys.append(None)

    return {'x': xs, 'y': ys}
