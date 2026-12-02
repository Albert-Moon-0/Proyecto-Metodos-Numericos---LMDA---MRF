"""
Comparativa de métodos para raíces de ecuaciones

Corre varios métodos sobre la MISMA función y los mide lado a lado, para
responder preguntas como: ¿cuál llega primero a la tolerancia?, ¿cuál cuesta
menos evaluaciones de f?, ¿cuál es realmente más rápido en tiempo?, ¿cuál se
degrada cuando la raíz es múltiple?

IMPORTANTE: este archivo NO reimplementa ningún método. Importa y llama las
funciones que ya existen (`calcular_biseccion`, `calcular_punto_fijo`, ...), de
modo que la comparativa nunca puede contradecir a las páginas individuales.
Si un módulo no está o su función se llama distinto, ese método aparece como
"no disponible" con el motivo, y los demás se comparan igual.

Qué se mide y por qué
---------------------
  iteraciones        Pasos hasta la tolerancia. Es lo que se compara en clase,
                     pero NO es el costo real: una iteración de Müller evalúa f
                     tres veces y una de Bisección sólo una.

  evaluaciones de f  El costo honesto. Se cuenta envolviendo f en un contador,
                     así funciona sin tocar el código de cada método.

  tiempo             Se corre cada método varias veces y se toma la MEDIANA
                     (una sola corrida es puro ruido). Ojo: en Python el tiempo
                     lo domina el parser al evaluar f, así que el tiempo sigue
                     de cerca a las evaluaciones; se reporta igual porque es lo
                     que el usuario pidió, pero el dato que de verdad compara
                     algoritmos es "evaluaciones".

  residuo |f(x)|     Qué tan cerca de cero quedó. Es la medida más honesta de
                     calidad: un método puede "converger" según su criterio de
                     paro y aun así estar lejos de la raíz.

  error vs raíz      |x_n − raíz de referencia|. La referencia se obtiene
                     refinando con bisección el mejor resultado disponible,
                     así el error no se mide contra el propio método (que
                     siempre se vería perfecto al final).

  orden experimental p ≈ ln(e_{n+1}/e_n) / ln(e_n/e_{n-1})
                     Sale ≈1 en Bisección, ≈1.618 en Secante y ≈2 en Newton.
                     Con raíz múltiple Newton se cae a ≈1: ése es el caso más
                     didáctico de toda la página.

Este archivo es independiente del resto: si algo falla aquí, no afecta a
ningún método.
"""

import importlib
import inspect
import math
import statistics
import time

from flask import Blueprint, jsonify, request

from metodos.comun.parser_funciones import ErrorFuncion, crear_funcion
from metodos.comun.validacion import leer_numero, leer_entero_positivo

# Newton-Raphson recibe la derivada como argumento, así que la comparativa tiene
# que construirla. Se usa el derivador simbólico del proyecto (el mismo que usan
# las páginas de Newton y Punto fijo); si no se puede importar, hay un plan B
# numérico para que la comparativa siga sirviendo.
try:
    from metodos.comun.derivador import crear_funcion_y_derivada
except Exception:  # noqa: BLE001
    crear_funcion_y_derivada = None

blueprint = Blueprint('comparativa_raices', __name__, url_prefix='/api/comparativa-raices')

REPETICIONES_TIEMPO = 7        # corridas por método para sacar la mediana
LIMITE_ITERACIONES = 200
LIMITE_EVALUACIONES = 200000   # cinturón de seguridad contra un método que no para
PASOS_REFINAR_REFERENCIA = 80  # bisecciones extra para la raíz de referencia
PRESUPUESTO_TIEMPO = 0.05      # segundos de reloj por método al cronometrar
CORRIDAS_MAXIMAS = 500         # tope de corridas de cronometraje


class ErrorComparativa(Exception):
    """Se lanza cuando la entrada del usuario no es válida."""


