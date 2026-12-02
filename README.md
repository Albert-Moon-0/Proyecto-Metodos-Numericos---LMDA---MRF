# Proyecto Métodos Numéricos — LMDA · MRF

Aplicación web para estudiar métodos numéricos paso a paso: cada método muestra
su tabla de iteraciones, las fórmulas aplicadas y una gráfica.

Backend en **Python (Flask)** + frontend en **HTML/CSS/JavaScript** sin frameworks.

## Cómo ejecutarlo

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Abre **http://localhost:5000** en el navegador. El propio backend sirve el
frontend, así que no necesitas nada más. (Probado con Python 3.14.)

## Pruebas automáticas

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

Las pruebas están en `backend/tests/` y llaman a la API igual que el frontend,
sin levantar el servidor. Cada método tiene al menos un caso con resultado
conocido (por ejemplo √2, ∫ sin x = 2, y' = y → e) y un caso de entrada
inválida que debe responder con error 400.

`test_estructura.py` revisa además que las piezas estén conectadas: que cada
archivo de `metodos/` esté en `MODULOS` y se registre sin errores, que la
comparativa pueda cargar todos sus métodos, y que cada enlace y script de las
páginas HTML apunte a un archivo que exista. Córrelas después de renombrar o
agregar un archivo.

## Métodos incluidos

| Módulo | Métodos | Página |
|---|---|---|
| Punto flotante | Conversión decimal ↔ binario IEEE 754 (16/32/64 bits) | `PuntoFlotante.html` |
| Raíces de ecuaciones | Bisección, Falsa Posición, Secante, Newton-Raphson, Punto Fijo, Steffensen, Müller, Deflación | `Biseccion.html`, `FalsaPosicion.html`, `Secante.html`, `NewtonRaphson.html`, `PuntoFijo.html`, `Steffensen.html`, `Muller.html`, `Deflacion.html` |
| | Comparativa de métodos de raíces (iteraciones, tiempo, orden experimental) | `ComparativaRaices.html` |
| Interpolación | Lagrange, Neville y diferencias divididas; Hermite; spline cúbico natural | `PolinomioLagrange.html`, `InterpolacionHermite.html`, `SplineCubico.html` |
| Extrapolación | Extrapolación de Richardson | `ExtrapolacionRichardson.html` |
| Integración | Trapecio y Simpson 1/3 y 3/8 (simples y compuestos), Romberg, cuadratura adaptativa, cuadratura de Gauss-Legendre, integral doble | `TrapecioYSimpsons.html`, `Romberg.html`, `CuadraturaAdaptable.html`, `CuadraturaGaussiana.html`, `IntegracionMultiple.html` |
| Derivación | Fórmulas de 2, 3 y 5 puntos (con tabla o con f(x)) | `DerivacionNumerica.html` |
| EDO | Euler, Taylor de orden p, Runge-Kutta (órdenes 2 a 6) y Runge-Kutta-Fehlberg, EDO de orden n | `MetodoEuler.html`, `MetodoTaylor.html`, `RungeKutta.html`, `EdoOrdenN.html` |
| Aproximación | Regresión lineal por mínimos cuadrados; aproximación exponencial y potencial (linealización) | `RegresionLineal.html`, `AproximacionExponencial.html` |

Algunos detalles que vale la pena conocer:

- **Newton-Raphson y Punto Fijo** calculan la derivada de forma **simbólica y
  exacta** (no numérica) a partir del texto de f(x), con `comun/derivador.py`.
- **Punto Fijo** evalúa además, sobre un intervalo [a, b], los dos criterios
  del teorema de existencia y unicidad: g(x) ∈ [a, b] y |g'(x)| ≤ k < 1.
- **Deflación** obtiene todas las raíces de un polinomio, reales y complejas,
  aplicando Müller y división sintética. **Müller** también encuentra raíces
  complejas de una f(x) cualquiera (por ejemplo iπ para eˣ + 1).
- **Derivación numérica** elige la fórmula de mayor orden, compara todas las
  aplicables, aplica Richardson y estudia el error frente al paso h.
- **Runge-Kutta-Fehlberg** ajusta el paso automáticamente según la tolerancia.
- Los métodos de raíces aceptan como máximo **1000 iteraciones**
  (`MAX_ITERACIONES` en `comun/validacion.py`); la comparativa, 200.
- Los campos numéricos aceptan coma decimal (`1,5`).

## Herramientas que acompañan a los métodos

- **Paso a paso** (`js/paso-a-paso.js` + `js/explicaciones.js`): en Bisección,
  Falsa Posición, Secante, Newton-Raphson, Punto Fijo, Steffensen, Müller,
  Euler, Taylor, Trapecio/Simpson y Romberg, cada iteración se muestra como en
  el pizarrón: la fórmula, la sustitución con números, el resultado y la
  decisión que toma el método (qué extremo se reemplaza, por qué se detiene).
  Se sincroniza con el deslizador de la gráfica y con la fila de la tabla en la
  que se hace clic.
- **Comparación con la solución exacta** (`js/panel-errores.js` +
  `metodos/referencia_exacta.py`): después de calcular, SymPy y mpmath obtienen
  el valor exacto (forma cerrada si existe: √2, 2π, iπ, √π·erf(1)/2,
  y(t) = t² + 2t − eᵗ/2 + 1) con 30 dígitos, y el panel muestra el error real,
  los dígitos correctos y, en raíces, la gráfica del error real contra el error
  que estima el método y el orden de convergencia medido. Está en las páginas
  de raíces, integración (Trapecio/Simpson, Romberg, adaptativa, Gauss) y EDO
  (Euler, Taylor, Runge-Kutta). SymPy tiene un límite de 3 s; si no alcanza,
  se usa solo la referencia numérica.
- **Fractales de Newton** (`FractalNewton.html`): Newton-Raphson desde cada
  punto del plano complejo, coloreado por la raíz a la que converge. Zoom con
  la rueda, arrastre y clic para ver la trayectoria de Newton desde ese punto.
  El backend (`metodos/fractal_newton.py`) solo valida y deriva f(z) con SymPy;
  el navegador hace las ~500 000 corridas de Newton (`js/complejo.js`).
- **Pipelines entre métodos** (`js/pipeline.js` + `js/pipelines.js`): después
  de calcular, el panel "Continuar con otro método" ofrece usar el resultado
  como dato de entrada de otro método, con la razón matemática de hacerlo:
  Bisección → Newton (método híbrido: seguridad + convergencia cuadrática),
  Punto fijo → Steffensen (acelerar con Aitken), Trapecio → Romberg
  (extrapolación), Derivación → Richardson, Lagrange → Spline (evitar Runge),
  Euler → RK4 / Taylor / ajuste exponencial de sus puntos, y cada método → su
  comparativa. La página destino se llena y calcula sola, y muestra de dónde
  viene y ambos resultados lado a lado.
- **Comparativas por módulo**: además de la de raíces, `ComparativaIntegracion.html`,
  `ComparativaEdo.html` y `ComparativaInterpolacion.html`. Corren los métodos
  existentes (no los reimplementan) sobre el mismo problema y miden error
  real contra la solución exacta, costo en evaluaciones de f, tiempo y el
  **orden de convergencia medido** (pendiente log-log), con conclusiones
  generadas a partir de los datos: pérdida de orden con funciones no suaves,
  inestabilidad en problemas rígidos, fenómeno de Runge.
- **Mapa del proyecto** (`MapaProyecto.html`, acceso discreto al pie del
  índice): el grafo de graphify agrupado por archivo, más las relaciones
  página → script → API → método que se leen del propio código. Se
  actualiza solo al correr `graphify update .`.
- **Raíces complejas en Müller**: Müller evalúa f con aritmética compleja
  (`crear_funcion_compleja`), así que con puntos iniciales reales encuentra
  raíces como −1 ± 2i o iπ (eˣ + 1 = 0). Las tablas muestran los complejos
  como `a + bi`.

## Estructura

```
├── backend/
│   ├── app.py                   # Servidor Flask (API + sirve el frontend)
│   ├── requirements.txt         # Dependencias (versiones fijadas)
│   ├── requirements-dev.txt     # + pytest
│   ├── tests/                   # Pruebas automáticas (pytest)
│   └── metodos/
│       ├── __init__.py          # Registro central de métodos (lista MODULOS)
│       ├── comun/
│       │   ├── parser_funciones.py  # Parser seguro de f(x) y f(t, y)
│       │   ├── validacion.py        # Lectura de campos numéricos (común a todos los métodos)
│       │   ├── derivador.py         # Derivada simbólica exacta
│       │   ├── grafica.py           # Datos de gráfica de los métodos de raíces
│       │   ├── aproximacion.py      # Motor de mínimos cuadrados
│       │   ├── linealizacion.py     # Transformaciones exponencial/potencial
│       │   └── simbolico.py         # Puente seguro con SymPy (formas exactas, f' legible, árbol para el navegador)
│       └── <un archivo por método>.py
└── frontend/
    ├── index.html               # Menú por módulos
    ├── styles.css, layout-grafica.css
    ├── <una página por método>.html
    └── js/
        ├── api.js               # Conexión con el backend
        ├── tablas-y-recursos.js # Utilidades de tabla/resultado
        ├── layout-metodo.js     # Navegación entre métodos del mismo módulo
        ├── graficas/            # Una gráfica por método
        └── <un script por método>.js
```

## Agregar un método nuevo

1. Crea `backend/metodos/mi_metodo.py` con un `Blueprint` de Flask llamado
   `blueprint` y su propio `url_prefix` (por ejemplo `/api/mi-metodo`).
2. Si necesita evaluar f(x), usa `crear_funcion` de `comun/parser_funciones.py`;
   para leer campos numéricos, `leer_numero`, `leer_entero_positivo` y
   `leer_max_iteraciones` de `comun/validacion.py` (no copies estas funciones
   en el archivo del método).
3. Agrega el nombre del archivo (sin `.py`) a la lista `MODULOS` en
   `backend/metodos/__init__.py`.
4. Crea su página en `frontend/` (nombre en PascalCase, sin acentos ni guiones:
   `MiMetodo.html`), su script en `frontend/js/`, su tarjeta en `index.html` y
   su pestaña en la lista `MODULOS` de `frontend/js/layout-metodo.js`.
5. Agrega sus casos de prueba (botones que rellenan el formulario) en
   `frontend/js/casos-prueba.js` y, en su página, el apartado
   `<div class="ejemplos" data-casos="<clave>"></div>` + el script.
6. Agrega sus pruebas en `backend/tests/`.

Cada método está aislado en su propio archivo: un error en uno no afecta a los demás.

## Funciones admitidas

- `x**2 - 3` o `x^2 - 3`
- `sin(x) + cos(x) - 1` (también `tan`, `asin`, `acos`, `atan`, `sinh`, `cosh`, `tanh`)
- `exp(x) - 5` o `e**x - 5`
- `log(x) - 1` (logaritmo natural), `ln(x) - 1`, `log10(x)`, `log2(x)`
- `sqrt(x) - 2`, `abs(x)`, `floor(x)`, `ceil(x)`
- Constantes `e` y `pi`

En las EDO la función usa las variables `t` e `y`: por ejemplo `y - t**2 + 1`.

Newton-Raphson y Punto Fijo requieren que la función tenga derivada simbólica
soportada (algebraica, trigonométrica, hiperbólica, exponencial o logarítmica):
no admiten `abs`, `floor` ni `ceil`.
