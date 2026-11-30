"""
Método: Ecuaciones diferenciales ordinarias de orden n con valor inicial

Resuelve un problema de valor inicial de orden m en a <= t <= b:

    y⁽ᵐ⁾(t) = f( t, y, y', y'', ..., y⁽ᵐ⁻¹⁾ )
    y(a) = α₁,  y'(a) = α₂,  ...,  y⁽ᵐ⁻¹⁾(a) = α_m

La idea es NO resolver la ecuación de orden m directamente, sino convertirla en un
sistema de m ecuaciones de primer orden con el cambio de variable:

    u₁(t) = y(t)
    u₂(t) = y'(t)
    ...
    u_m(t) = y⁽ᵐ⁻¹⁾(t)

con lo que el sistema queda:

    u₁' = u₂
    u₂' = u₃
    ...
    u_{m-1}' = u_m
    u_m' = f( t, u₁, u₂, ..., u_m )          <-- la única ecuación "real"

y las condiciones iniciales u₁(a) = α₁, u₂(a) = α₂, ..., u_m(a) = α_m.

Una vez que todo es un sistema de primer orden, cualquier método de un paso se aplica
igual, nada más que trabajando con vectores W = (w₁, w₂, ..., w_m):

    Euler:        W_{i+1} = W_i + h·F(t_i, W_i)
    Punto medio:  W_{i+1} = W_i + K₂,           K₁ = h·F(t_i, W_i)
                                                K₂ = h·F(t_i + h/2, W_i + K₁/2)
    Heun (RK-2):  W_{i+1} = W_i + (K₁ + K₂)/2,  K₂ = h·F(t_i + h, W_i + K₁)
    RK-4:         W_{i+1} = W_i + (K₁ + 2K₂ + 2K₃ + K₄)/6

donde para RK-4, componente por componente (j = 1..m):

    K₁,ⱼ = h·fⱼ( t_i, w₁,ᵢ, ..., w_m,ᵢ )
    K₂,ⱼ = h·fⱼ( t_i + h/2, w₁,ᵢ + ½K₁,₁, ..., w_m,ᵢ + ½K₁,m )
    K₃,ⱼ = h·fⱼ( t_i + h/2, w₁,ᵢ + ½K₂,₁, ..., w_m,ᵢ + ½K₂,m )
    K₄,ⱼ = h·fⱼ( t_i + h,   w₁,ᵢ + K₃,₁,  ..., w_m,ᵢ + K₃,m )

Ojo: cada etapa usa TODAS las componentes de la etapa anterior (K₃ usa K₂ completo,
K₄ usa K₃ completo). Ése es el detalle que más se equivoca a mano.

Error y convergencia
--------------------
El error se mide contra una referencia:
  * la solución exacta y(t), si el usuario la escribe; o
  * una solución de referencia con RK-4 y un paso mucho más fino, si no la escribe.

Además se hace un estudio de convergencia: se repite el cálculo con n, 2n, 4n, 8n
subintervalos y se mira cómo cae el error final. Si el método es de orden p, al
partir h a la mitad el error debe dividirse ≈ 2^p, y

    p ≈ log₂( error(h) / error(h/2) )

se calcula en la tabla para que se vea el orden "experimental" del método.

Este archivo es independiente del resto de los métodos: si algo falla aquí,
no afecta a los demás.
"""

import math

from flask import Blueprint, jsonify, request

from metodos.comun.parser_funciones import (
    ErrorFuncion,
    _compilar_codigo,
    _entorno_base,
    _leer_entero_positivo,
    _leer_numero,
    _preparar_arbol,
)

blueprint = Blueprint('edo_orden_n', __name__, url_prefix='/api/edo-orden-n')

