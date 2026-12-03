# Graph Report - Proyecto-Metodos-Numericos---LMDA---MRF  (2026-12-02)

## Corpus Check
- 125 files · ~144,384 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .ini 1)

## Summary
- 1605 nodes · 3433 edges · 95 communities (78 shown, 17 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 250 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `915304ae`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Libreria Cytoscape (vendor)
- derivador.py
- Backend derivacion numerica
- deflacion.py
- Interpolacion de Lagrange
- Spline cubico
- muller.py
- Backend EDO de orden n
- Backend Runge-Kutta
- api.js
- Graficas SVG de paginas
- parser_funciones.py
- aproximacion-exponencial.js
- Backend metodo de Taylor
- app.py
- grafica.py
- UI cuadratura gaussiana
- UI derivacion numerica
- Interpolacion: paginas y tablas
- armar_grafica_deflacion
- Índice de módulos (menú principal)
- Índice de módulos (menú principal)
- trapecio_simpsons.py
- UI Runge-Kutta
- math
- Backend punto flotante
- UI EDO de orden n
- Componente de grafica
- UI cuadratura adaptable
- UI trapecio y Simpson
- grafica.py
- UI Lagrange
- hermite.py
- UI punto fijo
- UI integracion multiple
- UI spline cubico
- pytest
- UI menu principal
- romberg.js
- api.js
- Configuracion de graphify
- regresion-lineal.js
- comparativa_raices.py
- richardson.py
- comparativa-raices.js
- test_raices.py
- hermite.js
- parser_funciones.py
- complejo.js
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
- fractal-newton.js
- IntegracionMultiple.html (Integral doble)
- mapa_proyecto.py
- re
- paso-a-paso.js
- grafica-edo-orden-n.js
- grafica-steffensen.js
- test_comparativas.py
- formato
- explicaciones.js
- panel-errores.js
- conftest.py
- comparativa-modulo.js
- punto_fijo.py
- parametrize
- pipeline.js
- _solucion_cerrada
- grafica-lineas.js
- tabla-pasos.js
- seleccionar
- comparativa-integracion.js
- newton_raphson.py
- Página Newton-Raphson
- crear_funcion_y_derivada
- Flask >=3.0,<4.0

## God Nodes (most connected - your core abstractions)
1. `ErrorFuncion` - 78 edges
2. `leer_numero()` - 65 edges
3. `crear_funcion()` - 41 edges
4. `error()` - 38 edges
5. `leer_entero_positivo()` - 30 edges
6. `calcular()` - 28 edges
7. `leer_max_iteraciones()` - 21 edges
8. `calcular()` - 21 edges
9. `crear_funcion_y_derivada()` - 21 edges
10. `calcular()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Derivada simbólica exacta` --conceptually_related_to--> `sympy >=1.12,<2.0`  [INFERRED]
  README.md → backend/requirements.txt
- `Módulo 02 Raíces de ecuaciones` --references--> `Secante`  [EXTRACTED]
  frontend/index.html → README.md
- `Página Deflación` --implements--> `Deflación`  [EXTRACTED]
  frontend/Deflacion.html → README.md
- `Página Müller` --implements--> `Müller`  [EXTRACTED]
  frontend/Muller.html → README.md
- `Página Newton-Raphson` --implements--> `Newton-Raphson`  [EXTRACTED]
  frontend/NewtonRaphson.html → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Dependencias del backend** — backend_requirements_flask, backend_requirements_flask_cors, backend_requirements_sympy, backend_requirements_gunicorn [EXTRACTED 1.00]
- **Variantes de interpolación polinomial** — frontend_polinomiolagrange_interpolacion_lagrange, frontend_polinomiolagrange_metodo_neville, frontend_polinomiolagrange_diferencias_divididas [EXTRACTED 1.00]
- **Páginas del módulo de integración con navegación compartida** — frontend_trapecioysimpsons_page, frontend_romberg_page, frontend_cuadraturaadaptable_page, frontend_cuadraturagaussiana_page, frontend_integracionmultiple_page [EXTRACTED 1.00]
- **Convención para agregar un método (Blueprint, MODULOS, página, tarjeta)** — readme_registro_de_métodos, backend_metodos_init, frontend_index_menú_de_módulos [INFERRED 0.85]

## Communities (95 total, 17 thin omitted)

### Community 0 - "Libreria Cytoscape (vendor)"
Cohesion: 0.05
Nodes (58): a(), Ao(), b(), Ba(), cs(), d(), dc(), ds() (+50 more)

### Community 1 - "derivador.py"
Cohesion: 0.15
Nodes (18): _base_derivada(), calcular(), siguiente_base(), ErrorRichardson, _graficas(), _leer_lista(), _leer_niveles(), _nombre_columna() (+10 more)

### Community 2 - "Backend derivacion numerica"
Cohesion: 0.09
Nodes (29): _analisis_h(), _aplicar(), _buscar_indice(), calcular(), _calcular(), _central_2p(), _central_5p(), _comparar() (+21 more)

### Community 3 - "deflacion.py"
Cohesion: 0.12
Nodes (16): calcular(), deflactar(), encontrar_todas_las_raices(), f(), ErrorDeflacion, _evaluar_horner(), _leer_coeficientes(), _resolver_cuadratica() (+8 more)

### Community 4 - "Interpolacion de Lagrange"
Cohesion: 0.09
Nodes (26): _lagrange(), calcular(), calcular_coeficientes(), _denominadores(), _diferencias_divididas(), ErrorLagrange, _escala(), _evaluar_o_none() (+18 more)

### Community 5 - "Spline cubico"
Cohesion: 0.10
Nodes (25): _spline(), calcular(), _coeficientes(), _diagonales(), ErrorSpline, _evaluar(), _evaluar_o_none(), _factor() (+17 more)

### Community 6 - "muller.py"
Cohesion: 0.14
Nodes (13): test_euler_devuelve_la_pendiente_de_cada_paso(), test_funcion_compleja_evalua_en_el_plano(), test_funcion_compleja_rechaza_floor_de_un_complejo(), test_muller_devuelve_los_valores_intermedios_del_paso_a_paso(), test_numero_reconocido_identifica_pi_escrito_en_decimal(), test_referencia_edo_con_solucion_cerrada(), test_referencia_edo_numerica_cuando_no_hay_forma_cerrada(), test_referencia_integral_con_primitiva() (+5 more)

### Community 7 - "Backend EDO de orden n"
Cohesion: 0.12
Nodes (20): _alias_de_derivadas(), _armar_grafica(), _avanzar(), calcular(), crear_f_sistema(), f_derivada_mayor(), f_sistema(), evaluar() (+12 more)

### Community 8 - "Backend Runge-Kutta"
Cohesion: 0.07
Nodes (28): comparar(), ErrorComparativaEdo, _ganadores(), listar_metodos(), _malla(), _medir_metodo(), _metodos(), _medir_metodo() (+20 more)

### Community 9 - "api.js"
Cohesion: 0.15
Nodes (11): Árbol binario de subdivisiones, Cuadratura adaptativa con Simpson 1/3, CuadraturaAdaptable.html (Cuadratura adaptativa), Cuadratura de Gauss-Legendre, CuadraturaGaussiana.html (Cuadratura gaussiana), boton(), hayGrafica(), Métodos de Runge-Kutta (órdenes 2 a 6) (+3 more)

### Community 10 - "Graficas SVG de paginas"
Cohesion: 0.11
Nodes (14): Página Deflación, GraficaComun, GraficaDeflacion, GraficaIntegracion, GraficaIterativa, GraficaMuller, GraficaRomberg, GraficaSecante (+6 more)

### Community 11 - "parser_funciones.py"
Cohesion: 0.12
Nodes (13): calcular(), limites_y(), datos_grafica(), ErrorIntegracionMultiple, _funcion_de_x(), _malla(), _memorizar(), _numero_o_nada() (+5 more)

### Community 12 - "aproximacion-exponencial.js"
Cohesion: 0.18
Nodes (16): agregarPunto(), cargarCasos(), despejeHtml(), ecuacionesHtml(), filaPunto(), matricesHtml(), matrizHtml(), numero() (+8 more)

### Community 13 - "Backend metodo de Taylor"
Cohesion: 0.19
Nodes (10): _a_sympy(), calcular(), calcular_taylor(), crear_expresion_edo(), _derivadas_legibles(), derivadas_totales(), ErrorTaylor, _llamar() (+2 more)

### Community 14 - "app.py"
Cohesion: 0.18
Nodes (3): abrir_navegador(), crear_app(), registrar_metodos()

### Community 15 - "grafica.py"
Cohesion: 0.10
Nodes (21): _adaptativa_estudio(), _adaptativa_principal(), _adaptativa_valor(), _ganadores(), _malla(), _redondear_a_multiplo(), _regla(), estudio() (+13 more)

### Community 16 - "UI cuadratura gaussiana"
Cohesion: 0.26
Nodes (18): actualizarVista(), bloque(), bloqueGeneral(), bloqueNodos(), bloqueSustituido(), bloqueTabla(), crearBotonesGrado(), el() (+10 more)

### Community 17 - "UI derivacion numerica"
Cohesion: 0.15
Nodes (14): aplicarMetodo(), aplicarModo(), cientifico(), cifras(), crear(), dibujar(), leerDatos(), marcarActivo() (+6 more)

### Community 18 - "Interpolacion: paginas y tablas"
Cohesion: 0.16
Nodes (3): formatearNumero(), formatearReal(), pintarTabla()

### Community 19 - "armar_grafica_deflacion"
Cohesion: 0.13
Nodes (11): leer_entero_positivo(), leer_max_iteraciones(), leer_numero(), calcular(), calcular_falsa_posicion(), ErrorFalsaPosicion, ErrorPrueba, test_leer_entero_positivo() (+3 more)

### Community 20 - "Índice de módulos (menú principal)"
Cohesion: 0.11
Nodes (15): _compilar_codigo(), _compilar_desde_nodo(), f(), crear_funcion_compleja(), crear_funcion_edo(), f(), _EnterosAFloat, _entorno_base() (+7 more)

### Community 21 - "Índice de módulos (menú principal)"
Cohesion: 0.11
Nodes (26): sympy >=1.12,<2.0, Página Bisección, Página Falsa Posición, EDOs de Orden N, Índice de módulos (menú principal), Módulo 08 Derivación numérica, Módulo 09 Solución Numérica de EDO's, Módulo 04 Extrapolación (sin métodos) (+18 more)

### Community 22 - "trapecio_simpsons.py"
Cohesion: 0.17
Nodes (7): calcular(), calcular_simple(), detalle_grupos(), ErrorIntegracion, _leer_puntos(), _numero(), _paso_uniforme()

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

### Community 30 - "grafica.py"
Cohesion: 0.12
Nodes (14): armar_grafica(), armar_grafica_deflacion(), armar_grafica_integracion(), armar_grafica_muller(), armar_grafica_romberg(), armar_grafica_sucesion(), _evaluar(), _grafica_sobre_puntos() (+6 more)

### Community 31 - "UI Lagrange"
Cohesion: 0.28
Nodes (4): celda(), leerDatos(), pintarPasos(), valorDe()

### Community 32 - "hermite.py"
Cohesion: 0.09
Nodes (27): _hermite(), _a_float(), calcular(), calcular_coeficientes(), ErrorHermite, _escala(), _evaluar_lagrange_simple(), evaluar_newton() (+19 more)

### Community 34 - "UI integracion multiple"
Cohesion: 0.48
Nodes (5): actualizarVista(), construirEscena(), limpiarGrafica(), mostrarGrafica(), perimetro()

### Community 35 - "UI spline cubico"
Cohesion: 0.38
Nodes (4): leerDatos(), subindice(), textoEvaluacion(), valorDe()

### Community 36 - "pytest"
Cohesion: 0.12
Nodes (8): test_cuadratura_adaptativa_integra_seno(), test_gauss_compuesto(), test_gauss_grado_2_es_exacto_para_cubicas(), test_integral_doble_con_limites_variables(), test_integral_doble_en_rectangulo(), test_reglas_simples(), test_romberg_integra_seno(), test_trapecio_compuesto()

### Community 37 - "UI menu principal"
Cohesion: 0.60
Nodes (5): abrir(), actualizarContador(), alternar(), establecerEstado(), textoContador()

### Community 38 - "romberg.js"
Cohesion: 0.60
Nodes (4): construirSeccion(), leerDatos(), nombreColumna(), valorDe()

### Community 39 - "api.js"
Cohesion: 0.13
Nodes (10): MetodoTaylor.html (Método de Taylor), Método de Taylor de orden superior para EDO, Diferencias divididas, Interpolación de Lagrange, Método de Neville, PolinomioLagrange.html (Interpolación polinomial), Página Punto Flotante (IEEE 754), SplineCubico.html (Spline cúbico natural) (+2 more)

### Community 42 - "regresion-lineal.js"
Cohesion: 0.27
Nodes (11): agregarPunto(), filaPunto(), matrizHtml(), numero(), pintarMatrices(), pintarMetricas(), pintarSistema(), pintarTabla() (+3 more)

### Community 44 - "comparativa_raices.py"
Cohesion: 0.05
Nodes (26): comparar(), _error_maximo(), ErrorComparativaInterpolacion, listar_metodos(), _malla(), _medir_metodo(), _valor_o_none(), aproximacion_de() (+18 more)

### Community 45 - "richardson.py"
Cohesion: 0.19
Nodes (5): calcular(), _con_cache(), construir_arbol(), visitar(), ErrorAdaptativa

### Community 46 - "comparativa-raices.js"
Cohesion: 0.21
Nodes (6): cargarMetodos(), leerDatos(), metodosSeleccionados(), pintarListaMetodos(), pintarTablaComparativa(), valorDe()

### Community 47 - "test_raices.py"
Cohesion: 0.09
Nodes (11): test_biseccion_encuentra_raiz_de_2(), test_comparativa_coincide_en_la_raiz(), test_deflacion_encuentra_todas_las_raices(), test_falsa_posicion_converge_con_extremo_fijo(), test_metodos_de_intervalo_aceptan_raiz_en_un_extremo(), test_muller_encuentra_raiz_de_2(), test_newton_raphson_converge_rapido(), test_punto_fijo_de_coseno_cumple_teorema() (+3 more)

### Community 48 - "hermite.js"
Cohesion: 0.25
Nodes (7): aproximado(), celda(), leerDatos(), pintarPasos(), textoComparacion(), textoEvaluacion(), valorDe()

### Community 49 - "parser_funciones.py"
Cohesion: 0.23
Nodes (6): f(), ErrorFuncion, numero_exacto(), numero_reconocido(), _potencia(), _traducir()

### Community 50 - "complejo.js"
Cohesion: 0.21
Nodes (14): acos(), asin(), atan(), cociente(), compilar(), exp(), log(), modulo() (+6 more)

### Community 51 - "secante.py"
Cohesion: 0.29
Nodes (4): armar_grafica_dos_puntos(), calcular(), calcular_secante(), ErrorSecante

### Community 52 - "_leer_numero"
Cohesion: 0.17
Nodes (8): _gauss_estudio(), _gauss_principal(), calcular(), constantes(), ErrorGauss, gauss_compuesto(), gauss_simple(), _tabla_constantes()

### Community 53 - "test_interpolacion_y_derivacion.py"
Cohesion: 0.15
Nodes (6): test_derivacion_con_funcion_usa_5_puntos(), test_derivacion_con_tabla(), test_hermite_es_exacto_para_cubica_con_dos_nodos(), test_lagrange_reproduce_un_polinomio(), test_richardson_mejora_la_derivada_de_exp(), test_spline_reproduce_una_recta()

### Community 54 - "test_aproximacion_y_otros.py"
Cohesion: 0.10
Nodes (11): calcular(), calcular_biseccion(), ErrorBiseccion, crear_funcion(), test_aproximacion_exponencial_recupera_el_modelo(), test_parser_acepta_notacion_habitual(), test_parser_funcion_edo(), test_parser_no_se_cuelga_con_potencias_gigantes() (+3 more)

### Community 57 - "richardson.js"
Cohesion: 0.18
Nodes (17): aplicarCriterio(), aplicarFormula(), aplicarModo(), aplicarTipo(), aproximado(), celda(), conectarSelector(), dibujar() (+9 more)

### Community 58 - "test_edo.py"
Cohesion: 0.18
Nodes (5): test_edo_orden_2_oscilador(), test_euler_coincide_con_formula_cerrada(), test_runge_kutta_4(), test_runge_kutta_fehlberg_paso_adaptable(), test_taylor_orden_4()

### Community 59 - "steffenson.py"
Cohesion: 0.29
Nodes (4): armar_grafica_steffensen(), calcular(), calcular_steffensen(), ErrorSteffensen

### Community 60 - "Página Newton-Raphson"
Cohesion: 0.32
Nodes (8): _bin(), _const(), _contiene_x(), derivar(), cadena(), ErrorDerivada, _llamada(), _neg()

### Community 62 - "biseccion.py"
Cohesion: 0.09
Nodes (18): comparar(), ErrorComparativaIntegracion, listar_metodos(), edo(), edo_exacta(), errores(), ErrorReferencia, _expresion() (+10 more)

### Community 63 - "euler.py"
Cohesion: 0.36
Nodes (3): calcular(), calcular_euler(), ErrorEuler

### Community 64 - "casos-prueba.js"
Cohesion: 0.67
Nodes (3): aplicarCaso(), CASOS_PRUEBA, pulsar()

### Community 65 - "fractal-newton.js"
Cohesion: 0.21
Nodes (18): actualizarVista(), aPixel(), aPlano(), chip(), colorDe(), dibujar(), lote(), dibujarCapa() (+10 more)

### Community 66 - "IntegracionMultiple.html (Integral doble)"
Cohesion: 0.22
Nodes (8): Extrapolación de Richardson (derivación), Integral doble con trapecio compuesto, IntegracionMultiple.html (Integral doble), Plotly gl3d (CDN), Grafica3D, Extrapolación de Richardson (Romberg), Integración de Romberg, Regla del trapecio (simple y compuesta)

### Community 67 - "mapa_proyecto.py"
Cohesion: 0.23
Nodes (5): _area(), _aristas_frontend(), _leer(), proyecto(), _resumir()

### Community 69 - "re"
Cohesion: 0.21
Nodes (6): _enlaces_locales(), _sin_comentarios(), test_cada_pagina_aparece_en_el_menu_principal(), test_enlaces_y_scripts_de_cada_pagina_existen(), test_navegacion_de_modulos_apunta_a_paginas_existentes(), test_nombres_de_pagina_sin_acentos_ni_espacios()

### Community 70 - "paso-a-paso.js"
Cohesion: 0.28
Nodes (15): asegurarPanel(), crear(), criterio(), dibujarLinea(), dibujarPaso(), esComplejo(), ir(), limpiar() (+7 more)

### Community 75 - "test_comparativas.py"
Cohesion: 0.15
Nodes (4): test_edo_mide_el_orden_de_cada_metodo(), test_integracion_mide_el_orden_teorico_de_cada_regla(), test_interpolacion_hermite_gana_con_funcion_suave(), test_mapa_del_proyecto()

### Community 76 - "formato"
Cohesion: 0.15
Nodes (11): a_arbol(), derivada_legible(), expresion_sympy(), formato(), _decimal(), _en_z(), ErrorFractal, preparar() (+3 more)

### Community 77 - "explicaciones.js"
Cohesion: 0.18
Nodes (5): biseccion(), decisionIntervalo(), factorial(), falsaPosicion(), taylor()

### Community 78 - "panel-errores.js"
Cohesion: 0.47
Nodes (12): asegurarPanel(), crear(), edo(), encabezado(), estadoCargando(), estadoError(), graficaLog(), integral() (+4 more)

### Community 79 - "conftest.py"
Cohesion: 0.19
Nodes (4): api(), llamar(), cliente(), ok()

### Community 80 - "comparativa-modulo.js"
Cohesion: 0.27
Nodes (9): crear(), crearSelector(), pintar(), pintarConclusiones(), pintarGanadores(), pintarNoDisponibles(), pintarPestanas(), pintarTabla() (+1 more)

### Community 81 - "punto_fijo.py"
Cohesion: 0.29
Nodes (4): analizar_intervalo_y_graficar(), calcular(), calcular_punto_fijo(), ErrorPuntoFijo

### Community 83 - "pipeline.js"
Cohesion: 0.40
Nodes (9): aplicar(), completarAviso(), crear(), cuandoEsteLista(), enviar(), limpiar(), mostrarAviso(), ofrecer() (+1 more)

### Community 84 - "_solucion_cerrada"
Cohesion: 0.22
Nodes (7): _cerca(), con_limite(), buscar(), _raiz_cerrada(), buscar(), _solucion_cerrada(), resolver()

### Community 85 - "grafica-lineas.js"
Cohesion: 0.54
Nodes (7): categorias(), crear(), crearEl(), eje(), numero(), pasoBonito(), potencia()

### Community 86 - "tabla-pasos.js"
Cohesion: 0.33
Nodes (7): Fórmulas de derivación de 2, 3 y 5 puntos, DerivacionNumerica.html (Derivación numérica), crearSeccion(), crearTabla(), formato(), pintar(), texto()

### Community 87 - "seleccionar"
Cohesion: 0.60
Nodes (3): crear(), nombresRelaciones(), seleccionar()

### Community 91 - "newton_raphson.py"
Cohesion: 0.36
Nodes (3): calcular(), calcular_newton_raphson(), ErrorNewtonRaphson

### Community 93 - "crear_funcion_y_derivada"
Cohesion: 0.50
Nodes (3): crear_funcion_y_derivada(), _preparar_arbol(), _validar_nodo()

### Community 94 - "Flask >=3.0,<4.0"
Cohesion: 0.50
Nodes (3): Flask >=3.0,<4.0, Flask-Cors >=4.0,<5.0, gunicorn >=21.2,<24.0

## Knowledge Gaps
- **15 isolated node(s):** `Flask-Cors >=4.0,<5.0`, `gunicorn >=21.2,<24.0`, `Plotly gl3d (CDN)`, `Parser seguro de f(x)`, `sympy >=1.12,<2.0` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 566 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ErrorFuncion` connect `parser_funciones.py` to `derivador.py`, `Backend derivacion numerica`, `deflacion.py`, `Interpolacion de Lagrange`, `Spline cubico`, `muller.py`, `Backend EDO de orden n`, `Backend Runge-Kutta`, `parser_funciones.py`, `Backend metodo de Taylor`, `grafica.py`, `armar_grafica_deflacion`, `Índice de módulos (menú principal)`, `trapecio_simpsons.py`, `hermite.py`, `comparativa_raices.py`, `richardson.py`, `secante.py`, `_leer_numero`, `test_aproximacion_y_otros.py`, `steffenson.py`, `Página Newton-Raphson`, `biseccion.py`, `euler.py`, `formato`, `punto_fijo.py`, `newton_raphson.py`, `crear_funcion_y_derivada`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Are the 27 inferred relationships involving `ErrorFuncion` (e.g. with `comparar()` and `calcular()`) actually correct?**
  _`ErrorFuncion` has 27 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Flask-Cors >=4.0,<5.0`, `gunicorn >=21.2,<24.0`, `Plotly gl3d (CDN)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Libreria Cytoscape (vendor)` be split into smaller, more focused modules?**
  _Cohesion score 0.05067920585161965 - nodes in this community are weakly interconnected._
- **Why does `CuadraturaAdaptable.html (Cuadratura adaptativa)` connect `api.js` to `Libreria Cytoscape (vendor)`, `Interpolacion: paginas y tablas`, `UI cuadratura adaptable`, `api.js`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `Backend derivacion numerica` be split into smaller, more focused modules?**
  _Cohesion score 0.08985507246376812 - nodes in this community are weakly interconnected._
- **Why does `leer_numero()` connect `armar_grafica_deflacion` to `derivador.py`, `Backend derivacion numerica`, `deflacion.py`, `Interpolacion de Lagrange`, `Spline cubico`, `Backend EDO de orden n`, `Backend Runge-Kutta`, `parser_funciones.py`, `Backend metodo de Taylor`, `grafica.py`, `trapecio_simpsons.py`, `math`, `hermite.py`, `comparativa_raices.py`, `richardson.py`, `secante.py`, `_leer_numero`, `test_aproximacion_y_otros.py`, `steffenson.py`, `biseccion.py`, `euler.py`, `punto_fijo.py`, `newton_raphson.py`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._