def construir_derivada(texto):
    """Devuelve (derivada, tipo). tipo: 'simbolica', 'numerica' o None.

    Primero se intenta la derivada simbólica del proyecto, que es la misma que
    usa la página de Newton-Raphson: así la comparativa reproduce exactamente
    lo que hace esa página. Si el derivador no está disponible o no puede con
    la expresión, se cae a una diferencia centrada para no dejar fuera a los
    métodos que necesitan f'(x).
    """
    if not texto or not str(texto).strip():
        return None, None

    if crear_funcion_y_derivada is not None:
        try:
            _, derivada = crear_funcion_y_derivada(texto)
            if callable(derivada):
                return derivada, 'simbolica'
        except Exception:  # noqa: BLE001 - se intenta el plan B
            pass

    try:
        f = crear_funcion(texto)
    except Exception:  # noqa: BLE001
        return None, None

    def derivada_numerica(x):
        # Paso proporcional a |x|: con h fijo se pierde precisión lejos del cero.
        h = 1e-7 * max(abs(x), 1.0)
        return (f(x + h) - f(x - h)) / (2 * h)

    return derivada_numerica, 'numerica'


def describir_error(error):
    """Mensaje legible para la tabla; algunas excepciones traen texto inútil."""
    if isinstance(error, OverflowError):
        return 'Los valores se desbordaron: el método diverge con estos datos.'
    if isinstance(error, ZeroDivisionError):
        return 'División entre cero durante la iteración.'
    if isinstance(error, (RecursionError, MemoryError)):
        return 'El método no terminó: se agotaron los recursos.'

    texto = str(error).strip()
    if not texto or texto.startswith('('):
        return f'{type(error).__name__} durante la iteración.'
    return texto


# ---------------------------------------------------------------------------
# Registro de métodos
# ---------------------------------------------------------------------------
#
# Una entrada por método. Si en tu repo alguna función se llama distinto,
# cambia SOLO el campo 'funcion' de esa línea: el endpoint /metodos te dice
# exactamente cuál no se pudo cargar y por qué.
#
#   entradas  -> qué datos de arranque necesita (para avisar si faltan)
#   usa       -> 'f' si trabaja sobre f(x)=0, 'g' si trabaja sobre x=g(x)
#   claves    -> nombres posibles de la aproximación dentro de cada iteración
#                (bisección la llama 'c', punto fijo la llama 'p1', etc.)

METODOS = (
    {
        'clave': 'biseccion', 'nombre': 'Bisección',
        'modulo': 'metodos.biseccion', 'funcion': 'calcular_biseccion',
        'entradas': ('a', 'b'), 'usa': 'f', 'ordenTeorico': 1.0,
        'claves': ('c', 'p1', 'x', 'raiz'),
        'nota': 'Lenta pero segura: si hay cambio de signo, siempre converge.',
    },
    {
        'clave': 'falsa_posicion', 'nombre': 'Falsa posición',
        'modulo': 'metodos.falsa_posicion', 'funcion': 'calcular_falsa_posicion',
        'entradas': ('a', 'b'), 'usa': 'f', 'ordenTeorico': 1.0,
        'claves': ('c', 'x', 'p1', 'raiz'),
        'nota': 'Como bisección pero usando la secante; puede estancarse por un extremo.',
    },
    {
        'clave': 'secante', 'nombre': 'Secante',
        'modulo': 'metodos.secante', 'funcion': 'calcular_secante',
        'entradas': ('p0', 'p1'), 'usa': 'f', 'ordenTeorico': 1.618,
        'claves': ('p2', 'x', 'p1', 'raiz'),
        'nota': 'Casi tan rápida como Newton y no necesita la derivada.',
    },
    {
        'clave': 'newton_raphson', 'nombre': 'Newton-Raphson',
        'modulo': 'metodos.newton_raphson', 'funcion': 'calcular_newton_raphson',
        'entradas': ('p0', 'f_prima'), 'usa': 'f', 'ordenTeorico': 2.0,
        'claves': ('p1', 'x', 'raiz', 'p'),
        'nota': 'Orden 2 con raíz simple; cae a orden 1 si la raíz es múltiple.',
    },
    {
        'clave': 'punto_fijo', 'nombre': 'Punto fijo',
        'modulo': 'metodos.punto_fijo', 'funcion': 'calcular_punto_fijo',
        'entradas': ('p0', 'g'), 'usa': 'g', 'ordenTeorico': 1.0,
        'claves': ('p1', 'gp0', 'x', 'raiz'),
        'nota': 'Converge sólo si |g\'(x)| < 1; su velocidad depende de esa k.',
    },
    {
        'clave': 'steffensen', 'nombre': 'Steffensen',
        'modulo': 'metodos.steffensen', 'funcion': 'calcular_steffensen',
        'entradas': ('p0', 'g'), 'usa': 'g', 'ordenTeorico': 2.0,
        'claves': ('p1', 'p', 'x', 'raiz'),
        'nota': 'Punto fijo acelerado con Aitken: orden 2 sin derivadas.',
    },
    {
        'clave': 'muller', 'nombre': 'Müller',
        'modulo': 'metodos.muller', 'funcion': 'calcular_muller',
        'entradas': ('p0', 'p1', 'p2'), 'usa': 'f', 'ordenTeorico': 1.84,
        'claves': ('p3', 'x', 'raiz', 'p2'),
        'nota': 'Parábola por tres puntos; puede alcanzar raíces complejas.',
    },
)