ORDEN_MAXIMO = 4          # y, y', y'', y''' -> suficiente para un curso
SUBINTERVALOS_MAXIMOS = 2000
NODOS_MAXIMOS_TABLA = 400     # a partir de aquí la tabla se muestrea
PUNTOS_MAXIMOS_GRAFICA = 600  # a partir de aquí la gráfica se muestrea
PUNTOS_CURVA_EXACTA = 400     # resolución de la curva suave y(t)
NIVELES_CONVERGENCIA = 4      # n, 2n, 4n, 8n
NODOS_REFERENCIA = 4000       # mínimo de pasos de la solución de referencia
NODOS_REFERENCIA_MAXIMOS = 32000


class ErrorEdoOrdenN(Exception):
    """Se lanza cuando la entrada del usuario no es válida."""


# ---------------------------------------------------------------------------
# Parser: f(t, u₁, ..., u_m) con alias cómodos (y, y', y''...)
# ---------------------------------------------------------------------------
#
# Se reutiliza el parser seguro del proyecto (metodos/comun/parser_funciones.py),
# el mismo que usa integracion_multiple.py para f(x, y):
#
#   _preparar_arbol  valida la expresión (sólo nombres y operaciones permitidos)
#   _compilar_codigo la compila
#   _entorno_base    da el entorno restringido (sin builtins)
#
# La evaluación se hace aquí y NO con el ayudante privado `_evaluar`, porque esa
# función cambia de firma entre versiones del parser (en algunas pide un
# argumento `punto` adicional). Como el árbol ya viene validado y el entorno ya
# viene restringido, evaluarlo aquí es exactamente igual de seguro y este archivo
# deja de depender de un detalle interno que puede cambiar.

def _crear_funcion_multi(texto, variables, nombre_funcion):
    """Devuelve una función de Python a partir del texto, con varias variables."""
    arbol = _preparar_arbol(texto, variables=variables, nombre_funcion=nombre_funcion)
    codigo = _compilar_codigo(arbol)
    globales = dict(_entorno_base())
    nombres = tuple(variables)

    def evaluar(**valores):
        resultado = eval(codigo, globales, valores)  # noqa: S307 - árbol ya validado
        # Si el parser compila la expresión como una lambda en vez de como una
        # expresión suelta, lo que regresa es una función: se llama con el punto.
        if callable(resultado):
            resultado = resultado(*[valores[nombre] for nombre in nombres])
        return resultado

    # Prueba temprana: así un error de sintaxis o un nombre desconocido se avisa
    # de inmediato y con mensaje claro, no a media integración.
    try:
        evaluar(**{nombre: 1.0 for nombre in nombres})
    except ErrorFuncion:
        raise
    except (ValueError, ZeroDivisionError, OverflowError):
        pass   # el punto de prueba puede caer fuera del dominio; eso no es error
    except Exception as error:  # noqa: BLE001
        raise ErrorEdoOrdenN(f'No se pudo evaluar {nombre_funcion}: {error}')

    return evaluar


def _alias_de_derivadas(m):
    """Nombres alternativos: y = u₁, yp = u₂, ypp = u₃, yppp = u₄ (y dy, d2y, d3y)."""
    alias = {'y': 0}
    etiquetas = [('yp', 'dy'), ('ypp', 'd2y'), ('yppp', 'd3y')]
    for indice, nombres in enumerate(etiquetas, start=1):
        if indice < m:
            for nombre in nombres:
                alias[nombre] = indice
    return alias


def crear_f_sistema(texto, m):
    """Construye F(t, W) = (u₂, u₃, ..., u_m, f(t, u₁..u_m)) para el sistema."""
    if not isinstance(texto, str) or not texto.strip():
        raise ErrorEdoOrdenN('Escribe la ecuación despejada para la derivada mayor.')

    alias = _alias_de_derivadas(m)
    nombres_u = [f'u{j + 1}' for j in range(m)]
    variables = ('t', *nombres_u, *alias.keys())

    evaluar = _crear_funcion_multi(texto, variables, 'f')

    def f_derivada_mayor(t, w):
        valores = {'t': t}
        for j, nombre in enumerate(nombres_u):
            valores[nombre] = w[j]
        for nombre, indice in alias.items():
            valores[nombre] = w[indice]
        return evaluar(**valores)

    def f_sistema(t, w):
        # Las primeras m-1 ecuaciones son el "corrimiento" uⱼ' = u_{j+1}.
        derivadas = [w[j + 1] for j in range(m - 1)]
        derivadas.append(f_derivada_mayor(t, w))
        return derivadas

    return f_sistema


