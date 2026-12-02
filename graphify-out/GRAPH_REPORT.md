# Graph Report - Proyecto Métodos Númericos  (2026-12-01)

## Corpus Check
- 111 files · ~128,487 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .ini 1)

## Summary
- 1459 nodes · 3112 edges · 83 communities (70 shown, 13 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 223 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1002a730`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Libreria Cytoscape (vendor)
- richardson.py
- Backend derivacion numerica
- Muller y deflacion
- Interpolacion de Lagrange
- Spline cubico
- pytest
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
- sympy
- complejo.js
- parser_funciones.py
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
- fractal-newton.js
- IntegracionMultiple.html (Integral doble)
- linealizacion.py
- aproximacion_exponencial.py
- re
- paso-a-paso.js
- grafica-edo-orden-n.js
- grafica-steffensen.js
- regresion_lineal.py
- fractal_newton.py
- explicaciones.js
- panel-errores.js
- newton_raphson.py
- _raiz_cerrada
- ErrorAproximacion
- test_fractal_rechaza_funciones_invalidas

## God Nodes (most connected - your core abstractions)
1. `ErrorFuncion` - 84 edges
2. `leer_numero()` - 59 edges
3. `crear_funcion()` - 37 edges
4. `error()` - 35 edges
5. `calcular()` - 28 edges
6. `leer_entero_positivo()` - 24 edges
7. `calcular()` - 21 edges
8. `leer_max_iteraciones()` - 21 edges
9. `calcular()` - 20 edges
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
- `Backend Flask que sirve el frontend` --references--> `Flask >=3.0,<4.0`  [INFERRED]
  README.md → backend/requirements.txt

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Dependencias del backend** — backend_requirements_flask, backend_requirements_flask_cors, backend_requirements_sympy, backend_requirements_gunicorn [EXTRACTED 1.00]
- **Variantes de interpolación polinomial** — frontend_polinomiolagrange_interpolacion_lagrange, frontend_polinomiolagrange_metodo_neville, frontend_polinomiolagrange_diferencias_divididas [EXTRACTED 1.00]
- **Páginas del módulo de integración con navegación compartida** — frontend_trapecioysimpsons_page, frontend_romberg_page, frontend_cuadraturaadaptable_page, frontend_cuadraturagaussiana_page, frontend_integracionmultiple_page [EXTRACTED 1.00]
- **Convención para agregar un método (Blueprint, MODULOS, página, tarjeta)** — readme_registro_de_métodos, backend_metodos_init, frontend_index_menú_de_módulos [INFERRED 0.85]

## Communities (83 total, 13 thin omitted)

### Community 0 - "Libreria Cytoscape (vendor)"
Cohesion: 0.05
Nodes (58): a(), Ao(), b(), Ba(), cs(), d(), dc(), ds() (+50 more)

### Community 1 - "richardson.py"
Cohesion: 0.07
Nodes (33): _bin(), _const(), _contiene_x(), crear_funcion_y_derivada(), derivar(), cadena(), ErrorDerivada, _llamada() (+25 more)

### Community 2 - "Backend derivacion numerica"
Cohesion: 0.09
Nodes (29): _analisis_h(), _aplicar(), _buscar_indice(), calcular(), _calcular(), _central_2p(), _central_5p(), _comparar() (+21 more)

### Community 3 - "Muller y deflacion"
Cohesion: 0.12
Nodes (16): calcular(), deflactar(), encontrar_todas_las_raices(), f(), ErrorDeflacion, _evaluar_horner(), _leer_coeficientes(), _resolver_cuadratica() (+8 more)

### Community 4 - "Interpolacion de Lagrange"
Cohesion: 0.09
Nodes (25): calcular(), calcular_coeficientes(), _denominadores(), _diferencias_divididas(), ErrorLagrange, _escala(), _evaluar_o_none(), evaluar_polinomio() (+17 more)

### Community 5 - "Spline cubico"
Cohesion: 0.10
Nodes (24): calcular(), _coeficientes(), _diagonales(), ErrorSpline, _evaluar(), _evaluar_o_none(), _factor(), _formulas_splines() (+16 more)

### Community 6 - "pytest"
Cohesion: 0.13
Nodes (15): crear_funcion_compleja(), f(), test_euler_devuelve_la_pendiente_de_cada_paso(), test_funcion_compleja_evalua_en_el_plano(), test_funcion_compleja_rechaza_floor_de_un_complejo(), test_muller_devuelve_los_valores_intermedios_del_paso_a_paso(), test_numero_reconocido_identifica_pi_escrito_en_decimal(), test_referencia_edo_con_solucion_cerrada() (+7 more)

### Community 7 - "Backend EDO de orden n"
Cohesion: 0.11
Nodes (21): _alias_de_derivadas(), _armar_grafica(), _avanzar(), calcular(), crear_f_sistema(), f_derivada_mayor(), f_sistema(), _crear_funcion_multi() (+13 more)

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
Cohesion: 0.07
Nodes (24): _compilar_codigo(), _compilar_desde_nodo(), f(), crear_funcion_edo(), f(), _EnterosAFloat, _entorno_base(), _evaluar() (+16 more)

### Community 12 - "aproximacion-exponencial.js"
Cohesion: 0.18
Nodes (16): agregarPunto(), cargarCasos(), despejeHtml(), ecuacionesHtml(), filaPunto(), matricesHtml(), matrizHtml(), numero() (+8 more)

### Community 13 - "Backend metodo de Taylor"
Cohesion: 0.15
Nodes (12): ErrorFuncion, _sin_complejos(), funcion(), _a_sympy(), calcular(), calcular_taylor(), crear_expresion_edo(), derivadas_totales() (+4 more)

### Community 14 - "app.py"
Cohesion: 0.10
Nodes (10): abrir_navegador(), crear_app(), registrar_metodos(), Flask >=3.0,<4.0, Flask-Cors >=4.0,<5.0, gunicorn >=21.2,<24.0, api(), llamar() (+2 more)

### Community 15 - "grafica.py"
Cohesion: 0.14
Nodes (12): armar_grafica(), armar_grafica_deflacion(), armar_grafica_integracion(), armar_grafica_muller(), armar_grafica_sucesion(), _evaluar(), _grafica_sobre_puntos(), muestrear() (+4 more)

### Community 16 - "UI cuadratura gaussiana"
Cohesion: 0.26
Nodes (18): actualizarVista(), bloque(), bloqueGeneral(), bloqueNodos(), bloqueSustituido(), bloqueTabla(), crearBotonesGrado(), el() (+10 more)

### Community 17 - "UI derivacion numerica"
Cohesion: 0.15
Nodes (14): aplicarMetodo(), aplicarModo(), cientifico(), cifras(), crear(), dibujar(), leerDatos(), marcarActivo() (+6 more)

### Community 18 - "Interpolacion: paginas y tablas"
Cohesion: 0.16
Nodes (3): formatearNumero(), formatearReal(), pintarTabla()

### Community 19 - "leer_numero"
Cohesion: 0.14
Nodes (8): calcular(), calcular_biseccion(), ErrorBiseccion, leer_entero_positivo(), leer_max_iteraciones(), ErrorPrueba, test_leer_entero_positivo(), test_leer_max_iteraciones_tiene_tope()

### Community 20 - "Página Falsa Posición"
Cohesion: 0.20
Nodes (6): Página Bisección, Página Falsa Posición, GraficaBiseccion, GraficaFalsaPosicion, Bisección, Falsa Posición

### Community 21 - "Documentacion de metodos (README)"
Cohesion: 0.14
Nodes (21): sympy >=1.12,<2.0, EDOs de Orden N, Índice de módulos (menú principal), Módulo 08 Derivación numérica, Módulo 09 Solución Numérica de EDO's, Módulo 04 Extrapolación (sin métodos), Módulo 01 Punto flotante, Módulo 02 Raíces de ecuaciones (+13 more)

### Community 22 - "trapecio_simpsons.py"
Cohesion: 0.10
Nodes (14): armar_grafica_romberg(), nodos_equiespaciados(), calcular(), ErrorRomberg, romberg(), trapecio_2k(), calcular(), calcular_compuesto() (+6 more)

### Community 23 - "UI Runge-Kutta"
Cohesion: 0.28
Nodes (10): barraQ(), bloqueFormulas(), bloquePrimerPaso(), cargarFormulas(), conFracciones(), el(), lineaFormula(), pintarFormulas() (+2 more)

### Community 24 - "aproximacion.py"
Cohesion: 0.13
Nodes (11): ajustar_minimos_cuadrados(), construir_tabla(), _copiar(), determinante(), inversa(), metricas(), multiplicar_matriz_vector(), sistema_mal_condicionado() (+3 more)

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
Cohesion: 0.06
Nodes (21): aproximacion_de(), cargar_funcion(), comparar(), opcional(), construir_derivada(), _contexto_contado(), describir_error(), digitos_correctos() (+13 more)

### Community 45 - "calcular"
Cohesion: 0.19
Nodes (5): calcular(), _con_cache(), construir_arbol(), visitar(), ErrorAdaptativa

### Community 46 - "comparativa-raices.js"
Cohesion: 0.21
Nodes (6): cargarMetodos(), leerDatos(), metodosSeleccionados(), pintarListaMetodos(), pintarTablaComparativa(), valorDe()

### Community 47 - "pytest"
Cohesion: 0.09
Nodes (11): test_biseccion_encuentra_raiz_de_2(), test_comparativa_coincide_en_la_raiz(), test_deflacion_encuentra_todas_las_raices(), test_falsa_posicion_converge_con_extremo_fijo(), test_metodos_de_intervalo_aceptan_raiz_en_un_extremo(), test_muller_encuentra_raiz_de_2(), test_newton_raphson_converge_rapido(), test_punto_fijo_de_coseno_cumple_teorema() (+3 more)

### Community 48 - "hermite.js"
Cohesion: 0.25
Nodes (7): aproximado(), celda(), leerDatos(), pintarPasos(), textoComparacion(), textoEvaluacion(), valorDe()

### Community 49 - "sympy"
Cohesion: 0.18
Nodes (10): derivada_legible(), expresion_sympy(), formato(), numero_exacto(), numero_reconocido(), _potencia(), _traducir(), _solucion_cerrada() (+2 more)

### Community 50 - "complejo.js"
Cohesion: 0.21
Nodes (14): acos(), asin(), atan(), cociente(), compilar(), exp(), log(), modulo() (+6 more)

### Community 51 - "parser_funciones.py"
Cohesion: 0.13
Nodes (9): armar_grafica_dos_puntos(), crear_funcion(), calcular(), calcular_falsa_posicion(), ErrorFalsaPosicion, calcular(), calcular_secante(), ErrorSecante (+1 more)

### Community 52 - "cuadratura_gaussiana.py"
Cohesion: 0.14
Nodes (11): calcular(), constantes(), ErrorGauss, gauss_compuesto(), gauss_simple(), _tabla_constantes(), Cuadratura Adaptable, Cuadratura de Gauss (+3 more)

### Community 53 - "test_interpolacion_y_derivacion.py"
Cohesion: 0.15
Nodes (6): test_derivacion_con_funcion_usa_5_puntos(), test_derivacion_con_tabla(), test_hermite_es_exacto_para_cubica_con_dos_nodos(), test_lagrange_reproduce_un_polinomio(), test_richardson_mejora_la_derivada_de_exp(), test_spline_reproduce_una_recta()

### Community 54 - "crear_funcion"
Cohesion: 0.14
Nodes (6): test_aproximacion_exponencial_recupera_el_modelo(), test_parser_acepta_notacion_habitual(), test_parser_no_se_cuelga_con_potencias_gigantes(), test_parser_rechaza_expresiones_peligrosas(), test_regresion_evalua_el_modelo(), test_regresion_recupera_la_recta()

### Community 57 - "richardson.js"
Cohesion: 0.18
Nodes (17): aplicarCriterio(), aplicarFormula(), aplicarModo(), aplicarTipo(), aproximado(), celda(), conectarSelector(), dibujar() (+9 more)

### Community 58 - "test_edo.py"
Cohesion: 0.18
Nodes (5): test_edo_orden_2_oscilador(), test_euler_coincide_con_formula_cerrada(), test_runge_kutta_4(), test_runge_kutta_fehlberg_paso_adaptable(), test_taylor_orden_4()

### Community 59 - "flask"
Cohesion: 0.29
Nodes (4): armar_grafica_steffensen(), calcular(), calcular_steffensen(), ErrorSteffensen

### Community 62 - "error"
Cohesion: 0.13
Nodes (13): edo(), _errores(), ErrorReferencia, _expresion(), integral(), _leer_complejo(), _numero_json(), _orden_experimental() (+5 more)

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

### Community 67 - "linealizacion.py"
Cohesion: 0.15
Nodes (8): detalle_producto(), ecuaciones_legibles(), ajustar(), construir_tabla(), despejar(), _metricas_basicas(), metricas_dobles(), transformar()

### Community 68 - "aproximacion_exponencial.py"
Cohesion: 0.16
Nodes (8): armar_grafica_caso(), calcular(), ErrorExponencial, evaluar(), listar_casos(), leer_puntos(), evaluar_modelo(), puntos_modelo()

### Community 69 - "re"
Cohesion: 0.16
Nodes (6): _enlaces_locales(), _sin_comentarios(), test_cada_pagina_aparece_en_el_menu_principal(), test_enlaces_y_scripts_de_cada_pagina_existen(), test_navegacion_de_modulos_apunta_a_paginas_existentes(), test_nombres_de_pagina_sin_acentos_ni_espacios()

### Community 70 - "paso-a-paso.js"
Cohesion: 0.28
Nodes (15): asegurarPanel(), crear(), criterio(), dibujarLinea(), dibujarPaso(), esComplejo(), ir(), limpiar() (+7 more)

### Community 75 - "regresion_lineal.py"
Cohesion: 0.20
Nodes (6): evaluar_polinomio(), puntos_curva(), armar_grafica(), calcular(), ErrorRegresionLineal, evaluar()

### Community 76 - "fractal_newton.py"
Cohesion: 0.19
Nodes (7): a_arbol(), _decimal(), _en_z(), ErrorFractal, preparar(), _raices_polinomio(), test_arbol_json_de_un_polinomio()

### Community 77 - "explicaciones.js"
Cohesion: 0.18
Nodes (5): biseccion(), decisionIntervalo(), factorial(), falsaPosicion(), taylor()

### Community 78 - "panel-errores.js"
Cohesion: 0.48
Nodes (12): asegurarPanel(), crear(), edo(), encabezado(), estadoCargando(), estadoError(), graficaLog(), integral() (+4 more)

### Community 79 - "newton_raphson.py"
Cohesion: 0.36
Nodes (3): calcular(), calcular_newton_raphson(), ErrorNewtonRaphson

### Community 80 - "_raiz_cerrada"
Cohesion: 0.25
Nodes (6): _cerca(), con_limite(), simbolica(), _raiz_cerrada(), buscar(), resolver()

### Community 81 - "ErrorAproximacion"
Cohesion: 0.33
Nodes (3): ErrorAproximacion, validar_grado(), _ln_positivo()

## Knowledge Gaps
- **15 isolated node(s):** `Flask-Cors >=4.0,<5.0`, `gunicorn >=21.2,<24.0`, `sympy >=1.12,<2.0`, `Módulo 04 Extrapolación (sin métodos)`, `Árbol binario de subdivisiones` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 517 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CuadraturaAdaptable.html (Cuadratura adaptativa)` connect `api.js` to `Libreria Cytoscape (vendor)`, `layout-metodo.js`, `Interpolacion: paginas y tablas`, `UI cuadratura adaptable`?**
  _High betweenness centrality (0.151) - this node is a cross-community bridge._
- **Are the 39 inferred relationships involving `ErrorFuncion` (e.g. with `calcular()` and `comparar()`) actually correct?**
  _`ErrorFuncion` has 39 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Flask-Cors >=4.0,<5.0`, `gunicorn >=21.2,<24.0`, `sympy >=1.12,<2.0` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Libreria Cytoscape (vendor)` be split into smaller, more focused modules?**
  _Cohesion score 0.05067920585161965 - nodes in this community are weakly interconnected._
- **Why does `ErrorFuncion` connect `Backend metodo de Taylor` to `richardson.py`, `Backend derivacion numerica`, `Muller y deflacion`, `Interpolacion de Lagrange`, `Spline cubico`, `pytest`, `Backend EDO de orden n`, `Backend Runge-Kutta`, `integracion_multiple.py`, `leer_numero`, `trapecio_simpsons.py`, `hermite.py`, `comparativa_raices.py`, `calcular`, `sympy`, `parser_funciones.py`, `cuadratura_gaussiana.py`, `crear_funcion`, `flask`, `error`, `euler.py`, `fractal_newton.py`, `newton_raphson.py`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Should `richardson.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07330827067669173 - nodes in this community are weakly interconnected._
- **Why does `leer_numero()` connect `comparativa_raices.py` to `richardson.py`, `Backend derivacion numerica`, `Muller y deflacion`, `Interpolacion de Lagrange`, `Spline cubico`, `Backend EDO de orden n`, `Backend Runge-Kutta`, `integracion_multiple.py`, `Backend metodo de Taylor`, `grafica.py`, `leer_numero`, `trapecio_simpsons.py`, `hermite.py`, `calcular`, `parser_funciones.py`, `cuadratura_gaussiana.py`, `flask`, `error`, `euler.py`, `newton_raphson.py`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._