# Deflación no entra en la comparativa: no itera hacia UNA raíz desde un punto
# inicial, sino que extrae todas las raíces de un polinomio dividiendo. No hay
# "error por iteración" que comparar contra los demás, así que compararla aquí
# sería inventar un número.
METODOS_EXCLUIDOS = (
    {
        'clave': 'deflacion', 'nombre': 'Deflación',
        'motivo': 'Busca todas las raíces de un polinomio dividiendo, no itera '
                  'hacia una sola raíz desde un punto inicial, así que no tiene '
                  'una curva de error comparable con los demás.',
    },
)

POR_CLAVE = {metodo['clave']: metodo for metodo in METODOS}


# ---------------------------------------------------------------------------
# Carga de las funciones reales de cada método
# ---------------------------------------------------------------------------

def cargar_funcion(metodo):
    """Importa la función de cálculo del método. Devuelve (funcion, motivo_de_fallo)."""
    try:
        modulo = importlib.import_module(metodo['modulo'])
    except Exception as error:  # noqa: BLE001
        return None, f'No se pudo importar {metodo["modulo"]}: {error}'

    funcion = getattr(modulo, metodo['funcion'], None)
    if callable(funcion):
        return funcion, None

    # Plan B: buscar una sola función calcular_* en el módulo (por si cambió el nombre).
    candidatas = [
        nombre for nombre in dir(modulo)
        if nombre.startswith('calcular_') and callable(getattr(modulo, nombre))
    ]
    if len(candidatas) == 1:
        return getattr(modulo, candidatas[0]), None

    return None, (
        f'{metodo["modulo"]} no tiene {metodo["funcion"]}(). '
        + (f'Encontradas: {", ".join(candidatas)}.' if candidatas else 'No hay ninguna calcular_*().')
    )


# Nombres alternativos que puede usar cada parámetro, para no depender de cómo
# se llamó exactamente en cada archivo.
ALIAS = {
    'f': ('f', 'funcion', 'fx', 'func'),
    'g': ('g', 'gx', 'funcion', 'f'),
    'a': ('a', 'x0', 'punto_a', 'izquierda'),
    'b': ('b', 'x1', 'punto_b', 'derecha'),
    'p0': ('p0', 'x0', 'inicial', 'aproximacion_inicial'),
    'p1': ('p1', 'x1', 'segundo'),
    'p2': ('p2', 'x2', 'tercero'),
    'f_prima': ('f_prima', 'fprima', 'derivada', 'df', 'dfx', 'f_derivada'),
    'g_prima': ('g_prima', 'gprima', 'derivada_g', 'dg'),
    'tolerancia': ('tolerancia', 'tol', 'error_maximo', 'epsilon'),
    'max_iteraciones': ('max_iteraciones', 'maxIteraciones', 'iteraciones_maximas',
                        'max_iter', 'n_max', 'maximo_iteraciones'),
}


def _tabla_de_valores(contexto):
    """Expande el contexto a todos los alias, para poder atar por nombre."""
    tabla = {}
    for canonico, nombres in ALIAS.items():
        if canonico in contexto and contexto[canonico] is not None:
            for nombre in nombres:
                tabla.setdefault(nombre, contexto[canonico])
    return tabla


def invocar(funcion, contexto):
    """Llama la función del método atando sus parámetros por NOMBRE.

    Así no importa el orden en que cada archivo declaró sus argumentos.
    """
    tabla = _tabla_de_valores(contexto)
    argumentos = []

    for nombre, parametro in inspect.signature(funcion).parameters.items():
        if nombre in tabla:
            argumentos.append(tabla[nombre])
        elif parametro.default is not inspect.Parameter.empty:
            argumentos.append(parametro.default)
        else:
            raise ErrorComparativa(
                f'No sé qué pasarle al parámetro "{nombre}" de {funcion.__name__}(). '
                'Agrega ese nombre a la tabla ALIAS de comparativa_raices.py.'
            )

    return funcion(*argumentos)


