"""
Utilidades de medición para las páginas comparativas.

Las comparativas (integración, EDO, interpolación) corren métodos que YA
existen y los miden igual:

- `FuncionContada`: envuelve f para contar cuántas veces la evalúa un método.
  Es el costo honesto: una iteración de un método puede evaluar f una vez o
  seis, y el número de iteraciones no lo refleja.
- `mediana_ms`: tiempo de ejecución como mediana de varias corridas (una sola
  corrida es puro ruido).
- `pendiente_loglog`: pendiente de log(error) contra log(costo). Es el orden
  de convergencia medido: si el error baja como h², al duplicar n el error se
  divide entre 4 y la pendiente contra n es −2.
"""

import math
import statistics
import time

PISO_REDONDEO = 1e-13   # por debajo de esto el error es redondeo, no del método


class FuncionContada:
    """f que cuenta sus evaluaciones (sirve para f(x) y para f(t, y))."""

    def __init__(self, f):
        self.f = f
        self.evaluaciones = 0

    def __call__(self, *argumentos):
        self.evaluaciones += 1
        return self.f(*argumentos)


def mediana_ms(funcion, repeticiones=5, presupuesto_s=0.4):
    """Mediana del tiempo de `funcion()` en milisegundos (corta antes si es lenta)."""
    tiempos = []
    inicio = time.perf_counter()
    for _ in range(repeticiones):
        t = time.perf_counter()
        funcion()
        tiempos.append((time.perf_counter() - t) * 1000)
        if time.perf_counter() - inicio > presupuesto_s:
            break
    return statistics.median(tiempos)


def pendiente_loglog(xs, ys):
    """Pendiente por mínimos cuadrados de log10(y) contra log10(x).

    Se descartan los errores que ya llegaron al redondeo de la máquina: ahí la
    curva se aplana y ya no mide el orden del método.
    """
    pares = [(math.log10(x), math.log10(y)) for x, y in zip(xs, ys)
             if x and x > 0 and y is not None and y > PISO_REDONDEO]
    if len(pares) < 2:
        return None
    mx = sum(p[0] for p in pares) / len(pares)
    my = sum(p[1] for p in pares) / len(pares)
    denominador = sum((p[0] - mx) ** 2 for p in pares)
    if denominador == 0:
        return None
    return sum((p[0] - mx) * (p[1] - my) for p in pares) / denominador


def digitos_correctos(error, exacto):
    if error == 0:
        return 16
    magnitud = abs(exacto)
    if magnitud == 0:
        return None
    return max(0, min(16, math.floor(-math.log10(2 * error / magnitud))))
