"""
Registro central de métodos numéricos.

Cada método vive en su propio archivo dentro de esta carpeta
(por ejemplo `biseccion.py`, `secante.py`, `punto_flotante.py`) y expone
un Blueprint de Flask llamado `blueprint`. `app.py` registra cada uno
de forma aislada: si un método tiene un error de importación o de
sintaxis, los demás métodos siguen funcionando con normalidad.

Cómo agregar un método nuevo en el futuro (por ejemplo Newton-Raphson):

1. Crea `metodos/newton_raphson.py`.
2. Dentro de ese archivo define un `Blueprint` de Flask llamado `blueprint`
   con su propio `url_prefix` (por ejemplo '/api/newton-raphson').
3. Si el método necesita evaluar f(x), reutiliza
   `metodos.comun.parser_funciones.crear_funcion`.
4. Agrega el nombre del archivo (sin ".py") a la lista MODULOS de abajo.
5. Crea su página en `frontend/` (HTML) y su script en `frontend/js/`.

No hace falta tocar nada más: `app.py` lo registrará automáticamente.
"""

MODULOS = [
    # Representación numérica
    'punto_flotante',
    # Raíces de ecuaciones
    'biseccion',
    'falsa_posicion',
    'secante',
    'newton_raphson',
    'punto_fijo',
    'steffensen',
    'muller',
    'deflacion',
    'comparativa_raices',
    'fractal_newton',
    # Interpolación y splines
    'lagrange',
    'hermite',
    'spline_cubico',
    'comparativa_interpolacion',
    # Extrapolación
    'richardson',
    # Integración numérica
    'trapecio_simpsons',
    'romberg',
    'cuadratura_adaptativa',
    'cuadratura_gaussiana',
    'integracion_multiple',
    'comparativa_integracion',
    # Derivación numérica
    'derivacion_numerica',
    # Ecuaciones diferenciales
    'euler',
    'taylor',
    'runge_kutta',
    'edo_orden_n',
    'comparativa_edo',
    # Aproximación de datos
    'regresion_lineal',
    'aproximacion_exponencial',
    # Herramientas comunes (no son métodos)
    'referencia_exacta',
    'mapa_proyecto',
]
