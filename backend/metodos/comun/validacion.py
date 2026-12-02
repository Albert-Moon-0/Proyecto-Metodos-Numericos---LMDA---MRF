"""
Lectura y validación de los datos numéricos que llegan del frontend.

Todos los métodos reciben sus parámetros como JSON (a veces texto, a veces
número) y necesitan las mismas comprobaciones: que el campo no esté vacío,
que sea un número finito y, a veces, que sea un entero positivo. Antes cada
método tenía su propia copia de estas funciones; ahora viven aquí.

Cada función recibe la clase de error del método que la llama (`Error`), así
el método sigue respondiendo con su propio tipo de error y su mensaje:

    from metodos.comun.validacion import leer_numero, leer_max_iteraciones

    a = leer_numero(datos.get('a'), 'Punto a', ErrorBiseccion)
    n = leer_max_iteraciones(datos.get('maxIteraciones'), ErrorBiseccion)
"""

import math

MAX_ITERACIONES = 1000


def leer_numero(valor, nombre_campo, Error):
    """Convierte `valor` en un float finito o lanza `Error` con un mensaje claro.

    Acepta coma decimal ("1,5"), como se escribe normalmente en español.
    """
    if valor is None or isinstance(valor, bool) or str(valor).strip() == '':
        raise Error(f'El campo "{nombre_campo}" debe ser un número válido.')
    try:
        numero = float(str(valor).strip().replace(',', '.'))
    except (TypeError, ValueError):
        raise Error(f'El campo "{nombre_campo}" debe ser un número válido.') from None

    if not math.isfinite(numero):
        raise Error(f'El campo "{nombre_campo}" debe ser un número finito.')

    return numero


def leer_entero_positivo(valor, nombre_campo, Error):
    """Como `leer_numero`, pero exige un entero mayor que cero (acepta "5" y "5.0")."""
    numero = leer_numero(valor, nombre_campo, Error)
    if not numero.is_integer() or numero <= 0:
        raise Error(f'El campo "{nombre_campo}" debe ser un entero positivo.')
    return int(numero)


def leer_max_iteraciones(valor, Error, nombre_campo='Iteraciones máximas'):
    """Lee el número máximo de iteraciones y lo limita a MAX_ITERACIONES.

    Sin tope, una tolerancia inalcanzable con millones de iteraciones deja
    al servidor calculando y armando una respuesta de cientos de MB.
    """
    numero = leer_entero_positivo(valor, nombre_campo, Error)
    if numero > MAX_ITERACIONES:
        raise Error(f'El campo "{nombre_campo}" no puede pasar de {MAX_ITERACIONES}.')
    return numero
