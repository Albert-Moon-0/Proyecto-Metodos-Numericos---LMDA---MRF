# Graph Report - Proyecto-Metodos-Numericos---LMDA---MRF  (2026-12-01)

## Corpus Check
- 98 files · ~111,168 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .ini 1)

## Summary
- 1264 nodes · 2635 edges · 65 communities (57 shown, 8 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 150 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c2217eb2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Libreria Cytoscape (vendor)
- derivador.py
- Backend derivacion numerica
- Muller y deflacion
- Interpolacion de Lagrange
- Spline cubico
- newton_raphson.py
- Backend EDO de orden n
- Backend Runge-Kutta
- api.js
- Graficas SVG de paginas
- parser_funciones.py
- aproximacion-exponencial.js
- Backend metodo de Taylor
- punto_fijo.py
- grafica.py
- UI cuadratura gaussiana
- UI derivacion numerica
- Interpolacion: paginas y tablas
- Backend cuadratura gaussiana
- Índice de módulos (menú principal)
- Documentacion de metodos (README)
- Backend trapecio y Simpson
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
- pytest
- UI menu principal
- UI Romberg
- UI secante
- Configuracion de graphify
- regresion-lineal.js
- leer_max_iteraciones
- comparativa_raices.py
- richardson.py
- comparativa-raices.js
- test_raices.py
- hermite.js
- parser_funciones.py
- falsa_posicion.py
- secante.py
- _leer_numero
- test_interpolacion_y_derivacion.py
- test_aproximacion_y_otros.py
- grafica-comparativa-raices.js
- grafica-regresion-lineal.js
- richardson.js
- test_edo.py
- steffenson.py
- Página Newton-Raphson
- grafica-aproximacion-exponencial.js
- biseccion.py
- euler.py
- casos-prueba.js

## God Nodes (most connected - your core abstractions)
1. `ErrorFuncion` - 62 edges
2. `crear_funcion()` - 39 edges
3. `_leer_numero()` - 34 edges
4. `calcular()` - 28 edges
5. `calcular()` - 20 edges
6. `_leer_entero_positivo()` - 20 edges
7. `Índice de módulos (menú principal)` - 20 edges
8. `crear_funcion_y_derivada()` - 19 edges
9. `leer_max_iteraciones()` - 19 edges
10. `calcular()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `Proyecto Métodos Numéricos (LMDA · MRF)` --references--> `Índice de módulos (menú principal)`  [INFERRED]
  README.md → frontend/index.html
- `Derivada simbólica exacta` --conceptually_related_to--> `sympy >=1.12,<2.0`  [INFERRED]
  README.md → backend/requirements.txt
- `Extrapolación de Richardson (Romberg)` --semantically_similar_to--> `Extrapolación de Richardson (derivación)`  [INFERRED] [semantically similar]
  frontend/Romberg.html → frontend/DerivacionNumerica.html
- `Página Deflación` --implements--> `Deflación`  [EXTRACTED]
  frontend/Deflacion.html → README.md
- `Página Müller` --implements--> `Müller`  [EXTRACTED]
  frontend/Muller.html → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Dependencias del backend** — backend_requirements_flask, backend_requirements_flask_cors, backend_requirements_sympy, backend_requirements_gunicorn [EXTRACTED 1.00]
- **Variantes de interpolación polinomial** — frontend_polinomiolagrange_interpolacion_lagrange, frontend_polinomiolagrange_metodo_neville, frontend_polinomiolagrange_diferencias_divididas [EXTRACTED 1.00]
- **Páginas del módulo EDO con navegación compartida** — frontend_metodotaylor_page, frontend_métodoeuler_page, frontend_rungekutta_page, frontend_edo_orden_n_page [EXTRACTED 1.00]
- **Páginas del módulo de integración con navegación compartida** — frontend_trapecioysimpsons_page, frontend_romberg_page, frontend_cuadraturaadaptable_page, frontend_cuadraturagaussiana_page, frontend_integracionmultiple_page [EXTRACTED 1.00]
- **Páginas de raíces con layout común (configuración, resultado, gráfica animada, tabla)** — frontend_biseccion_página, frontend_falsaposicion_página, frontend_puntofijo_página, frontend_newtonraphson_página, frontend_secante_página, frontend_steffenson_página, frontend_muller_página, frontend_deflacion_página [EXTRACTED 1.00]
- **Convención para agregar un método (Blueprint, MODULOS, página, tarjeta)** — readme_registro_de_métodos, backend_metodos_init, frontend_index_menú_de_módulos [INFERRED 0.85]

## Communities (65 total, 8 thin omitted)

### Community 0 - "Libreria Cytoscape (vendor)"
Cohesion: 0.05
Nodes (58): a(), Ao(), b(), Ba(), cs(), d(), dc(), ds() (+50 more)

### Community 1 - "derivador.py"
Cohesion: 0.23
Nodes (11): _bin(), _const(), _contiene_x(), crear_funcion_y_derivada(), derivar(), cadena(), ErrorDerivada, _llamada() (+3 more)

### Community 2 - "Backend derivacion numerica"
Cohesion: 0.09
Nodes (30): muestrear(), _analisis_h(), _aplicar(), _buscar_indice(), calcular(), _calcular(), _central_2p(), _central_5p() (+22 more)

### Community 3 - "Muller y deflacion"
Cohesion: 0.11
Nodes (20): calcular(), deflactar(), encontrar_todas_las_raices(), f(), ErrorDeflacion, _evaluar_horner(), _leer_coeficientes(), _leer_entero_positivo() (+12 more)

### Community 4 - "Interpolacion de Lagrange"
Cohesion: 0.09
Nodes (25): calcular(), calcular_coeficientes(), _denominadores(), _diferencias_divididas(), ErrorLagrange, _escala(), _evaluar_o_none(), evaluar_polinomio() (+17 more)

### Community 5 - "Spline cubico"
Cohesion: 0.10
Nodes (24): calcular(), _coeficientes(), _diagonales(), ErrorSpline, _evaluar(), _evaluar_o_none(), _factor(), _formulas_splines() (+16 more)

### Community 6 - "newton_raphson.py"
Cohesion: 0.36
Nodes (5): calcular(), calcular_newton_raphson(), ErrorNewtonRaphson, _leer_entero_positivo(), _leer_numero()

### Community 7 - "Backend EDO de orden n"
Cohesion: 0.12
Nodes (20): _alias_de_derivadas(), _armar_grafica(), _avanzar(), calcular(), crear_f_sistema(), f_derivada_mayor(), f_sistema(), evaluar() (+12 more)

### Community 8 - "Backend Runge-Kutta"
Cohesion: 0.13
Nodes (19): _argumentos(), calcular(), _coef_por(), _con_subindices(), definiciones(), descripcion(), ErrorRungeKutta, formula_w() (+11 more)

### Community 9 - "api.js"
Cohesion: 0.08
Nodes (22): Árbol binario de subdivisiones, Cuadratura adaptativa con Simpson 1/3, CuadraturaAdaptable.html (Cuadratura adaptativa), Cuadratura de Gauss-Legendre, CuadraturaGaussiana.html (Cuadratura gaussiana), Métodos de un paso: Euler, Punto medio, Heun, RK-4, edo-orden-n.html (EDO de orden n), Reducción a sistema de primer orden (+14 more)

### Community 10 - "Graficas SVG de paginas"
Cohesion: 0.10
Nodes (17): Página Deflación, Integral doble con trapecio compuesto, GraficaComun, GraficaDeflacion, GraficaIntegracion, GraficaIterativa, GraficaMuller, GraficaRomberg (+9 more)

### Community 11 - "parser_funciones.py"
Cohesion: 0.13
Nodes (12): calcular(), limites_y(), datos_grafica(), ErrorIntegracionMultiple, _funcion_de_x(), _malla(), _memorizar(), _numero_o_nada() (+4 more)

### Community 12 - "aproximacion-exponencial.js"
Cohesion: 0.18
Nodes (16): agregarPunto(), cargarCasos(), despejeHtml(), ecuacionesHtml(), filaPunto(), matricesHtml(), matrizHtml(), numero() (+8 more)

### Community 13 - "Backend metodo de Taylor"
Cohesion: 0.18
Nodes (10): ErrorFuncion, _a_sympy(), calcular(), calcular_taylor(), crear_expresion_edo(), derivadas_totales(), ErrorTaylor, _llamar() (+2 more)

### Community 14 - "punto_fijo.py"
Cohesion: 0.08
Nodes (11): abrir_navegador(), crear_app(), registrar_metodos(), Flask >=3.0,<4.0, Flask-Cors >=4.0,<5.0, gunicorn >=21.2,<24.0, api(), llamar() (+3 more)

### Community 15 - "grafica.py"
Cohesion: 0.13
Nodes (13): armar_grafica(), armar_grafica_deflacion(), armar_grafica_dos_puntos(), armar_grafica_muller(), armar_grafica_romberg(), armar_grafica_steffensen(), armar_grafica_sucesion(), _evaluar() (+5 more)

### Community 16 - "UI cuadratura gaussiana"
Cohesion: 0.26
Nodes (18): actualizarVista(), bloque(), bloqueGeneral(), bloqueNodos(), bloqueSustituido(), bloqueTabla(), crearBotonesGrado(), el() (+10 more)

### Community 17 - "UI derivacion numerica"
Cohesion: 0.15
Nodes (14): aplicarMetodo(), aplicarModo(), cientifico(), cifras(), crear(), dibujar(), leerDatos(), marcarActivo() (+6 more)

### Community 18 - "Interpolacion: paginas y tablas"
Cohesion: 0.11
Nodes (9): formatearNumero(), pintarTabla(), Diferencias divididas, Interpolación de Lagrange, Método de Neville, PolinomioLagrange.html (Interpolación polinomial), SplineCubico.html (Spline cúbico natural), Sistema tridiagonal (+1 more)

### Community 19 - "Backend cuadratura gaussiana"
Cohesion: 0.14
Nodes (11): calcular(), constantes(), ErrorGauss, gauss_compuesto(), gauss_simple(), _tabla_constantes(), Cuadratura Adaptable, Cuadratura de Gauss (+3 more)

### Community 20 - "Índice de módulos (menú principal)"
Cohesion: 0.12
Nodes (12): Página Bisección, Página Falsa Posición, Integración Múltiple (trapecio compuesto), Índice de módulos (menú principal), Módulo 08 Derivación numérica, Módulo 04 Extrapolación (sin métodos), Módulo 07 Integración múltiple, Módulo 01 Punto flotante (+4 more)

### Community 21 - "Documentacion de metodos (README)"
Cohesion: 0.20
Nodes (18): sympy >=1.12,<2.0, EDOs de Orden N, Módulo 09 Solución Numérica de EDO's, Módulo 02 Raíces de ecuaciones, Runge-Kutta y RK Fehlberg, Bisección, Deflación, Derivación numérica (2, 3 y 5 puntos) (+10 more)

### Community 22 - "Backend trapecio y Simpson"
Cohesion: 0.15
Nodes (8): armar_grafica_integracion(), nodos_equiespaciados(), calcular(), calcular_simple(), ErrorIntegracion, _leer_puntos(), _numero(), _paso_uniforme()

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
Cohesion: 0.29
Nodes (8): Extrapolación de Richardson (derivación), Fórmulas de derivación de 2, 3 y 5 puntos, DerivacionNumerica.html (Derivación numérica), crearSeccion(), crearTabla(), formato(), pintar(), texto()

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

### Community 36 - "pytest"
Cohesion: 0.18
Nodes (8): test_cuadratura_adaptativa_integra_seno(), test_gauss_compuesto(), test_gauss_grado_2_es_exacto_para_cubicas(), test_integral_doble_con_limites_variables(), test_integral_doble_en_rectangulo(), test_reglas_simples(), test_romberg_integra_seno(), test_trapecio_compuesto()

### Community 37 - "UI menu principal"
Cohesion: 0.60
Nodes (5): abrir(), actualizarContador(), alternar(), establecerEstado(), textoContador()

### Community 38 - "UI Romberg"
Cohesion: 0.60
Nodes (4): construirSeccion(), leerDatos(), nombreColumna(), valorDe()

### Community 42 - "regresion-lineal.js"
Cohesion: 0.27
Nodes (11): agregarPunto(), filaPunto(), matrizHtml(), numero(), pintarMatrices(), pintarMetricas(), pintarSistema(), pintarTabla() (+3 more)

### Community 43 - "leer_max_iteraciones"
Cohesion: 0.24
Nodes (7): leer_max_iteraciones(), analizar_intervalo_y_graficar(), calcular(), calcular_punto_fijo(), ErrorPuntoFijo, _leer_entero_positivo(), _leer_numero()

### Community 44 - "comparativa_raices.py"
Cohesion: 0.07
Nodes (17): aproximacion_de(), cargar_funcion(), comparar(), construir_derivada(), _contexto_contado(), describir_error(), digitos_correctos(), ejecutar_metodo() (+9 more)

### Community 45 - "richardson.py"
Cohesion: 0.15
Nodes (18): _base_derivada(), calcular(), siguiente_base(), ErrorRichardson, _graficas(), _leer_lista(), _leer_niveles(), _nombre_columna() (+10 more)

### Community 46 - "comparativa-raices.js"
Cohesion: 0.21
Nodes (6): cargarMetodos(), leerDatos(), metodosSeleccionados(), pintarListaMetodos(), pintarTablaComparativa(), valorDe()

### Community 47 - "test_raices.py"
Cohesion: 0.09
Nodes (10): test_biseccion_encuentra_raiz_de_2(), test_comparativa_coincide_en_la_raiz(), test_deflacion_encuentra_todas_las_raices(), test_falsa_posicion_converge_con_extremo_fijo(), test_muller_encuentra_raiz_de_2(), test_newton_raphson_converge_rapido(), test_punto_fijo_de_coseno_cumple_teorema(), test_secante_encuentra_raiz_de_2() (+2 more)

### Community 48 - "hermite.js"
Cohesion: 0.25
Nodes (7): aproximado(), celda(), leerDatos(), pintarPasos(), textoComparacion(), textoEvaluacion(), valorDe()

### Community 49 - "parser_funciones.py"
Cohesion: 0.13
Nodes (12): _compilar_codigo(), _compilar_desde_nodo(), f(), crear_funcion_edo(), f(), _EnterosAFloat, _entorno_base(), _evaluar() (+4 more)

### Community 50 - "falsa_posicion.py"
Cohesion: 0.36
Nodes (5): calcular(), calcular_falsa_posicion(), ErrorFalsaPosicion, _leer_entero_positivo(), _leer_numero()

### Community 51 - "secante.py"
Cohesion: 0.36
Nodes (5): calcular(), calcular_secante(), ErrorSecante, _leer_entero_positivo(), _leer_numero()

### Community 52 - "_leer_numero"
Cohesion: 0.11
Nodes (12): opcional(), _leer_entero_positivo(), _leer_numero(), calcular(), _con_cache(), construir_arbol(), visitar(), ErrorAdaptativa (+4 more)

### Community 53 - "test_interpolacion_y_derivacion.py"
Cohesion: 0.15
Nodes (6): test_derivacion_con_funcion_usa_5_puntos(), test_derivacion_con_tabla(), test_hermite_es_exacto_para_cubica_con_dos_nodos(), test_lagrange_reproduce_un_polinomio(), test_richardson_mejora_la_derivada_de_exp(), test_spline_reproduce_una_recta()

### Community 54 - "test_aproximacion_y_otros.py"
Cohesion: 0.14
Nodes (8): crear_funcion(), test_aproximacion_exponencial_recupera_el_modelo(), test_parser_acepta_notacion_habitual(), test_parser_funcion_edo(), test_parser_no_se_cuelga_con_potencias_gigantes(), test_parser_rechaza_expresiones_peligrosas(), test_regresion_evalua_el_modelo(), test_regresion_recupera_la_recta()

### Community 57 - "richardson.js"
Cohesion: 0.18
Nodes (17): aplicarCriterio(), aplicarFormula(), aplicarModo(), aplicarTipo(), aproximado(), celda(), conectarSelector(), dibujar() (+9 more)

### Community 58 - "test_edo.py"
Cohesion: 0.18
Nodes (5): test_edo_orden_2_oscilador(), test_euler_coincide_con_formula_cerrada(), test_runge_kutta_4(), test_runge_kutta_fehlberg_paso_adaptable(), test_taylor_orden_4()

### Community 59 - "steffenson.py"
Cohesion: 0.36
Nodes (5): calcular(), calcular_steffensen(), ErrorSteffensen, _leer_entero_positivo(), _leer_numero()

### Community 62 - "biseccion.py"
Cohesion: 0.36
Nodes (3): calcular(), calcular_biseccion(), ErrorBiseccion

### Community 63 - "euler.py"
Cohesion: 0.36
Nodes (3): calcular(), calcular_euler(), ErrorEuler

### Community 64 - "casos-prueba.js"
Cohesion: 0.67
Nodes (3): aplicarCaso(), CASOS_PRUEBA, pulsar()

## Knowledge Gaps
- **14 isolated node(s):** `Flask-Cors >=4.0,<5.0`, `gunicorn >=21.2,<24.0`, `Diferencias divididas`, `Método de Neville`, `Sistema tridiagonal` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 448 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CuadraturaAdaptable.html (Cuadratura adaptativa)` connect `api.js` to `Libreria Cytoscape (vendor)`, `Interpolacion: paginas y tablas`, `UI cuadratura adaptable`?**
  _High betweenness centrality (0.138) - this node is a cross-community bridge._
- **Are the 27 inferred relationships involving `ErrorFuncion` (e.g. with `calcular()` and `calcular()`) actually correct?**
  _`ErrorFuncion` has 27 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Flask-Cors >=4.0,<5.0`, `gunicorn >=21.2,<24.0`, `Diferencias divididas` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Libreria Cytoscape (vendor)` be split into smaller, more focused modules?**
  _Cohesion score 0.05067920585161965 - nodes in this community are weakly interconnected._
- **Why does `ErrorFuncion` connect `Backend metodo de Taylor` to `derivador.py`, `Backend derivacion numerica`, `Muller y deflacion`, `Interpolacion de Lagrange`, `Spline cubico`, `newton_raphson.py`, `Backend EDO de orden n`, `Backend Runge-Kutta`, `parser_funciones.py`, `Backend cuadratura gaussiana`, `Backend trapecio y Simpson`, `hermite.py`, `leer_max_iteraciones`, `comparativa_raices.py`, `richardson.py`, `parser_funciones.py`, `falsa_posicion.py`, `secante.py`, `_leer_numero`, `test_aproximacion_y_otros.py`, `steffenson.py`, `biseccion.py`, `euler.py`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `Backend derivacion numerica` be split into smaller, more focused modules?**
  _Cohesion score 0.0851063829787234 - nodes in this community are weakly interconnected._
- **Why does `Página Deflación` connect `Graficas SVG de paginas` to `api.js`, `Interpolacion: paginas y tablas`, `Índice de módulos (menú principal)`, `Documentacion de metodos (README)`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._