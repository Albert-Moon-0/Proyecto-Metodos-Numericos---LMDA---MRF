# Graph Report - Proyecto Métodos Númericos  (2026-12-01)

## Corpus Check
- 102 files · ~113,408 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .ini 1)

## Summary
- 1274 nodes · 2662 edges · 75 communities (61 shown, 14 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 169 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `28e90c7b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Libreria Cytoscape (vendor)
- richardson.py
- Backend derivacion numerica
- Muller y deflacion
- Interpolacion de Lagrange
- Spline cubico
- muller.py
- Backend EDO de orden n
- Backend Runge-Kutta
- layout-metodo.js
- Graficas SVG de paginas
- integracion_multiple.py
- aproximacion-exponencial.js
- Backend metodo de Taylor
- app.py
- grafica.py
- UI cuadratura gaussiana
- UI derivacion numerica
- Interpolacion: paginas y tablas
- leer_numero
- Página Falsa Posición
- Documentacion de metodos (README)
- trapecio_simpsons.py
- UI Runge-Kutta
- math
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
- test_integracion.py
- UI menu principal
- UI Romberg
- api.js
- Configuracion de graphify
- regresion-lineal.js
- comparativa_raices.py
- calcular
- comparativa-raices.js
- pytest
- hermite.js
- parser_funciones.py
- _crear_funcion_multi
- secante.py
- cuadratura_gaussiana.py
- test_interpolacion_y_derivacion.py
- crear_funcion
- grafica-comparativa-raices.js
- grafica-regresion-lineal.js
- richardson.js
- test_edo.py
- flask
- Página Newton-Raphson
- grafica-aproximacion-exponencial.js
- error
- euler.py
- casos-prueba.js
- leer_max_iteraciones
- IntegracionMultiple.html (Integral doble)
- trapecio_doble
- ErrorFuncion
- Módulo 06 Integración numérica
- parametrize
- grafica-edo-orden-n.js
- grafica-steffensen.js

## God Nodes (most connected - your core abstractions)
1. `ErrorFuncion` - 68 edges
2. `leer_numero()` - 55 edges
3. `crear_funcion()` - 39 edges
4. `error()` - 31 edges
5. `calcular()` - 28 edges
6. `leer_entero_positivo()` - 24 edges
7. `leer_max_iteraciones()` - 21 edges
8. `calcular()` - 21 edges
9. `comparar()` - 20 edges
10. `calcular()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Derivada simbólica exacta` --conceptually_related_to--> `sympy >=1.12,<2.0`  [INFERRED]
  README.md → backend/requirements.txt
- `Página Deflación` --implements--> `Deflación`  [EXTRACTED]
  frontend/Deflacion.html → README.md
- `Página Müller` --implements--> `Müller`  [EXTRACTED]
  frontend/Muller.html → README.md
- `Backend Flask que sirve el frontend` --references--> `Flask >=3.0,<4.0`  [INFERRED]
  README.md → backend/requirements.txt
- `Proyecto Métodos Numéricos (LMDA · MRF)` --references--> `Índice de módulos (menú principal)`  [INFERRED]
  README.md → frontend/index.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Dependencias del backend** — backend_requirements_flask, backend_requirements_flask_cors, backend_requirements_sympy, backend_requirements_gunicorn [EXTRACTED 1.00]
- **Variantes de interpolación polinomial** — frontend_polinomiolagrange_interpolacion_lagrange, frontend_polinomiolagrange_metodo_neville, frontend_polinomiolagrange_diferencias_divididas [EXTRACTED 1.00]
- **Páginas del módulo de integración con navegación compartida** — frontend_trapecioysimpsons_page, frontend_romberg_page, frontend_cuadraturaadaptable_page, frontend_cuadraturagaussiana_page, frontend_integracionmultiple_page [EXTRACTED 1.00]
- **Convención para agregar un método (Blueprint, MODULOS, página, tarjeta)** — readme_registro_de_métodos, backend_metodos_init, frontend_index_menú_de_módulos [INFERRED 0.85]

## Communities (75 total, 14 thin omitted)

### Community 0 - "Libreria Cytoscape (vendor)"
Cohesion: 0.05
Nodes (58): a(), Ao(), b(), Ba(), cs(), d(), dc(), ds() (+50 more)

### Community 1 - "richardson.py"
Cohesion: 0.07
Nodes (34): _bin(), _const(), _contiene_x(), crear_funcion_y_derivada(), derivar(), cadena(), ErrorDerivada, _llamada() (+26 more)

### Community 2 - "Backend derivacion numerica"
Cohesion: 0.09
Nodes (30): muestrear(), _analisis_h(), _aplicar(), _buscar_indice(), calcular(), _calcular(), _central_2p(), _central_5p() (+22 more)

### Community 3 - "Muller y deflacion"
Cohesion: 0.16
Nodes (11): armar_grafica_deflacion(), calcular(), deflactar(), encontrar_todas_las_raices(), f(), ErrorDeflacion, _evaluar_horner(), _leer_coeficientes() (+3 more)

### Community 4 - "Interpolacion de Lagrange"
Cohesion: 0.09
Nodes (25): calcular(), calcular_coeficientes(), _denominadores(), _diferencias_divididas(), ErrorLagrange, _escala(), _evaluar_o_none(), evaluar_polinomio() (+17 more)

### Community 5 - "Spline cubico"
Cohesion: 0.10
Nodes (24): calcular(), _coeficientes(), _diagonales(), ErrorSpline, _evaluar(), _evaluar_o_none(), _factor(), _formulas_splines() (+16 more)

### Community 6 - "muller.py"
Cohesion: 0.18
Nodes (8): armar_grafica_muller(), _real(), calcular(), calcular_muller(), ErrorMuller, _evaluar(), _formatear_valor(), _valor_json()

### Community 7 - "Backend EDO de orden n"
Cohesion: 0.17
Nodes (14): _armar_grafica(), _avanzar(), calcular(), ErrorEdoOrdenN, _escalar_por_h(), estudio_convergencia(), _indices_muestreados(), _leer_iniciales() (+6 more)

### Community 8 - "Backend Runge-Kutta"
Cohesion: 0.13
Nodes (17): _argumentos(), calcular(), _coef_por(), _con_subindices(), definiciones(), descripcion(), ErrorRungeKutta, formula_w() (+9 more)

### Community 9 - "layout-metodo.js"
Cohesion: 0.20
Nodes (6): Cuadratura de Gauss-Legendre, CuadraturaGaussiana.html (Cuadratura gaussiana), boton(), hayGrafica(), MetodoTaylor.html (Método de Taylor), Método de Taylor de orden superior para EDO

### Community 10 - "Graficas SVG de paginas"
Cohesion: 0.11
Nodes (14): Página Deflación, GraficaComun, GraficaDeflacion, GraficaIntegracion, GraficaIterativa, GraficaMuller, GraficaRomberg, GraficaSecante (+6 more)

### Community 11 - "integracion_multiple.py"
Cohesion: 0.16
Nodes (9): calcular(), limites_y(), datos_grafica(), ErrorIntegracionMultiple, _funcion_de_x(), _malla(), _numero_o_nada(), Integración Múltiple (trapecio compuesto) (+1 more)

### Community 12 - "aproximacion-exponencial.js"
Cohesion: 0.18
Nodes (16): agregarPunto(), cargarCasos(), despejeHtml(), ecuacionesHtml(), filaPunto(), matricesHtml(), matrizHtml(), numero() (+8 more)

### Community 13 - "Backend metodo de Taylor"
Cohesion: 0.20
Nodes (9): _a_sympy(), calcular(), calcular_taylor(), crear_expresion_edo(), derivadas_totales(), ErrorTaylor, _llamar(), _potencia() (+1 more)

### Community 14 - "app.py"
Cohesion: 0.06
Nodes (16): abrir_navegador(), crear_app(), registrar_metodos(), Flask >=3.0,<4.0, Flask-Cors >=4.0,<5.0, gunicorn >=21.2,<24.0, api(), llamar() (+8 more)

### Community 15 - "grafica.py"
Cohesion: 0.20
Nodes (8): armar_grafica_dos_puntos(), armar_grafica_integracion(), armar_grafica_sucesion(), _evaluar(), _grafica_sobre_puntos(), _percentil(), rango_vertical(), _secuencia_x()

### Community 16 - "UI cuadratura gaussiana"
Cohesion: 0.26
Nodes (18): actualizarVista(), bloque(), bloqueGeneral(), bloqueNodos(), bloqueSustituido(), bloqueTabla(), crearBotonesGrado(), el() (+10 more)

### Community 17 - "UI derivacion numerica"
Cohesion: 0.15
Nodes (14): aplicarMetodo(), aplicarModo(), cientifico(), cifras(), crear(), dibujar(), leerDatos(), marcarActivo() (+6 more)

### Community 19 - "leer_numero"
Cohesion: 0.17
Nodes (7): leer_entero_positivo(), leer_numero(), ErrorPrueba, test_leer_entero_positivo(), test_leer_max_iteraciones_tiene_tope(), test_leer_numero_acepta_formatos_habituales(), test_leer_numero_rechaza_lo_que_no_es_un_numero_finito()

### Community 20 - "Página Falsa Posición"
Cohesion: 0.20
Nodes (6): Página Bisección, Página Falsa Posición, GraficaBiseccion, GraficaFalsaPosicion, Bisección, Falsa Posición

### Community 21 - "Documentacion de metodos (README)"
Cohesion: 0.14
Nodes (21): sympy >=1.12,<2.0, EDOs de Orden N, Índice de módulos (menú principal), Módulo 08 Derivación numérica, Módulo 09 Solución Numérica de EDO's, Módulo 04 Extrapolación (sin métodos), Módulo 01 Punto flotante, Módulo 02 Raíces de ecuaciones (+13 more)

### Community 22 - "trapecio_simpsons.py"
Cohesion: 0.10
Nodes (13): armar_grafica_romberg(), nodos_equiespaciados(), calcular(), ErrorRomberg, romberg(), trapecio_2k(), calcular(), calcular_compuesto() (+5 more)

### Community 23 - "UI Runge-Kutta"
Cohesion: 0.28
Nodes (10): barraQ(), bloqueFormulas(), bloquePrimerPaso(), cargarFormulas(), conFracciones(), el(), lineaFormula(), pintarFormulas() (+2 more)

### Community 24 - "math"
Cohesion: 0.05
Nodes (36): armar_grafica_caso(), calcular(), ErrorExponencial, evaluar(), listar_casos(), ajustar_minimos_cuadrados(), construir_tabla(), _copiar() (+28 more)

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
Cohesion: 0.33
Nodes (7): Fórmulas de derivación de 2, 3 y 5 puntos, DerivacionNumerica.html (Derivación numérica), crearSeccion(), crearTabla(), formato(), pintar(), texto()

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

### Community 36 - "test_integracion.py"
Cohesion: 0.12
Nodes (8): test_cuadratura_adaptativa_integra_seno(), test_gauss_compuesto(), test_gauss_grado_2_es_exacto_para_cubicas(), test_integral_doble_con_limites_variables(), test_integral_doble_en_rectangulo(), test_reglas_simples(), test_romberg_integra_seno(), test_trapecio_compuesto()

### Community 37 - "UI menu principal"
Cohesion: 0.60
Nodes (5): abrir(), actualizarContador(), alternar(), establecerEstado(), textoContador()

### Community 38 - "UI Romberg"
Cohesion: 0.60
Nodes (4): construirSeccion(), leerDatos(), nombreColumna(), valorDe()

### Community 39 - "api.js"
Cohesion: 0.14
Nodes (14): Árbol binario de subdivisiones, Cuadratura adaptativa con Simpson 1/3, CuadraturaAdaptable.html (Cuadratura adaptativa), Diferencias divididas, Interpolación de Lagrange, Método de Neville, PolinomioLagrange.html (Interpolación polinomial), Métodos de Runge-Kutta (órdenes 2 a 6) (+6 more)

### Community 42 - "regresion-lineal.js"
Cohesion: 0.27
Nodes (11): agregarPunto(), filaPunto(), matrizHtml(), numero(), pintarMatrices(), pintarMetricas(), pintarSistema(), pintarTabla() (+3 more)

### Community 44 - "comparativa_raices.py"
Cohesion: 0.07
Nodes (18): aproximacion_de(), cargar_funcion(), comparar(), opcional(), construir_derivada(), _contexto_contado(), describir_error(), digitos_correctos() (+10 more)

### Community 45 - "calcular"
Cohesion: 0.20
Nodes (5): calcular(), _con_cache(), construir_arbol(), visitar(), ErrorAdaptativa

### Community 46 - "comparativa-raices.js"
Cohesion: 0.21
Nodes (6): cargarMetodos(), leerDatos(), metodosSeleccionados(), pintarListaMetodos(), pintarTablaComparativa(), valorDe()

### Community 47 - "pytest"
Cohesion: 0.14
Nodes (9): test_biseccion_encuentra_raiz_de_2(), test_comparativa_coincide_en_la_raiz(), test_deflacion_encuentra_todas_las_raices(), test_falsa_posicion_converge_con_extremo_fijo(), test_muller_encuentra_raiz_de_2(), test_newton_raphson_converge_rapido(), test_punto_fijo_de_coseno_cumple_teorema(), test_secante_encuentra_raiz_de_2() (+1 more)

### Community 48 - "hermite.js"
Cohesion: 0.25
Nodes (7): aproximado(), celda(), leerDatos(), pintarPasos(), textoComparacion(), textoEvaluacion(), valorDe()

### Community 49 - "parser_funciones.py"
Cohesion: 0.14
Nodes (12): _compilar_codigo(), _compilar_desde_nodo(), f(), crear_funcion_edo(), f(), _EnterosAFloat, _entorno_base(), _evaluar() (+4 more)

### Community 50 - "_crear_funcion_multi"
Cohesion: 0.24
Nodes (7): _alias_de_derivadas(), crear_f_sistema(), f_derivada_mayor(), f_sistema(), _crear_funcion_multi(), evaluar(), crear_solucion_exacta()

### Community 51 - "secante.py"
Cohesion: 0.36
Nodes (3): calcular(), calcular_secante(), ErrorSecante

### Community 52 - "cuadratura_gaussiana.py"
Cohesion: 0.21
Nodes (6): calcular(), constantes(), ErrorGauss, gauss_compuesto(), gauss_simple(), _tabla_constantes()

### Community 53 - "test_interpolacion_y_derivacion.py"
Cohesion: 0.15
Nodes (6): test_derivacion_con_funcion_usa_5_puntos(), test_derivacion_con_tabla(), test_hermite_es_exacto_para_cubica_con_dos_nodos(), test_lagrange_reproduce_un_polinomio(), test_richardson_mejora_la_derivada_de_exp(), test_spline_reproduce_una_recta()

### Community 54 - "crear_funcion"
Cohesion: 0.15
Nodes (7): crear_funcion(), test_aproximacion_exponencial_recupera_el_modelo(), test_parser_acepta_notacion_habitual(), test_parser_no_se_cuelga_con_potencias_gigantes(), test_parser_rechaza_expresiones_peligrosas(), test_regresion_evalua_el_modelo(), test_regresion_recupera_la_recta()

### Community 57 - "richardson.js"
Cohesion: 0.18
Nodes (17): aplicarCriterio(), aplicarFormula(), aplicarModo(), aplicarTipo(), aproximado(), celda(), conectarSelector(), dibujar() (+9 more)

### Community 58 - "test_edo.py"
Cohesion: 0.18
Nodes (5): test_edo_orden_2_oscilador(), test_euler_coincide_con_formula_cerrada(), test_runge_kutta_4(), test_runge_kutta_fehlberg_paso_adaptable(), test_taylor_orden_4()

### Community 59 - "flask"
Cohesion: 0.25
Nodes (4): armar_grafica_steffensen(), calcular(), calcular_steffensen(), ErrorSteffensen

### Community 62 - "error"
Cohesion: 0.21
Nodes (5): calcular(), calcular_biseccion(), ErrorBiseccion, armar_grafica(), error()

### Community 63 - "euler.py"
Cohesion: 0.36
Nodes (3): calcular(), calcular_euler(), ErrorEuler

### Community 64 - "casos-prueba.js"
Cohesion: 0.67
Nodes (3): aplicarCaso(), CASOS_PRUEBA, pulsar()

### Community 65 - "leer_max_iteraciones"
Cohesion: 0.29
Nodes (4): leer_max_iteraciones(), calcular(), calcular_falsa_posicion(), ErrorFalsaPosicion

### Community 66 - "IntegracionMultiple.html (Integral doble)"
Cohesion: 0.22
Nodes (8): Extrapolación de Richardson (derivación), Integral doble con trapecio compuesto, IntegracionMultiple.html (Integral doble), Plotly gl3d (CDN), Grafica3D, Extrapolación de Richardson (Romberg), Integración de Romberg, Regla del trapecio (simple y compuesta)

### Community 67 - "trapecio_doble"
Cohesion: 0.32
Nodes (4): _memorizar(), _puntos(), trapecio_doble(), integral_en_y()

### Community 68 - "ErrorFuncion"
Cohesion: 0.40
Nodes (3): ErrorFuncion, _preparar_arbol(), _validar_nodo()

### Community 69 - "Módulo 06 Integración numérica"
Cohesion: 0.40
Nodes (5): Cuadratura Adaptable, Cuadratura de Gauss, Módulo 06 Integración numérica, Método de Romberg, Trapecio y Simpson 1/3 y 3/8

## Knowledge Gaps
- **15 isolated node(s):** `Flask-Cors >=4.0,<5.0`, `gunicorn >=21.2,<24.0`, `Diferencias divididas`, `Método de Neville`, `Sistema tridiagonal` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 465 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CuadraturaAdaptable.html (Cuadratura adaptativa)` connect `api.js` to `Libreria Cytoscape (vendor)`, `layout-metodo.js`, `Interpolacion: paginas y tablas`, `UI cuadratura adaptable`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **Are the 33 inferred relationships involving `ErrorFuncion` (e.g. with `calcular()` and `comparar()`) actually correct?**
  _`ErrorFuncion` has 33 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Flask-Cors >=4.0,<5.0`, `gunicorn >=21.2,<24.0`, `Diferencias divididas` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Libreria Cytoscape (vendor)` be split into smaller, more focused modules?**
  _Cohesion score 0.05067920585161965 - nodes in this community are weakly interconnected._
- **Why does `leer_numero()` connect `leer_numero` to `richardson.py`, `Backend derivacion numerica`, `Muller y deflacion`, `Interpolacion de Lagrange`, `Spline cubico`, `muller.py`, `Backend EDO de orden n`, `Backend Runge-Kutta`, `integracion_multiple.py`, `Backend metodo de Taylor`, `trapecio_simpsons.py`, `math`, `hermite.py`, `comparativa_raices.py`, `calcular`, `secante.py`, `cuadratura_gaussiana.py`, `flask`, `error`, `euler.py`, `leer_max_iteraciones`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `richardson.py` be split into smaller, more focused modules?**
  _Cohesion score 0.06610259122157588 - nodes in this community are weakly interconnected._
- **Why does `ErrorFuncion` connect `ErrorFuncion` to `richardson.py`, `Backend derivacion numerica`, `Interpolacion de Lagrange`, `Spline cubico`, `muller.py`, `Backend EDO de orden n`, `Backend Runge-Kutta`, `integracion_multiple.py`, `Backend metodo de Taylor`, `leer_numero`, `trapecio_simpsons.py`, `hermite.py`, `comparativa_raices.py`, `calcular`, `parser_funciones.py`, `_crear_funcion_multi`, `secante.py`, `cuadratura_gaussiana.py`, `crear_funcion`, `flask`, `error`, `euler.py`, `leer_max_iteraciones`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._