def crear_solucion_exacta(texto):
    """y(t) exacta, opcional. Se aceptan t y x como nombre de la variable."""
    if not isinstance(texto, str) or not texto.strip():
        return None
    evaluar = _crear_funcion_multi(texto, ('t', 'x'), 'y')
    return lambda t: evaluar(t=t, x=t)


# ---------------------------------------------------------------------------
# Métodos de un paso, ya generalizados a vectores
# ---------------------------------------------------------------------------

def _escalar_por_h(vector, h):
    return [h * valor for valor in vector]


def _avanzar(w, k, factor=1.0):
    return [w[j] + factor * k[j] for j in range(len(w))]


def _paso_euler(f, t, w, h):
    k1 = _escalar_por_h(f(t, w), h)
    return _avanzar(w, k1), {'K1': k1}


def _paso_punto_medio(f, t, w, h):
    k1 = _escalar_por_h(f(t, w), h)
    k2 = _escalar_por_h(f(t + h / 2, _avanzar(w, k1, 0.5)), h)
    return _avanzar(w, k2), {'K1': k1, 'K2': k2}


def _paso_heun(f, t, w, h):
    k1 = _escalar_por_h(f(t, w), h)
    k2 = _escalar_por_h(f(t + h, _avanzar(w, k1)), h)
    nuevo = [w[j] + (k1[j] + k2[j]) / 2 for j in range(len(w))]
    return nuevo, {'K1': k1, 'K2': k2}