def normalizar_salida(salida):
    """Todos los métodos del proyecto regresan (raiz, iteraciones, convergio)."""
    if isinstance(salida, tuple) and len(salida) == 3:
        return salida
    if isinstance(salida, dict):
        return salida.get('raiz'), salida.get('iteraciones', []), bool(salida.get('convergio'))
    raise ErrorComparativa(
        'La función del método no regresó (raiz, iteraciones, convergio) ni un diccionario.'
    )


# ---------------------------------------------------------------------------
# Instrumentación: contar evaluaciones y cronometrar
# ---------------------------------------------------------------------------

class FuncionContada:
    """Envuelve f(x) para contar cuántas veces la llamó el método.

    Es la forma de medir el costo real sin tocar el código de cada método.
    """

    def __init__(self, f, limite=LIMITE_EVALUACIONES):
        self._f = f
        self._limite = limite
        self.evaluaciones = 0

    def __call__(self, x):
        self.evaluaciones += 1
        if self.evaluaciones > self._limite:
            raise ErrorComparativa('El método hizo demasiadas evaluaciones y se detuvo.')
        return self._f(x)


def _mediana_ms(tiempos):
    return statistics.median(tiempos) * 1000 if tiempos else None


# Todo lo que sea una función del usuario se cuenta: f, g y sus derivadas.
# Newton evalúa f y f' en cada paso, y las dos cuestan lo mismo, así que
# ignorar la derivada haría ver a Newton más barato de lo que es.
FUNCIONES_CONTABLES = ('f', 'g', 'f_prima', 'g_prima')


def _contexto_contado(contexto_base):
    """Copia el contexto envolviendo cada función del usuario en un contador."""
    contexto = dict(contexto_base)
    contadores = []
    for clave in FUNCIONES_CONTABLES:
        original = contexto_base.get(clave)
        if callable(original):
            contada = FuncionContada(original)
            contexto[clave] = contada
            contadores.append(contada)
    return contexto, contadores


def ejecutar_metodo(metodo, funcion_calculo, contexto_base, repeticiones):
    """Corre el método una vez para los datos y varias más sólo para el tiempo."""
    # --- corrida "buena": de aquí salen las iteraciones y las evaluaciones ---
    contexto, contadores = _contexto_contado(contexto_base)

    inicio = time.perf_counter()
    salida = invocar(funcion_calculo, contexto)
    primer_tiempo = time.perf_counter() - inicio

    raiz, iteraciones, convergio = normalizar_salida(salida)
    evaluaciones = sum(contador.evaluaciones for contador in contadores)

    # --- corridas extra: sólo para cronometrar ---
    #
    # Estos métodos tardan centésimas de milisegundo, así que 7 corridas miden
    # más el ruido del sistema que el algoritmo. Se sigue corriendo hasta juntar
    # PRESUPUESTO_TIEMPO de reloj o CORRIDAS_MAXIMAS, y se reporta la mediana.
    tiempos = [primer_tiempo]
    acumulado = primer_tiempo
    while len(tiempos) < CORRIDAS_MAXIMAS and (
        len(tiempos) < repeticiones or acumulado < PRESUPUESTO_TIEMPO
    ):
        contexto_tiempo, _ = _contexto_contado(contexto_base)
        inicio = time.perf_counter()
        try:
            invocar(funcion_calculo, contexto_tiempo)
        except Exception:  # noqa: BLE001 - la corrida buena ya se guardó
            break
        transcurrido = time.perf_counter() - inicio
        tiempos.append(transcurrido)
        acumulado += transcurrido

    return {
        'raiz': raiz,
        'iteraciones': iteraciones,
        'convergio': convergio,
        'evaluaciones': evaluaciones,
        'tiempoMs': _mediana_ms(tiempos),
        'corridasCronometradas': len(tiempos),
    }


# ---------------------------------------------------------------------------
# Métricas de convergencia
# ---------------------------------------------------------------------------

def aproximacion_de(fila, claves):
    """Saca de una fila de iteraciones el valor que el método está aproximando."""
    for clave in claves:
        valor = fila.get(clave)
        if isinstance(valor, (int, float)) and math.isfinite(valor):
            return float(valor)
    return None


