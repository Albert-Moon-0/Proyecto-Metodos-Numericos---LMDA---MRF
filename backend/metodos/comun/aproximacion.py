"""
Motor común de aproximación por mínimos cuadrados

Este archivo NO es un método: es la caja de herramientas que comparten todos
los métodos del módulo de Aproximación (regresión lineal, regresión polinomial,
y las que se linealizan como la exponencial o la potencial). La idea es que
cada método nuevo sea una capa delgada encima de estas funciones, y que la
página comparativa pueda llamarlas directamente sin volver a implementar nada.

El planteamiento es el del curso. Dado un conjunto (xᵢ, yᵢ), i = 1..m, se busca
el polinomio

    Pₙ(x) = a₀ + a₁x + a₂x² + … + aₙxⁿ

que minimiza el error cuadrático

    E(a₀,…,aₙ) = Σ hᵢ²,   con   hᵢ = yᵢ − Pₙ(xᵢ)

Derivando E respecto de cada aⱼ e igualando a cero se llega a las ECUACIONES
NORMALES, que para n = 1 son justo las del pizarrón:

    m·a₀   + (Σxᵢ)·a₁  = Σyᵢ
    (Σxᵢ)·a₀ + (Σxᵢ²)·a₁ = Σxᵢyᵢ

es decir A·a = b, con

    A = [ m      Σxᵢ  ]        b = [ Σyᵢ   ]
        [ Σxᵢ    Σxᵢ² ]            [ Σxᵢyᵢ ]

y la solución se obtiene como a = A⁻¹·b.

Importante para la enseñanza: aquí se resuelve a propósito INVIRTIENDO A y
multiplicando, que es como se ve en clase, y se devuelven todos los pasos
intermedios (tabla, A, b, A⁻¹, el producto término a término) para poder
mostrarlos en pantalla. Para grados altos invertir no es lo más estable
numéricamente, por eso `sistema_mal_condicionado` avisa cuándo desconfiar.

Todo es Python puro: sin numpy, para no agregar dependencias al .exe.
"""

import math


class ErrorAproximacion(Exception):
    """Se lanza cuando los datos no permiten calcular la aproximación."""


# ---------------------------------------------------------------------------
# Lectura y validación de los puntos
# ---------------------------------------------------------------------------

def leer_puntos(crudo, minimo=2):
    """Acepta [{'x':..,'y':..}, ...] o [[x, y], ...] y devuelve (xs, ys)."""
    if not isinstance(crudo, (list, tuple)) or not crudo:
        raise ErrorAproximacion('Captura al menos dos puntos (xᵢ, yᵢ).')

    xs, ys = [], []
    for indice, punto in enumerate(crudo, start=1):
        if isinstance(punto, dict):
            valor_x, valor_y = punto.get('x'), punto.get('y')
        elif isinstance(punto, (list, tuple)) and len(punto) >= 2:
            valor_x, valor_y = punto[0], punto[1]
        else:
            raise ErrorAproximacion(f'El punto {indice} no tiene la forma (x, y).')

        try:
            x = float(str(valor_x).strip())
            y = float(str(valor_y).strip())
        except (TypeError, ValueError):
            raise ErrorAproximacion(f'El punto {indice} tiene un valor que no es número.')

        if not (math.isfinite(x) and math.isfinite(y)):
            raise ErrorAproximacion(f'El punto {indice} tiene un valor infinito o indefinido.')

        xs.append(x)
        ys.append(y)

    if len(xs) < minimo:
        raise ErrorAproximacion(f'Se necesitan al menos {minimo} puntos y hay {len(xs)}.')

    return xs, ys


def validar_grado(xs, grado):
    """Para ajustar un polinomio de grado n hacen falta n+1 valores de x distintos.

    Si no, la matriz A sale singular: hay infinitas rectas que pasan por un
    solo valor de x, y el sistema no puede elegir una.
    """
    distintos = len(set(xs))
    if distintos < grado + 1:
        raise ErrorAproximacion(
            f'Para un polinomio de grado {grado} se necesitan al menos {grado + 1} '
            f'valores de x distintos, y sólo hay {distintos}. '
            'Con menos, la matriz del sistema no tiene inversa.'
        )
    if len(xs) < grado + 1:
        raise ErrorAproximacion(
            f'Se necesitan al menos {grado + 1} puntos para un polinomio de grado {grado}.'
        )


# ---------------------------------------------------------------------------
# Tabla de sumatorias (la de la libreta)
# ---------------------------------------------------------------------------