def _paso_rk4(f, t, w, h):
    k1 = _escalar_por_h(f(t, w), h)
    k2 = _escalar_por_h(f(t + h / 2, _avanzar(w, k1, 0.5)), h)
    k3 = _escalar_por_h(f(t + h / 2, _avanzar(w, k2, 0.5)), h)
    k4 = _escalar_por_h(f(t + h, _avanzar(w, k3)), h)
    nuevo = [w[j] + (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6 for j in range(len(w))]
    return nuevo, {'K1': k1, 'K2': k2, 'K3': k3, 'K4': k4}


METODOS = {
    'euler': {'nombre': 'Euler', 'orden': 1, 'etapas': 1, 'paso': _paso_euler},
    'punto_medio': {'nombre': 'Punto medio (RK-2)', 'orden': 2, 'etapas': 2, 'paso': _paso_punto_medio},
    'heun': {'nombre': 'Heun (RK-2)', 'orden': 2, 'etapas': 2, 'paso': _paso_heun},
    'rk4': {'nombre': 'Runge-Kutta 4', 'orden': 4, 'etapas': 4, 'paso': _paso_rk4},
}


# ---------------------------------------------------------------------------
# Integración del sistema
# ---------------------------------------------------------------------------

def resolver(f_sistema, a, b, n, iniciales, paso, guardar_k=True):
    """Devuelve (ts, ws, ks). ws[i] es el vector W_i completo."""
    h = (b - a) / n
    w = list(iniciales)
    ts = [a]
    ws = [list(w)]
    ks = [None]

    for i in range(n):
        t = a + i * h
        try:
            w, constantes = paso(f_sistema, t, w, h)
        except OverflowError:
            raise ErrorEdoOrdenN(
                f'Los valores se desbordaron en el paso {i + 1} (t ≈ {t:.6g}). '
                'La solución crece demasiado rápido: acorta el intervalo o usa más subintervalos.'
            )
        except ZeroDivisionError:
            raise ErrorEdoOrdenN(
                f'Hubo una división entre cero al evaluar f en el paso {i + 1} (t ≈ {t:.6g}).'
            )
        except ValueError as error:
            raise ErrorEdoOrdenN(
                f'No se pudo evaluar f en el paso {i + 1} (t ≈ {t:.6g}): {error}. '
                'Suele pasar con raíces o logaritmos de números negativos.'
            )

        if not all(math.isfinite(valor) for valor in w):
            raise ErrorEdoOrdenN(
                f'La solución se disparó a infinito en el paso {i + 1} (t ≈ {t + h:.6g}). '
                'Revisa la ecuación o usa más subintervalos.'
            )

        ts.append(a + (i + 1) * h)   # se recalcula desde a para no acumular error
        ws.append(list(w))
        ks.append(constantes if guardar_k else None)

    return ts, ws, ks


def _solucion_referencia(f_sistema, a, b, n, iniciales):
    """RK-4 con paso muy fino; sirve de 'exacta' cuando el usuario no la da.

    Se elige n_ref como un múltiplo de n (n·2^r) para que los nodos coincidan
    exactamente con los de la malla del usuario y la comparación sea directa.
    """
    factor = 1
    while n * factor < NODOS_REFERENCIA and n * factor * 2 <= NODOS_REFERENCIA_MAXIMOS:
        factor *= 2

    n_ref = n * factor
    ts, ws, _ = resolver(f_sistema, a, b, n_ref, iniciales, _paso_rk4, guardar_k=False)
    return [ws[i * factor][0] for i in range(n + 1)], n_ref


# ---------------------------------------------------------------------------
# Estudio de convergencia: cómo cae el error al partir h
# ---------------------------------------------------------------------------

def estudio_convergencia(f_sistema, a, b, n, iniciales, paso, exacta, valor_referencia):
    """Repite el cálculo con n, 2n, 4n, 8n y estima el orden experimental."""
    filas = []
    error_anterior = None

    for nivel in range(NIVELES_CONVERGENCIA):
        n_nivel = n * (2 ** nivel)
        if n_nivel > SUBINTERVALOS_MAXIMOS * 8:
            break

        try:
            _, ws, _ = resolver(f_sistema, a, b, n_nivel, iniciales, paso, guardar_k=False)
        except ErrorEdoOrdenN:
            break

        aproximado = ws[-1][0]
        if not math.isfinite(aproximado):
            break

        error = abs(valor_referencia - aproximado)
        razon = (error_anterior / error) if (error_anterior and error > 0) else None
        orden = math.log2(razon) if razon and razon > 0 else None

        filas.append({
            'n': n_nivel,
            'h': (b - a) / n_nivel,
            'aproximacion': aproximado,
            'error': error,
            'razon': razon,
            'orden': orden,
        })
        error_anterior = error

    return {
        'filas': filas,
        'referencia': 'exacta' if exacta else 'rk4-fino',
        'valorReferencia': valor_referencia,
    }


# ---------------------------------------------------------------------------
# Armado de la respuesta
# ---------------------------------------------------------------------------

def _indices_muestreados(total, maximo):
    """Índices repartidos parejo, incluyendo siempre el primero y el último."""
    if total <= maximo:
        return list(range(total))
    salto = (total - 1) / (maximo - 1)
    indices = sorted({int(round(i * salto)) for i in range(maximo)})
    indices[-1] = total - 1
    return indices


def _armar_grafica(ts, ws, m, errores, exacta, a, b, convergencia, orden_teorico):
    indices = _indices_muestreados(len(ts), PUNTOS_MAXIMOS_GRAFICA)

    etiquetas = ['y(t)', "y'(t)", "y''(t)", "y'''(t)"]
    series = [{
        'clave': f'u{j + 1}',
        'nombre': etiquetas[j] if j < len(etiquetas) else f'y⁽{j}⁾(t)',
        'valores': [ws[i][j] for i in indices],
    } for j in range(m)]

    grafica = {
        't': [ts[i] for i in indices],
        'series': series,
        'exacta': None,
        'error': None,
        'convergencia': None,
        'fase': None,
    }

    # Curva suave de la solución exacta (no sólo en los nodos).
    if exacta is not None:
        paso_curva = (b - a) / PUNTOS_CURVA_EXACTA
        t_curva, y_curva = [], []
        for i in range(PUNTOS_CURVA_EXACTA + 1):
            t = a + i * paso_curva
            try:
                valor = exacta(t)
            except Exception:  # noqa: BLE001 - un hueco no debe tumbar la gráfica
                valor = None
            if valor is not None and math.isfinite(valor):
                t_curva.append(t)
                y_curva.append(valor)
            else:
                t_curva.append(t)
                y_curva.append(None)
        grafica['exacta'] = {'t': t_curva, 'y': y_curva}

    if errores is not None:
        grafica['error'] = {
            't': [ts[i] for i in indices],
            'valores': [errores[i] for i in indices],
        }

    if convergencia and convergencia['filas']:
        grafica['convergencia'] = {
            'h': [fila['h'] for fila in convergencia['filas']],
            'error': [fila['error'] for fila in convergencia['filas']],
            'n': [fila['n'] for fila in convergencia['filas']],
            'ordenTeorico': orden_teorico,
        }

    # Plano fase y vs y' (sólo tiene sentido de orden 2 en adelante).
    if m >= 2:
        grafica['fase'] = {
            'x': [ws[i][0] for i in indices],
            'y': [ws[i][1] for i in indices],
        }

    return grafica


def _leer_iniciales(datos, m):
    crudo = datos.get('iniciales')

    if isinstance(crudo, str):
        partes = [p for p in crudo.replace(';', ',').replace(' ', ',').split(',') if p != '']
    elif isinstance(crudo, (list, tuple)):
        partes = list(crudo)
    else:
        partes = []

    if len(partes) != m:
        raise ErrorEdoOrdenN(
            f'Para una ecuación de orden {m} se necesitan {m} condiciones iniciales '
            f'(y(a), y\'(a), ...). Se recibieron {len(partes)}.'
        )

    etiquetas = ['y(a)', "y'(a)", "y''(a)", "y'''(a)"]
    return [
        _leer_numero(parte, etiquetas[j] if j < len(etiquetas) else f'Condición {j + 1}', ErrorEdoOrdenN)
        for j, parte in enumerate(partes)
    ]


@blueprint.route('/calcular', methods=['POST'])
def calcular():
    try:
        datos = request.get_json(force=True, silent=True) or {}

        orden = _leer_entero_positivo(datos.get('orden'), 'Orden de la ecuación', ErrorEdoOrdenN)
        if orden > ORDEN_MAXIMO:
            raise ErrorEdoOrdenN(f'El orden no puede pasar de {ORDEN_MAXIMO}.')

        a = _leer_numero(datos.get('a'), 'Punto a', ErrorEdoOrdenN)
        b = _leer_numero(datos.get('b'), 'Punto b', ErrorEdoOrdenN)
        n = _leer_entero_positivo(datos.get('n'), 'Subintervalos', ErrorEdoOrdenN)

        if a >= b:
            raise ErrorEdoOrdenN('El punto a debe ser menor que el punto b.')
        if n > SUBINTERVALOS_MAXIMOS:
            raise ErrorEdoOrdenN(f'Los subintervalos no pueden pasar de {SUBINTERVALOS_MAXIMOS}.')

        clave_metodo = (datos.get('metodo') or 'rk4').strip()
        if clave_metodo not in METODOS:
            raise ErrorEdoOrdenN('Método no reconocido. Usa Euler, Punto medio, Heun o RK-4.')
        metodo = METODOS[clave_metodo]

        iniciales = _leer_iniciales(datos, orden)
        f_sistema = crear_f_sistema(datos.get('funcion'), orden)
        exacta = crear_solucion_exacta(datos.get('solucionExacta'))

        # --- Cálculo principal -------------------------------------------------
        ts, ws, ks = resolver(f_sistema, a, b, n, iniciales, metodo['paso'])
        h = (b - a) / n

        # --- Referencia para el error -----------------------------------------
        n_referencia = None
        if exacta is not None:
            try:
                valores_referencia = [exacta(t) for t in ts]
            except Exception as error:  # noqa: BLE001
                raise ErrorEdoOrdenN(f'No se pudo evaluar la solución exacta: {error}')
            tipo_referencia = 'exacta'
        else:
            valores_referencia, n_referencia = _solucion_referencia(f_sistema, a, b, n, iniciales)
            tipo_referencia = 'rk4-fino'

        errores = []
        errores_relativos = []
        for i in range(len(ts)):
            referencia = valores_referencia[i]
            if referencia is None or not math.isfinite(referencia):
                errores.append(None)
                errores_relativos.append(None)
                continue
            error = abs(referencia - ws[i][0])
            errores.append(error)
            errores_relativos.append(error / abs(referencia) if referencia != 0 else None)

        validos = [e for e in errores if e is not None]
        error_maximo = max(validos) if validos else None
        error_final = errores[-1]

        # --- Convergencia ------------------------------------------------------
        convergencia = None
        if valores_referencia[-1] is not None and math.isfinite(valores_referencia[-1]):
            convergencia = estudio_convergencia(
                f_sistema, a, b, n, iniciales, metodo['paso'], exacta, valores_referencia[-1]
            )

        # --- Tabla (muestreada si son muchísimos pasos) ------------------------
        indices_tabla = _indices_muestreados(len(ts), NODOS_MAXIMOS_TABLA)
        iteraciones = [{
            'i': i,
            't': ts[i],
            'w': ws[i],
            'referencia': valores_referencia[i],
            'error': errores[i],
            'errorRelativo': errores_relativos[i],
            'k': ks[i],
        } for i in indices_tabla]

        # --- Mensaje -----------------------------------------------------------
        aproximacion = ws[-1][0]
        texto_referencia = (
            'contra la solución exacta' if tipo_referencia == 'exacta'
            else f'contra RK-4 con {n_referencia} pasos'
        )
        mensaje = (
            f'y({b:g}) ≈ {aproximacion:.10f}   '
            f'({metodo["nombre"]}, orden {metodo["orden"]}, n = {n}, h = {h:.6g}, '
            f'error ≈ {error_final:.3e} {texto_referencia})'
            if error_final is not None else
            f'y({b:g}) ≈ {aproximacion:.10f}   ({metodo["nombre"]}, n = {n}, h = {h:.6g})'
        )

        respuesta = {
            'mensaje': mensaje,
            'orden': orden,
            'metodo': clave_metodo,
            'metodoNombre': metodo['nombre'],
            'ordenTeorico': metodo['orden'],
            'etapas': metodo['etapas'],
            'a': a, 'b': b, 'n': n, 'h': h,
            'aproximacion': aproximacion,
            'aproximacionFinal': ws[-1],
            'iteraciones': iteraciones,
            'muestreada': len(indices_tabla) < len(ts),
            'tipoReferencia': tipo_referencia,
            'nReferencia': n_referencia,
            'errorFinal': error_final,
            'errorMaximo': error_maximo,
            'convergencia': convergencia,
            'sistema': [f'u{j + 1}\' = u{j + 2}' for j in range(orden - 1)]
                       + [f'u{orden}\' = {datos.get("funcion", "").strip()}'],
        }

        try:
            respuesta['grafica'] = _armar_grafica(
                ts, ws, orden, errores, exacta, a, b, convergencia, metodo['orden']
            )
        except Exception:  # noqa: BLE001 - si falla la gráfica, el resultado sigue sirviendo
            respuesta['grafica'] = None

        return jsonify(respuesta)

    except (ErrorEdoOrdenN, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001 - aislar errores de este método
        return jsonify({'error': f'Error inesperado en EDO de orden n: {error}'}), 500