def refinar_referencia(f, candidata, a, b):
    """Raíz de referencia lo más exacta posible, para medir el error de todos.

    Si hay un intervalo con cambio de signo, se bisecta hasta el límite de la
    precisión de la máquina: eso da una referencia independiente de cualquiera
    de los métodos comparados. Si no, se usa la mejor candidata tal cual.
    """
    if a is None or b is None:
        return candidata

    try:
        fa, fb = f(a), f(b)
    except Exception:  # noqa: BLE001
        return candidata

    if not (math.isfinite(fa) and math.isfinite(fb)) or fa * fb >= 0:
        return candidata

    izquierda, derecha = a, b
    for _ in range(PASOS_REFINAR_REFERENCIA):
        medio = (izquierda + derecha) / 2
        if medio == izquierda or medio == derecha:
            break
        try:
            fm = f(medio)
        except Exception:  # noqa: BLE001
            break
        if fa * fm < 0:
            derecha = medio
        else:
            izquierda, fa = medio, fm

    return (izquierda + derecha) / 2


def orden_experimental(errores, referencia):
    """p ≈ ln(e_{n+1}/e_n) / ln(e_n/e_{n-1}) en la cola útil.

    Clave: hay que TIRAR los errores que ya tocaron el piso de la precisión de
    máquina (≈1e-16 relativo). Si no, el último cociente se calcula con puro
    ruido de redondeo y Newton aparece con p ≈ 1 en vez de 2, que es justo el
    número que el alumno viene a ver.
    """
    piso = 1e-13 * max(abs(referencia), 1.0)
    utiles = [e for e in errores
              if e is not None and math.isfinite(e) and e > piso]
    if len(utiles) < 3:
        return None, 0

    estimaciones = []
    for i in range(1, len(utiles) - 1):
        anterior, actual, siguiente = utiles[i - 1], utiles[i], utiles[i + 1]
        if actual >= anterior or siguiente >= actual:
            continue   # sólo tramos donde el error de verdad está bajando
        try:
            p = math.log(siguiente / actual) / math.log(actual / anterior)
        except (ValueError, ZeroDivisionError):
            continue
        if math.isfinite(p) and 0 < p < 6:
            estimaciones.append(p)

    if not estimaciones:
        return None, 0
    # Las últimas estimaciones son las que valen: ahí ya está en régimen asintótico.
    # Se devuelve también cuántas hubo: con una sola el número es poco confiable
    # (pasa con los métodos que convergen en 3 pasos) y la página lo marca.
    return statistics.median(estimaciones[-5:]), len(estimaciones)


def digitos_correctos(error, raiz):
    if error is None or error <= 0 or raiz is None:
        return None
    escala = max(abs(raiz), 1.0)
    try:
        return max(0.0, -math.log10(error / escala))
    except ValueError:
        return None


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@blueprint.route('/metodos', methods=['GET'])
def listar_metodos():
    """Qué métodos se pudieron cargar. La página lo usa para avisar cuál falta."""
    salida = []
    for metodo in METODOS:
        funcion, motivo = cargar_funcion(metodo)
        salida.append({
            'clave': metodo['clave'],
            'nombre': metodo['nombre'],
            'entradas': list(metodo['entradas']),
            'usa': metodo['usa'],
            'ordenTeorico': metodo['ordenTeorico'],
            'nota': metodo['nota'],
            'disponible': funcion is not None,
            'motivo': motivo,
            'firma': f'{metodo["funcion"]}{inspect.signature(funcion)}' if funcion else None,
        })
    return jsonify({'metodos': salida, 'excluidos': list(METODOS_EXCLUIDOS)})


