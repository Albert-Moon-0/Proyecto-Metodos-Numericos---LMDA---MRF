# Graph Report - Proyecto-Metodos-Numericos---LMDA---MRF  (2026-11-30)

## Corpus Check
- 87 files · ~99,653 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 1111 nodes · 2339 edges · 58 communities (50 shown, 8 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 136 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0e6a3702`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Libreria Cytoscape (vendor)
- Parser y derivacion de funciones
- Backend derivacion numerica
- Muller y deflacion
- Interpolacion de Lagrange
- Spline cubico
- crear_funcion
- Backend EDO de orden n
- Backend Runge-Kutta
- layout-metodo.js
- Graficas SVG de paginas
- parser_funciones.py
- falsa_posicion.py
- Backend metodo de Taylor
- Aplicacion Flask
- grafica.py
- UI cuadratura gaussiana
- UI derivacion numerica
- Interpolacion: paginas y tablas
- Backend cuadratura gaussiana
- Página Punto Flotante (IEEE 754)
- Documentacion de metodos (README)
- Backend trapecio y Simpson
- UI Runge-Kutta
- aproximacion.py
- Backend punto flotante
- UI EDO de orden n
- Componente de grafica
- UI cuadratura adaptable
- UI trapecio y Simpson
- Tabla de pasos y derivacion
- UI Lagrange
- hermite.py
- UI punto fijo
- UI integracion multiple
- UI spline cubico
- api.js
- UI menu principal
- UI Romberg
- UI secante
- Configuracion de graphify
- regresion-lineal.js
- comparar
- ejecutar_metodo
- richardson.py
- comparativa-raices.js
- comparativa_raices.py
- hermite.js
- euler.py
- edo-orden-n.html (EDO de orden n)
- FuncionContada
- flask
- Flask >=3.0,<4.0
- construir_derivada
- grafica-comparativa-raices.js
- grafica-regresion-lineal.js
- richardson.js

## God Nodes (most connected - your core abstractions)
1. `ErrorFuncion` - 59 edges
2. `crear_funcion()` - 35 edges
3. `_leer_numero()` - 34 edges
4. `calcular()` - 28 edges
5. `calcular()` - 20 edges
6. `_leer_entero_positivo()` - 20 edges
7. `Índice de módulos (menú principal)` - 20 edges
8. `crear_funcion_y_derivada()` - 19 edges
9. `calcular()` - 18 edges
10. `calcular()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `Derivada simbólica exacta` --conceptually_related_to--> `sympy >=1.12,<2.0`  [INFERRED]
  README.md → backend/requirements.txt
- `Página Deflación` --implements--> `Deflación`  [EXTRACTED]
  frontend/Deflacion.html → README.md
- `Página Müller` --implements--> `Müller`  [EXTRACTED]
  frontend/Muller.html → README.md
- `Página Newton-Raphson` --implements--> `Newton-Raphson`  [EXTRACTED]
  frontend/NewtonRaphson.html → README.md
- `Página Steffensen` --implements--> `Steffensen (Aitken Δ²)`  [EXTRACTED]
  frontend/Steffenson.html → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Dependencias del backend** — backend_requirements_flask, backend_requirements_flask_cors, backend_requirements_sympy, backend_requirements_gunicorn [EXTRACTED 1.00]
- **Variantes de interpolación polinomial** — frontend_polinomiolagrange_interpolacion_lagrange, frontend_polinomiolagrange_metodo_neville, frontend_polinomiolagrange_diferencias_divididas [EXTRACTED 1.00]
- **Páginas del módulo EDO con navegación compartida** — frontend_metodotaylor_page, frontend_métodoeuler_page, frontend_rungekutta_page, frontend_edo_orden_n_page [EXTRACTED 1.00]
- **Páginas del módulo de integración con navegación compartida** — frontend_trapecioysimpsons_page, frontend_romberg_page, frontend_cuadraturaadaptable_page, frontend_cuadraturagaussiana_page, frontend_integracionmultiple_page [EXTRACTED 1.00]
- **Páginas de raíces con layout común (configuración, resultado, gráfica animada, tabla)** — frontend_biseccion_página, frontend_falsaposicion_página, frontend_puntofijo_página, frontend_newtonraphson_página, frontend_secante_página, frontend_steffenson_página, frontend_muller_página, frontend_deflacion_página [EXTRACTED 1.00]
- **Convención para agregar un método (Blueprint, MODULOS, página, tarjeta)** — readme_registro_de_métodos, backend_metodos_init, frontend_index_menú_de_módulos [INFERRED 0.85]

## Communities (58 total, 8 thin omitted)

### Community 0 - "Libreria Cytoscape (vendor)"
Cohesion: 0.05
Nodes (58): a(), Ao(), b(), Ba(), cs(), d(), dc(), ds() (+50 more)

### Community 1 - "Parser y derivacion de funciones"
Cohesion: 0.11
Nodes (21): _bin(), _const(), _contiene_x(), crear_funcion_y_derivada(), derivar(), cadena(), ErrorDerivada, _llamada() (+13 more)

### Community 2 - "Backend derivacion numerica"
Cohesion: 0.09
Nodes (29): _analisis_h(), _aplicar(), _buscar_indice(), calcular(), _calcular(), _central_2p(), _central_5p(), _comparar() (+21 more)

### Community 3 - "Muller y deflacion"
Cohesion: 0.12
Nodes (20): calcular(), deflactar(), encontrar_todas_las_raices(), f(), ErrorDeflacion, _evaluar_horner(), _leer_coeficientes(), _leer_entero_positivo() (+12 more)

### Community 4 - "Interpolacion de Lagrange"
Cohesion: 0.09
Nodes (25): calcular(), calcular_coeficientes(), _denominadores(), _diferencias_divididas(), ErrorLagrange, _escala(), _evaluar_o_none(), evaluar_polinomio() (+17 more)

### Community 5 - "Spline cubico"
Cohesion: 0.10
Nodes (24): calcular(), _coeficientes(), _diagonales(), ErrorSpline, _evaluar(), _evaluar_o_none(), _factor(), _formulas_splines() (+16 more)

### Community 6 - "crear_funcion"
Cohesion: 0.14
Nodes (11): calcular(), calcular_biseccion(), ErrorBiseccion, crear_funcion(), _leer_entero_positivo(), _leer_numero(), calcular(), calcular() (+3 more)

### Community 7 - "Backend EDO de orden n"
Cohesion: 0.08
Nodes (26): _compilar_codigo(), _compilar_desde_nodo(), f(), _EnterosAFloat, _entorno_base(), _alias_de_derivadas(), _armar_grafica(), _avanzar() (+18 more)

### Community 8 - "Backend Runge-Kutta"
Cohesion: 0.13
Nodes (19): _argumentos(), calcular(), _coef_por(), _con_subindices(), definiciones(), descripcion(), ErrorRungeKutta, formula_w() (+11 more)

### Community 9 - "layout-metodo.js"
Cohesion: 0.11
Nodes (15): Árbol binario de subdivisiones, Cuadratura adaptativa con Simpson 1/3, CuadraturaAdaptable.html (Cuadratura adaptativa), Integral doble con trapecio compuesto, IntegracionMultiple.html (Integral doble), Plotly gl3d (CDN), Grafica3D, GraficaIntegracion (+7 more)

### Community 10 - "Graficas SVG de paginas"
Cohesion: 0.11
Nodes (11): Página Deflación, GraficaComun, GraficaDeflacion, GraficaIterativa, GraficaMuller, GraficaNewton, GraficaSteffensen, GraficaSvg (+3 more)

### Community 11 - "parser_funciones.py"
Cohesion: 0.11
Nodes (14): _evaluar(), calcular(), limites_y(), crear_funcion_xy(), f(), datos_grafica(), ErrorIntegracionMultiple, _funcion_de_x() (+6 more)

### Community 12 - "falsa_posicion.py"
Cohesion: 0.38
Nodes (5): calcular(), calcular_falsa_posicion(), ErrorFalsaPosicion, _leer_entero_positivo(), _leer_numero()

### Community 13 - "Backend metodo de Taylor"
Cohesion: 0.17
Nodes (11): ErrorFuncion, _preparar_arbol(), _a_sympy(), calcular(), calcular_taylor(), crear_expresion_edo(), derivadas_totales(), ErrorTaylor (+3 more)

### Community 14 - "Aplicacion Flask"
Cohesion: 0.14
Nodes (3): abrir_navegador(), crear_app(), registrar_metodos()

### Community 15 - "grafica.py"
Cohesion: 0.07
Nodes (26): armar_grafica(), armar_grafica_deflacion(), armar_grafica_dos_puntos(), armar_grafica_integracion(), armar_grafica_muller(), armar_grafica_romberg(), armar_grafica_steffensen(), armar_grafica_sucesion() (+18 more)

### Community 16 - "UI cuadratura gaussiana"
Cohesion: 0.26
Nodes (18): actualizarVista(), bloque(), bloqueGeneral(), bloqueNodos(), bloqueSustituido(), bloqueTabla(), crearBotonesGrado(), el() (+10 more)

### Community 17 - "UI derivacion numerica"
Cohesion: 0.15
Nodes (14): aplicarMetodo(), aplicarModo(), cientifico(), cifras(), crear(), dibujar(), leerDatos(), marcarActivo() (+6 more)

### Community 19 - "Backend cuadratura gaussiana"
Cohesion: 0.16
Nodes (8): calcular(), constantes(), ErrorGauss, gauss_compuesto(), gauss_simple(), _tabla_constantes(), _malla(), _numero_o_nada()

### Community 20 - "Página Punto Flotante (IEEE 754)"
Cohesion: 0.33
Nodes (3): Módulo 01 Punto flotante, Página Punto Flotante (IEEE 754), Punto Flotante IEEE 754

### Community 21 - "Documentacion de metodos (README)"
Cohesion: 0.12
Nodes (24): sympy >=1.12,<2.0, Página Bisección, Página Falsa Posición, EDOs de Orden N, Índice de módulos (menú principal), Módulo 08 Derivación numérica, Módulo 09 Solución Numérica de EDO's, Módulo 04 Extrapolación (sin métodos) (+16 more)

### Community 22 - "Backend trapecio y Simpson"
Cohesion: 0.20
Nodes (7): calcular(), calcular_compuesto(), calcular_simple(), ErrorIntegracion, _leer_puntos(), _numero(), _paso_uniforme()

### Community 23 - "UI Runge-Kutta"
Cohesion: 0.28
Nodes (10): barraQ(), bloqueFormulas(), bloquePrimerPaso(), cargarFormulas(), conFracciones(), el(), lineaFormula(), pintarFormulas() (+2 more)

### Community 24 - "aproximacion.py"
Cohesion: 0.07
Nodes (22): ajustar_minimos_cuadrados(), construir_tabla(), _copiar(), detalle_producto(), determinante(), ecuaciones_legibles(), ErrorAproximacion, evaluar_polinomio() (+14 more)

### Community 25 - "Backend punto flotante"
Cohesion: 0.25
Nodes (6): binario_a_decimal(), decimal_a_binario(), ErrorPuntoFlotante, ruta_binario_a_decimal(), ruta_decimal_a_binario(), _validar_bits()

### Community 26 - "UI EDO de orden n"
Cohesion: 0.25
Nodes (13): activarGrupo(), actualizarPista(), aplicarEjemplo(), construirIniciales(), construirSecciones(), formatoCorto(), leerDatos(), pintarResumen() (+5 more)

### Community 27 - "Componente de grafica"
Cohesion: 0.24
Nodes (11): calcularRangos(), crear(), dibujarEn(), marcas(), montar(), alCambiarTamano(), redibujar(), pasoBonito() (+3 more)

### Community 28 - "UI cuadratura adaptable"
Cohesion: 0.29
Nodes (10): ajustarVista(), calcularPosiciones(), colocar(), construirElementos(), dibujarArbol(), escapar(), formatear(), leerDatos() (+2 more)

### Community 29 - "UI trapecio y Simpson"
Cohesion: 0.32
Nodes (11): actualizarVista(), crearListaDinamica(), agregar(), establecerValores(), filas(), obtenerValores(), renumerar(), leerDatos() (+3 more)

### Community 30 - "Tabla de pasos y derivacion"
Cohesion: 0.18
Nodes (12): Extrapolación de Richardson (derivación), Fórmulas de derivación de 2, 3 y 5 puntos, DerivacionNumerica.html (Derivación numérica), GraficaRomberg, crearSeccion(), crearTabla(), formato(), pintar() (+4 more)

### Community 31 - "UI Lagrange"
Cohesion: 0.28
Nodes (4): celda(), leerDatos(), pintarPasos(), valorDe()

### Community 32 - "hermite.py"
Cohesion: 0.09
Nodes (26): _a_float(), calcular(), calcular_coeficientes(), ErrorHermite, _escala(), _evaluar_lagrange_simple(), evaluar_newton(), _evaluar_nodo() (+18 more)

### Community 34 - "UI integracion multiple"
Cohesion: 0.48
Nodes (5): actualizarVista(), construirEscena(), limpiarGrafica(), mostrarGrafica(), perimetro()

### Community 35 - "UI spline cubico"
Cohesion: 0.38
Nodes (4): leerDatos(), subindice(), textoEvaluacion(), valorDe()

### Community 36 - "api.js"
Cohesion: 0.13
Nodes (13): Cuadratura de Gauss-Legendre, CuadraturaGaussiana.html (Cuadratura gaussiana), MetodoTaylor.html (Método de Taylor), Método de Taylor de orden superior para EDO, Método de Euler, MétodoEuler.html (Método de Euler), Diferencias divididas, Interpolación de Lagrange (+5 more)

### Community 37 - "UI menu principal"
Cohesion: 0.60
Nodes (5): abrir(), actualizarContador(), alternar(), establecerEstado(), textoContador()

### Community 38 - "UI Romberg"
Cohesion: 0.60
Nodes (4): construirSeccion(), leerDatos(), nombreColumna(), valorDe()

### Community 39 - "UI secante"
Cohesion: 0.40
Nodes (3): GraficaSecante, Página Secante, Secante

### Community 42 - "regresion-lineal.js"
Cohesion: 0.27
Nodes (11): agregarPunto(), filaPunto(), matrizHtml(), numero(), pintarMatrices(), pintarMetricas(), pintarSistema(), pintarTabla() (+3 more)

### Community 43 - "comparar"
Cohesion: 0.17
Nodes (6): aproximacion_de(), comparar(), opcional(), describir_error(), digitos_correctos(), refinar_referencia()

### Community 44 - "ejecutar_metodo"
Cohesion: 0.18
Nodes (5): ejecutar_metodo(), ErrorComparativa, invocar(), normalizar_salida(), _tabla_de_valores()

### Community 45 - "richardson.py"
Cohesion: 0.15
Nodes (18): _base_derivada(), calcular(), siguiente_base(), ErrorRichardson, _graficas(), _leer_lista(), _leer_niveles(), _nombre_columna() (+10 more)

### Community 46 - "comparativa-raices.js"
Cohesion: 0.21
Nodes (6): cargarMetodos(), leerDatos(), metodosSeleccionados(), pintarListaMetodos(), pintarTablaComparativa(), valorDe()

### Community 47 - "comparativa_raices.py"
Cohesion: 0.25
Nodes (4): cargar_funcion(), listar_metodos(), _mediana_ms(), orden_experimental()

### Community 48 - "hermite.js"
Cohesion: 0.25
Nodes (7): aproximado(), celda(), leerDatos(), pintarPasos(), textoComparacion(), textoEvaluacion(), valorDe()

### Community 49 - "euler.py"
Cohesion: 0.18
Nodes (6): crear_funcion_edo(), f(), calcular(), calcular_euler(), ErrorEuler, Parser seguro de f(x)

### Community 50 - "edo-orden-n.html (EDO de orden n)"
Cohesion: 0.29
Nodes (5): Métodos de un paso: Euler, Punto medio, Heun, RK-4, edo-orden-n.html (EDO de orden n), Reducción a sistema de primer orden, GraficaEdoOrdenN, Métodos de Runge-Kutta (órdenes 2 a 6)

### Community 52 - "flask"
Cohesion: 0.12
Nodes (9): _con_cache(), construir_arbol(), visitar(), ErrorAdaptativa, Cuadratura Adaptable, Cuadratura de Gauss, Módulo 06 Integración numérica, Método de Romberg (+1 more)

### Community 53 - "Flask >=3.0,<4.0"
Cohesion: 0.50
Nodes (3): Flask >=3.0,<4.0, Flask-Cors >=4.0,<5.0, gunicorn >=21.2,<24.0

### Community 57 - "richardson.js"
Cohesion: 0.18
Nodes (17): aplicarCriterio(), aplicarFormula(), aplicarModo(), aplicarTipo(), aproximado(), celda(), conectarSelector(), dibujar() (+9 more)

## Knowledge Gaps
- **14 isolated node(s):** `Parser seguro de f(x)`, `sympy >=1.12,<2.0`, `Módulo 04 Extrapolación (sin métodos)`, `Cuadratura de Gauss-Legendre`, `Diferencias divididas` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 386 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CuadraturaAdaptable.html (Cuadratura adaptativa)` connect `layout-metodo.js` to `Libreria Cytoscape (vendor)`, `Interpolacion: paginas y tablas`, `api.js`, `UI cuadratura adaptable`?**
  _High betweenness centrality (0.172) - this node is a cross-community bridge._
- **Are the 25 inferred relationships involving `ErrorFuncion` (e.g. with `calcular()` and `calcular()`) actually correct?**
  _`ErrorFuncion` has 25 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Parser seguro de f(x)`, `sympy >=1.12,<2.0`, `Módulo 04 Extrapolación (sin métodos)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Libreria Cytoscape (vendor)` be split into smaller, more focused modules?**
  _Cohesion score 0.05067920585161965 - nodes in this community are weakly interconnected._
- **Why does `ErrorFuncion` connect `Backend metodo de Taylor` to `hermite.py`, `Parser y derivacion de funciones`, `Backend derivacion numerica`, `Muller y deflacion`, `Interpolacion de Lagrange`, `Spline cubico`, `crear_funcion`, `Backend EDO de orden n`, `Backend Runge-Kutta`, `parser_funciones.py`, `falsa_posicion.py`, `richardson.py`, `comparativa_raices.py`, `grafica.py`, `euler.py`, `Backend cuadratura gaussiana`, `flask`, `Backend trapecio y Simpson`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `calcular()` (e.g. with `ErrorDerivada` and `ErrorFuncion`) actually correct?**
  _`calcular()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Parser y derivacion de funciones` be split into smaller, more focused modules?**
  _Cohesion score 0.11095305832147938 - nodes in this community are weakly interconnected._