def construir_tabla(xs, ys, grado=1):
    """Tabla con una fila por punto y el renglón de sumatorias.

    Para grado 1 las columnas son exactamente las del pizarrón:
    i, xᵢ, yᵢ, xᵢ·yᵢ, xᵢ², yᵢ². Para grados mayores se agregan las potencias
    que piden las ecuaciones normales (hasta x^2n y hasta x^n·y).

    Devuelve un dict con 'columnas' (definición), 'filas' y 'sumas'.
    """
    columnas = [
        {'clave': 'x', 'titulo': 'xᵢ'},
        {'clave': 'y', 'titulo': 'yᵢ'},
        {'clave': 'xy', 'titulo': 'xᵢ·yᵢ'},
        {'clave': 'x2', 'titulo': 'xᵢ²'},
    ]
    # Potencias extra que sólo aparecen de grado 2 en adelante.
    for potencia in range(3, 2 * grado + 1):
        columnas.append({'clave': f'x{potencia}', 'titulo': f'xᵢ^{potencia}'})
    for potencia in range(2, grado + 1):
        columnas.append({'clave': f'x{potencia}y', 'titulo': f'xᵢ^{potencia}·yᵢ'})
    columnas.append({'clave': 'y2', 'titulo': 'yᵢ²'})

    filas = []
    for indice, (x, y) in enumerate(zip(xs, ys), start=1):
        celdas = {'x': x, 'y': y, 'xy': x * y, 'x2': x * x, 'y2': y * y}
        for potencia in range(3, 2 * grado + 1):
            celdas[f'x{potencia}'] = x ** potencia
        for potencia in range(2, grado + 1):
            celdas[f'x{potencia}y'] = (x ** potencia) * y
        filas.append({'i': indice, **celdas})

    sumas = {columna['clave']: math.fsum(fila[columna['clave']] for fila in filas)
             for columna in columnas}

    return {'columnas': columnas, 'filas': filas, 'sumas': sumas, 'm': len(xs)}


def suma_potencias(xs, potencia):
    """Σ xᵢ^k, con el caso k = 0 resuelto aparte para que 0⁰ no moleste."""
    if potencia == 0:
        return float(len(xs))
    return math.fsum(x ** potencia for x in xs)


# ---------------------------------------------------------------------------
# Ecuaciones normales: A·a = b
# ---------------------------------------------------------------------------

def sistema_normal(xs, ys, grado=1):
    """Arma A (de (n+1)×(n+1)) y b del sistema de ecuaciones normales.

    A[j][k] = Σ xᵢ^(j+k)      b[j] = Σ xᵢ^j · yᵢ

    Para grado 1 eso da exactamente:
        A = [[m, Σx], [Σx, Σx²]]      b = [Σy, Σxy]
    """
    orden = grado + 1
    A = [[suma_potencias(xs, j + k) for k in range(orden)] for j in range(orden)]
    b = [math.fsum((x ** j) * y for x, y in zip(xs, ys)) if j > 0 else math.fsum(ys)
         for j in range(orden)]
    return A, b


def ecuaciones_legibles(A, b):
    """Las ecuaciones normales escritas con a₀, a₁, … para mostrarlas en pantalla."""
    ecuaciones = []
    for fila, termino in zip(A, b):
        partes = []
        for indice, coeficiente in enumerate(fila):
            partes.append({'coeficiente': coeficiente, 'incognita': f'a{indice}'})
        ecuaciones.append({'terminos': partes, 'igual': termino})
    return ecuaciones


# ---------------------------------------------------------------------------
# Álgebra matricial (Gauss-Jordan, sin numpy)
# ---------------------------------------------------------------------------

def _copiar(A):
    return [list(fila) for fila in A]


def determinante(A):
    """Determinante por eliminación con pivoteo parcial."""
    M = _copiar(A)
    n = len(M)
    signo = 1.0

    for columna in range(n):
        pivote = max(range(columna, n), key=lambda f: abs(M[f][columna]))
        if abs(M[pivote][columna]) < 1e-15:
            return 0.0
        if pivote != columna:
            M[columna], M[pivote] = M[pivote], M[columna]
            signo = -signo
        for fila in range(columna + 1, n):
            factor = M[fila][columna] / M[columna][columna]
            for k in range(columna, n):
                M[fila][k] -= factor * M[columna][k]

    producto = signo
    for i in range(n):
        producto *= M[i][i]
    return producto