@blueprint.route('/comparar', methods=['POST'])
def comparar():
    try:
        datos = request.get_json(force=True, silent=True) or {}

        tolerancia = leer_numero(datos.get('tolerancia'), 'Error máximo', ErrorComparativa)
        max_iteraciones = leer_entero_positivo(
            datos.get('maxIteraciones'), 'Iteraciones máximas', ErrorComparativa
        )
        if tolerancia <= 0:
            raise ErrorComparativa('El error máximo debe ser mayor que cero.')
        if max_iteraciones > LIMITE_ITERACIONES:
            raise ErrorComparativa(f'Las iteraciones máximas no pueden pasar de {LIMITE_ITERACIONES}.')

        seleccionados = datos.get('metodos') or [m['clave'] for m in METODOS]
        desconocidos = [c for c in seleccionados if c not in POR_CLAVE]
        if desconocidos:
            raise ErrorComparativa(f'Método desconocido: {", ".join(desconocidos)}.')
        if not seleccionados:
            raise ErrorComparativa('Selecciona al menos un método para comparar.')

        f = crear_funcion(datos.get('funcion'))
        f_prima, tipo_derivada = construir_derivada(datos.get('funcion'))

        texto_g = (datos.get('funcionG') or '').strip()
        g = crear_funcion(texto_g) if texto_g else None
        g_prima, _ = construir_derivada(texto_g)

        def opcional(clave, etiqueta):
            crudo = datos.get(clave)
            if crudo is None or str(crudo).strip() == '':
                return None
            return leer_numero(crudo, etiqueta, ErrorComparativa)

        contexto_base = {
            'f': f, 'g': g,
            'f_prima': f_prima, 'g_prima': g_prima,
            'a': opcional('a', 'Punto a'),
            'b': opcional('b', 'Punto b'),
            'p0': opcional('p0', 'p0'),
            'p1': opcional('p1', 'p1'),
            'p2': opcional('p2', 'p2'),
            'tolerancia': tolerancia,
            'max_iteraciones': max_iteraciones,
        }

        repeticiones = max(1, min(25, int(datos.get('repeticiones') or REPETICIONES_TIEMPO)))

        # --- correr cada método, aislando fallos ---
        crudos = []
        for clave in seleccionados:
            metodo = POR_CLAVE[clave]
            base = {
                'clave': clave, 'nombre': metodo['nombre'],
                'ordenTeorico': metodo['ordenTeorico'], 'nota': metodo['nota'],
                'entradas': list(metodo['entradas']), 'usa': metodo['usa'],
            }

            faltantes = [e for e in metodo['entradas'] if contexto_base.get(e) is None]
            if faltantes:
                if 'f_prima' in faltantes:
                    razon = 'No se pudo obtener la derivada f\'(x) para esta función.'
                else:
                    razon = 'Faltan datos de arranque: ' + ', '.join(faltantes) + '.'
                crudos.append({**base, 'ok': False, 'error': razon})
                continue

            funcion_calculo, motivo = cargar_funcion(metodo)
            if funcion_calculo is None:
                crudos.append({**base, 'ok': False, 'error': motivo})
                continue

            try:
                corrida = ejecutar_metodo(metodo, funcion_calculo, contexto_base, repeticiones)
            except Exception as error:  # noqa: BLE001 - un método que truena no tumba la comparativa
                crudos.append({**base, 'ok': False, 'error': describir_error(error)})
                continue

            crudos.append({**base, 'ok': True, 'claves': metodo['claves'], **corrida})

        exitosos = [r for r in crudos if r['ok'] and r['raiz'] is not None
                    and isinstance(r['raiz'], (int, float)) and math.isfinite(r['raiz'])]
        if not exitosos:
            raise ErrorComparativa(
                'Ningún método pudo correr con esos datos. Revisa f(x) y los puntos de arranque.'
            )

        # --- raíz de referencia: la mejor candidata, refinada por bisección ---
        def residuo(x):
            try:
                valor = abs(f(x))
                return valor if math.isfinite(valor) else math.inf
            except Exception:  # noqa: BLE001
                return math.inf

        candidata = min(exitosos, key=lambda r: residuo(r['raiz']))['raiz']
        referencia = refinar_referencia(f, candidata, contexto_base['a'], contexto_base['b'])

        # --- métricas por método ---
        resultados = []
        for crudo in crudos:
            if not crudo['ok']:
                resultados.append({k: v for k, v in crudo.items() if k != 'claves'})
                continue

            filas = crudo['iteraciones'] or []
            aproximaciones, errores, residuos, numeros = [], [], [], []

            # Los métodos que arrancan de un punto (Newton, Secante, Punto fijo,
            # Steffensen, Müller) guardan p0 en su primera fila. Se agrega como
            # iteración 0: así la curva arranca en la aproximación inicial y
            # queda un punto más para estimar el orden, que en métodos muy
            # rápidos marca la diferencia entre poder estimarlo o no.
            if filas and isinstance(filas[0].get('p0'), (int, float)):
                partida = float(filas[0]['p0'])
                if math.isfinite(partida):
                    numeros.append(0)
                    aproximaciones.append(partida)
                    errores.append(abs(partida - referencia))
                    residuos.append(residuo(partida))

            for indice, fila in enumerate(filas, start=1):
                x = aproximacion_de(fila, crudo['claves'])
                if x is None:
                    continue
                numeros.append(fila.get('iteracion', indice))
                aproximaciones.append(x)
                errores.append(abs(x - referencia))
                residuos.append(residuo(x))

            error_final = errores[-1] if errores else None
            raiz = crudo['raiz']
            orden = orden_experimental(errores, referencia)

            resultados.append({
                'clave': crudo['clave'], 'nombre': crudo['nombre'], 'ok': True,
                'nota': crudo['nota'], 'usa': crudo['usa'],
                'raiz': raiz,
                'convergio': crudo['convergio'],
                'numIteraciones': len(filas),
                'evaluaciones': crudo['evaluaciones'],
                'tiempoMs': crudo['tiempoMs'],
                'tiempoPorIteracionMs': (crudo['tiempoMs'] / len(filas)) if (crudo['tiempoMs'] and filas) else None,
                'corridasCronometradas': crudo['corridasCronometradas'],
                'errorFinal': error_final,
                'residuoFinal': residuo(raiz) if raiz is not None else None,
                'digitosCorrectos': digitos_correctos(error_final, referencia),
                'ordenTeorico': crudo['ordenTeorico'],
                'ordenExperimental': orden[0],
                'muestrasOrden': orden[1],
                'curva': {
                    'iteracion': numeros,
                    'error': [e if e > 0 else None for e in errores],
                    'residuo': [r if math.isfinite(r) and r > 0 else None for r in residuos],
                    'aproximacion': aproximaciones,
                },
            })

        # --- ganadores ---
        comparables = [r for r in resultados if r.get('ok') and r.get('convergio')]
        if not comparables:
            comparables = [r for r in resultados if r.get('ok')]

        def mejor(clave, invertir=False, filtro=None):
            validos = [r for r in comparables
                       if r.get(clave) is not None and math.isfinite(r[clave])
                       and (filtro is None or filtro(r))]
            if not validos:
                return None
            elegido = max(validos, key=lambda r: r[clave]) if invertir else min(validos, key=lambda r: r[clave])
            return elegido['clave']

        ganadores = {
            'iteraciones': mejor('numIteraciones'),
            'evaluaciones': mejor('evaluaciones'),
            'tiempo': mejor('tiempoMs'),
            'precision': mejor('residuoFinal'),
            'orden': mejor('ordenExperimental', invertir=True,
                           filtro=lambda r: r.get('muestrasOrden', 0) >= 2),
        }

        convergieron = [r for r in resultados if r.get('ok') and r.get('convergio')]
        nombre_de = {r['clave']: r['nombre'] for r in resultados if r.get('ok')}

        if ganadores['iteraciones']:
            mensaje = (
                f'Raíz de referencia: x ≈ {referencia:.12g}. '
                f'{len(convergieron)} de {len(seleccionados)} métodos alcanzaron la tolerancia. '
                f'Menos iteraciones: {nombre_de.get(ganadores["iteraciones"], "—")}; '
                f'menos evaluaciones de f: {nombre_de.get(ganadores["evaluaciones"], "—")}; '
                f'mejor residuo |f(x)|: {nombre_de.get(ganadores["precision"], "—")}.'
            )
        else:
            mensaje = f'Raíz de referencia: x ≈ {referencia:.12g}. Ningún método alcanzó la tolerancia.'

        return jsonify({
            'mensaje': mensaje,
            'referencia': referencia,
            'tolerancia': tolerancia,
            'maxIteraciones': max_iteraciones,
            'repeticiones': repeticiones,
            'tipoDerivada': tipo_derivada,
            'resultados': resultados,
            'ganadores': ganadores,
            'excluidos': list(METODOS_EXCLUIDOS),
        })

    except (ErrorComparativa, ErrorFuncion) as error:
        return jsonify({'error': str(error)}), 400
    except Exception as error:  # noqa: BLE001 - aislar errores de este método
        return jsonify({'error': f'Error inesperado en la comparativa: {error}'}), 500