def inversa(A):
    """A⁻¹ por Gauss-Jordan con pivoteo parcial.

    Se usa la inversa (y no una eliminación directa) porque así se enseña el
    método en el curso y porque la página muestra A⁻¹ como un paso visible.
    """
    n = len(A)
    M = _copiar(A)
    I = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]

    for columna in range(n):
        pivote = max(range(columna, n), key=lambda f: abs(M[f][columna]))
        if abs(M[pivote][columna]) < 1e-14:
            raise ErrorAproximacion(
                'La matriz del sistema no tiene inversa: los datos no determinan '
                'un único polinomio. Revisa que haya suficientes valores de x distintos.'
            )
        if pivote != columna:
            M[columna], M[pivote] = M[pivote], M[columna]
            I[columna], I[pivote] = I[pivote], I[columna]

        divisor = M[columna][columna]
        M[columna] = [valor / divisor for valor in M[columna]]
        I[columna] = [valor / divisor for valor in I[columna]]

        for fila in range(n):
            if fila == columna:
                continue
            factor = M[fila][columna]
            if factor == 0:
                continue
            M[fila] = [v - factor * w for v, w in zip(M[fila], M[columna])]
            I[fila] = [v - factor * w for v, w in zip(I[fila], I[columna])]

    return I


def multiplicar_matriz_vector(A, v):
    return [math.fsum(fila[k] * v[k] for k in range(len(v))) for fila in A]


def detalle_producto(A_inv, b):
    """El producto A⁻¹·b término a término, para enseñarlo en pantalla.

    Devuelve, por cada renglón, los sumandos A⁻¹[j][k]·b[k] y su total: es
    literalmente lo que se escribe a mano al multiplicar las matrices.
    """
    detalle = []
    for fila in A_inv:
        sumandos = [{'factorMatriz': fila[k], 'factorVector': b[k], 'producto': fila[k] * b[k]}
                    for k in range(len(b))]
        detalle.append({'sumandos': sumandos,
                        'total': math.fsum(s['producto'] for s in sumandos)})
    return detalle


def sistema_mal_condicionado(A):
    """Aviso de que la inversa puede traer mucho error de redondeo.

    Se usa una estimación barata del número de condición (norma infinito de A
    por la de A⁻¹). Con grados altos las ecuaciones normales se degradan rápido,
    y es mejor decirlo que entregar dígitos que no significan nada.
    """
    try:
        A_inv = inversa(A)
    except ErrorAproximacion:
        return True, math.inf

    def norma(M):
        return max(math.fsum(abs(valor) for valor in fila) for fila in M)

    condicion = norma(A) * norma(A_inv)
    return condicion > 1e8, condicion


# ---------------------------------------------------------------------------
# El polinomio resultante
# ---------------------------------------------------------------------------

def evaluar_polinomio(coeficientes, x):
    """Pₙ(x) por Horner: menos operaciones y menos error de redondeo."""
    resultado = 0.0
    for coeficiente in reversed(coeficientes):
        resultado = resultado * x + coeficiente
    return resultado


def texto_polinomio(coeficientes, decimales=6):
    """'P₁(x) = -0.36 + 1.538182x', listo para mostrar."""
    SUPERINDICES = '⁰¹²³⁴⁵⁶⁷⁸⁹'
    partes = []

    # Se redondea primero y luego se decide qué mostrar: un a₀ que vale 1e-16
    # debe desaparecer, no salir como "0 + 2.03x".
    redondeados = [round(c, decimales) for c in coeficientes]
    hay_alguno = any(valor != 0 for valor in redondeados)

    if not hay_alguno:
        grado_maximo = len(coeficientes) - 1
        subindice = ''.join('₀₁₂₃₄₅₆₇₈₉'[int(d)] for d in str(grado_maximo))
        return f'P{subindice}(x) = 0'

    for grado, coeficiente in enumerate(coeficientes):
        if redondeados[grado] == 0:
            continue

        valor = round(coeficiente, decimales)
        magnitud = abs(valor)
        # Decimales fijos y sin ceros de relleno (1.538182, no 1.53818 ni
        # 1.538182000). Se cae a notación científica sólo en los extremos.
        if magnitud != 0 and (magnitud < 1e-4 or magnitud >= 1e6):
            numero = f'{magnitud:.{decimales}e}'
        else:
            numero = f'{magnitud:.{decimales}f}'.rstrip('0').rstrip('.') or '0'

        if grado == 0:
            potencia = ''
        elif grado == 1:
            potencia = 'x'
        else:
            potencia = 'x' + ''.join(SUPERINDICES[int(d)] for d in str(grado))

        # Un coeficiente de 1 no se escribe: va 'x²', no '1x²'.
        if potencia and numero == '1':
            numero = ''

        if not partes:
            signo = '-' if valor < 0 else ''
            partes.append(f'{signo}{numero}{potencia}')
        else:
            signo = '−' if valor < 0 else '+'
            partes.append(f' {signo} {numero}{potencia}')

    cuerpo = ''.join(partes) if partes else '0'
    grado_maximo = len(coeficientes) - 1
    subindice = ''.join('₀₁₂₃₄₅₆₇₈₉'[int(d)] for d in str(grado_maximo))
    return f'P{subindice}(x) = {cuerpo}'


# ---------------------------------------------------------------------------
# Qué tan bueno es el ajuste
# ---------------------------------------------------------------------------

def metricas(xs, ys, coeficientes):
    """Residuos y medidas de bondad del ajuste.

    Sr = Σ(yᵢ − P(xᵢ))²  es el error cuadrático E que el método minimiza.
    St = Σ(yᵢ − ȳ)²      es lo que valdría el error si sólo se usara el promedio.
    r² = (St − Sr)/St    qué parte de la variación alcanza a explicar el polinomio.
    syx = √(Sr/(m−(n+1))) error estándar de la estimación.
    """
    m = len(xs)
    grado = len(coeficientes) - 1

    ajustados = [evaluar_polinomio(coeficientes, x) for x in xs]
    residuos = [y - estimado for y, estimado in zip(ys, ajustados)]

    Sr = math.fsum(residuo * residuo for residuo in residuos)
    promedio = math.fsum(ys) / m
    St = math.fsum((y - promedio) ** 2 for y in ys)

    r2 = (St - Sr) / St if St > 0 else None

    # El signo de r sólo tiene sentido en el ajuste lineal: lo da la pendiente.
    if r2 is not None and r2 >= 0:
        raiz = math.sqrt(r2)
        r = math.copysign(raiz, coeficientes[1]) if grado == 1 and len(coeficientes) > 1 else raiz
    else:
        r = None

    grados_libertad = m - (grado + 1)
    syx = math.sqrt(Sr / grados_libertad) if grados_libertad > 0 else None

    return {
        'ajustados': ajustados,
        'residuos': residuos,
        'errorCuadratico': Sr,     # el E(a₀, a₁) de la teoría
        'Sr': Sr,
        'St': St,
        'promedioY': promedio,
        'r2': r2,
        'r': r,
        'syx': syx,
        'gradosLibertad': grados_libertad,
        'residuoMaximo': max((abs(residuo) for residuo in residuos), default=None),
    }


def puntos_curva(coeficientes, x_min, x_max, cantidad=200):
    """Muestreo del polinomio para dibujarlo como curva continua."""
    if x_max <= x_min:
        margen = max(abs(x_min), 1.0) * 0.5
        x_min, x_max = x_min - margen, x_max + margen

    paso = (x_max - x_min) / cantidad
    xs = [x_min + i * paso for i in range(cantidad + 1)]
    return {'x': xs, 'y': [evaluar_polinomio(coeficientes, x) for x in xs]}


# ---------------------------------------------------------------------------
# El ajuste completo, de un jalón
# ---------------------------------------------------------------------------

def ajustar_minimos_cuadrados(xs, ys, grado=1):
    """Hace todo el camino y devuelve CADA paso por separado.

    Ésta es la función que usan los métodos y la que usará la comparativa:
    quien sólo quiera los coeficientes toma ['coeficientes'], y quien quiera
    enseñar el procedimiento toma la tabla, A, b, A⁻¹ y el producto.
    """
    validar_grado(xs, grado)

    tabla = construir_tabla(xs, ys, grado)
    A, b = sistema_normal(xs, ys, grado)

    det = determinante(A)
    A_inv = inversa(A)
    producto = detalle_producto(A_inv, b)
    coeficientes = [paso['total'] for paso in producto]

    mal_condicionado, condicion = sistema_mal_condicionado(A)

    return {
        'grado': grado,
        'm': len(xs),
        'tabla': tabla,
        'A': A,
        'b': b,
        'ecuaciones': ecuaciones_legibles(A, b),
        'determinante': det,
        'inversa': A_inv,
        'producto': producto,
        'coeficientes': coeficientes,
        'polinomio': texto_polinomio(coeficientes),
        # Verificación: A·a debería devolver b. Si no, algo salió mal.
        'verificacion': multiplicar_matriz_vector(A, coeficientes),
        'malCondicionado': mal_condicionado,
        'numeroCondicion': condicion,
        'metricas': metricas(xs, ys, coeficientes),
    }
