# Hospital Aurora — Predicción de inasistencias a citas médicas

**Examen Final Transversal de Gestión de Proyectos de Datos (SCY1102)**

Duoc UC, sección 002D, diciembre de 2026.

Si el equipo de coordinación puede contactar a 20 de cada 100 personas, ¿qué citas debería revisar primero? Hospital Aurora es un caso de estudio que combina un modelo LightGBM con una agenda interactiva para priorizar recordatorios. La decisión de contactar queda en manos del personal. El sistema nunca cancela, rechaza ni reasigna citas automáticamente.

## Entrega del examen

| Material | Contenido |
| --- | --- |
| [Informe final en PDF](docs/Informe_EFT_Hospital_Aurora.pdf) y [Word](docs/Informe_EFT_Hospital_Aurora.docx) | Informe ejecutivo de ocho páginas con el alcance, la ejecución del proyecto, la evaluación del modelo, los controles de privacidad, los costos, los riesgos y las conclusiones. |
| [Presentación del EFT](docs/Hospital_Aurora_EFT.pptx) | 15 diapositivas para una exposición de 10 minutos, con capturas de Jira y del sistema. |
| [Agenda interactiva](index_prototipo.html) | Modelo integrado, explicación del riesgo, escenarios hipotéticos y seguimiento de contactos. |
| [Seguimiento en Jira](docs/evidencias/Jira_EFT_2026-12-12.md) y [control de desviaciones](output/pdf/Registro_Control_Desviaciones_Actualizado.pdf) | Avance por tarea, desviación de T06 y T07 y medidas de recuperación. |
| [Requisitos de privacidad](docs/EFT_privacidad_y_validacion.md) y [resultados de las pruebas](docs/evidencias/verificacion_prototipo_eft.json) | Controles de acceso, adaptación de la ficha y verificación de las predicciones. |

## Cómo probar la agenda

1. Descarga el repositorio y abre [index.html](index.html) en un navegador. También puedes descargar y abrir directamente [index_prototipo.html](index_prototipo.html). La agenda funciona sin servidor, conexión ni instalación de Python.
2. Busca **AM-2401**. La ficha de las 08:00 muestra un riesgo estimado del **57,4 %** sin revelar el nombre.
3. En **Ver explicación**, revisa los aportes SHAP y cambia la anticipación a cero días. El modelo estima un **6,6 %** para ese escenario hipotético. Restablece el escenario para volver a la cita original.
4. Usa **Enviar SMS con Twilio**, revisa el mensaje y consulta el comprobante. El número es ficticio y el envío se simula localmente. Puedes registrar el contacto y dejar un seguimiento.

La [guía de uso](docs/README-de-demo.md) explica cómo probar los permisos y los estados de entrega. Usa exclusivamente datos ficticios. El navegador conserva las gestiones en almacenamiento local y los controles de acceso de esta versión son simulados.

## Resultados y límites

La base pública de Brasil de 2016 contiene 110.527 citas. Tras excluir seis registros inconsistentes quedaron 110.521 citas de 62.298 pacientes, con 22.314 inasistencias (20,2 %).

| Indicador | Resultado | Interpretación |
| --- | --- | --- |
| Ausencias en el 20 % de citas con mayor riesgo | 40,28 % | La lista concentra aproximadamente el doble de ausencias que una selección aleatoria del mismo tamaño. |
| Lift del primer 20 % | 2,014 por paciente y 1,888 en la evaluación temporal | Ambas evaluaciones históricas superan la meta de 1,50. Falta validar con datos locales. |
| Pruebas funcionales | 14 de 14 aprobadas | Los 12 puntajes y los 24 escenarios evaluados coincidieron con los valores de referencia. |

El modelo estima el riesgo de una cita. Para conocer el efecto de los recordatorios sobre la asistencia se propone un piloto supervisado con un grupo comparador y el mismo cupo de contactos.

## Gestión del proyecto y mejoras del EFT

El equipo aplicó PMBOK para delimitar la entrega, CRISP-DM para organizar el análisis, DAMA-DMBOK para documentar y validar datos y Kanban para seguir tareas en Jira. Durante las seis jornadas de noviembre, una interrupción retrasó el análisis y el modelo de referencia. El equipo redistribuyó el trabajo y retomó la evaluación el 20 de noviembre.

Al **12 de diciembre de 2026**, Jira registraba **16 de 17 tareas finalizadas (94,1 %)**. La única tarea en curso era la exposición del EFT (T17). Este porcentaje considera tareas con igual peso y excluye las épicas.

La agenda muestra una ficha ampliada y oculta los nombres durante la priorización para mitigar el sesgo de confirmación. La consulta del teléfono se limita a una cita. La vista nominal exige autorización de dirección o jefatura, registra accesos y se bloquea por inactividad. Su efecto sobre las decisiones del personal sigue pendiente de evaluación con usuarios.

El análisis financiero compara **$4.130.230 CLP** para SMS con apoyo puntual y **$4.891.467 CLP** para llamadas manuales durante el primer año, bajo el supuesto de 2.000 contactos. La diferencia es una estimación. Antes de operar se deben cotizar la integración y los reintentos, validar los requisitos con el hospital y aplicar controles de seguridad en servidor.

## Evidencias y documentación técnica

- [Informe general](docs/INFORME_GENERAL_PROYECTO.md) e [informe del modelo](docs/INFORME_MODELO_ML.md). Los registros de noviembre documentan la fase previa al examen.
- [T01. Alcance y riesgos](docs/T01-documento.md), [T02. Indicadores](docs/T02-problema_user_y_kpis.md), [T03. Diccionario](docs/T03-diccionario-datos.md) y [T04. Calidad](docs/T04-calidad-datos.md).
- [Datos](data/), [modelo entrenado](models/mejor_modelo_lgbm.joblib), [hiperparámetros de Optuna](models/mejores_hiperparametros.json) y [métricas](models/metricas.json).
- [Verificación automática del EFT](docs/evidencias/verificar_prototipo_eft.mjs) y [evidencias del proyecto](docs/evidencias/).

## 🔄 Flujo de Trabajo y Pipeline de Datos

Los cinco [notebooks](notebooks/) documentan la preparación, la exploración y la evaluación del modelo.

```mermaid
flowchart TD
    A["Kaggle Raw<br>data/KaggleV2-May-2016.csv<br>(110.527 filas × 14 cols)"] --> B["01_Perfilamiento.ipynb<br>Auditoría de Calidad y Detección de Anomalías"]
    B --> C["02_Preprocesamiento.ipynb<br>Limpieza, WaitingDays, Anonimización"]
    C --> D["Dataset Limpio<br>data/citas_medicas_preprocesadas.csv<br>(110.521 filas × 16 cols)"]
    D --> E["03_EDA.ipynb<br>Análisis Exploratorio y Patrones de Inasistencia"]
    D --> F["04_Baselines.ipynb<br>Dummy Classifier y Regresión Logística"]
    D --> G["05_Modelamiento.ipynb<br>Ingeniería Causal + LightGBM + Optuna"]
    G --> H["Artefacto Serializado<br>models/mejor_modelo_lgbm.joblib"]
    H --> I["Prototipo Interactivo en Navegador<br>index_prototipo.html (Árboles JS + Interfaz)"]
```

### Resumen de Fases Analíticas

* **`notebooks/01_Perfilamiento.ipynb`:** Evaluación de completitud (0 valores nulos, 0 filas duplicadas). Se identificaron una edad negativa, edades extremas de 115 años y cinco citas con fecha de agendamiento posterior a la atención. El notebook 02 excluye la edad negativa y las cinco citas con fechas incoherentes.
* **`notebooks/02_Preprocesamiento.ipynb`:** Normalización temporal, cálculo de días de anticipación (`WaitingDays = AppointmentDay - ScheduledDay`), depuración de registros incoherentes y anonimización de identificadores. Dataset resultante: **110.521 filas y 62.298 pacientes**.
* **`notebooks/03_EDA.ipynb`:** Descubrimiento de correlaciones determinantes:
  - Las citas agendadas para el mismo día (*same-day*) tienen una inasistencia de apenas ~4.6%, mientras que citas con más de 15 días de anticipación superan el 32%.
  - Fuerte reincidencia: pacientes con ausencias pasadas duplican la tasa de inasistencia promedio.
* **`notebooks/04_Baselines.ipynb`:** Modelos de referencia iniciales. Un clasificador *Dummy* obtiene 79.8% de exactitud pero 0% de recall. La regresión logística balanceada alcanza recall de 55.9% con baja precisión (31.6%).
* **`notebooks/05_Modelamiento.ipynb`:** Baseline LightGBM de 17 variables, historial por cita, selección de hiperparámetros, validaciones agrupada y temporal y exportación del modelo final. La búsqueda con Optuna está incluida y se activa de forma opcional.

---

## 🧠 Modelo Predictivo y Resultados

El modelo final es un **`LGBMClassifier`** entrenado con 38 características estructuradas, serializado en [`models/mejor_modelo_lgbm.joblib`](models/mejor_modelo_lgbm.joblib).

### Ingeniería de Características y Prevención de Fuga

El notebook 05 calcula el historial por paciente con las citas disponibles antes del día de atención. El suavizado usa la prevalencia del CSV completo, una limitación de esta versión.

1. **Historial Causal por Paciente (`agregar_historial_causal`):**
   - Mediante búsqueda binaria (`np.searchsorted` con `side='left'`), cada cita solo consulta citas del mismo paciente con fecha de atención estrictamente anterior.
   - `PriorVisits`: Citas previas del paciente.
   - `PriorNoShows`: Inasistencias previas.
   - `PriorNoShowRate`: Tasa histórica con **suavizado bayesiano empírico** ($\alpha = 20.0$), evitando distorsiones en pacientes con pocas atenciones:
     $$\text{PriorNoShowRate} = \frac{\text{PriorNoShows} + \alpha \cdot \text{TasaGlobal}}{\text{PriorVisits} + \alpha}$$
   - `HasHistory`, `DaysSinceLastVisit`, `LastVisitNoShow`.
2. **Variables Temporales y de Espera:** `WaitingDaysLog` ($\ln(1 + \text{WaitingDays})$), `IsSameDay`, `ScheduledHour`, `ScheduledDayOfWeek`, `AppointmentWeek`.
3. **Variables Clínicas y Sociodemográficas:** `AgeGroup`, `IsChild`, `IsSenior`, `ChronicAndSenior` (interacción de edad con comorbilidades), `HasHandcap`.

### Validación Cruzada y Comparativa contra Baseline

La evaluación se realizó mediante **`GroupKFold(5)` agrupado por `PatientId`**, garantizando que los pacientes evaluados en validación nunca formaron parte del entrenamiento.

| Métrica OOF | Baseline formal | Modelo final | Diferencia |
| --- | ---: | ---: | ---: |
| ROC-AUC | 0.7389 | 0.7535 | +0.0146 |
| PR-AUC (precisión promedio) | 0.3841 | 0.4103 | +0.0262 |
| F1 | 0.4499 | 0.4628 | +0.0129 |
| Recall | 0.7602 | 0.7401 | -0.0200 |
| Precisión | 0.3195 | 0.3366 | +0.0171 |
| Lift@20 | 1.9331 | 2.0140 | +0.0809 |
| Recall@20 | 0.3866 | 0.4028 | +0.0162 |

El baseline y el modelo final excluyen `PatientId` de sus entradas y eligen sus propios umbrales F1 sobre predicciones OOF. Para Lift@20 y Recall@20 se ordenan las citas por riesgo y se toman las primeras `round(0.20 × n)`, que aquí son 22.104.

#### Validación Temporal Secundaria (Backtesting `2016-05-25`)
La prueba reserva las citas posteriores al 25 de mayo de 2016.

| Métrica temporal | Baseline formal | Modelo final |
| --- | ---: | ---: |
| ROC-AUC | 0.7184 | 0.7303 |
| PR-AUC (precisión promedio) | 0.3189 | 0.3458 |
| Lift@20 | 1.7798 | 1.8876 |
| Recall@20 | 0.3560 | 0.3775 |

### Umbrales de Decisión Operativos

El modelo ofrece dos puntos de corte calibrados con predicciones fuera de pliegue (OOF):

1. **Umbral F1 Óptimo (`0.2219`):** Maximiza el balance de clasificación ($F_1 = 0.4628$, Recall = 74.01%, Precisión = 33.66%).
2. **Umbral Negocio / KPI M1 (`0.2508`):** Satisface la exigencia de $\text{Recall} \ge 65\%$ (**65.00%**) incrementando la precisión a **35.36%**. Es el umbral recomendado para centros de salud que disponen de capacidad limitada de llamadas telefónicas.

---

## Reproducción del entrenamiento

### Configuración del Entorno de Machine Learning (Python)
Para reentrenar modelos o ejecutar los notebooks analíticos:

```powershell
# Clonar o situarse en la raíz del repositorio
cd prediccion-inasistencias

# Crear y activar entorno virtual con Python 3.12
python -m venv .venv
.venv\Scripts\activate

# Instalar dependencias exactas
pip install -r requirements.txt
```

### Reproducir los datos y el modelo

Ejecutar desde la raíz con Python 3.12. Con el entorno virtual instalado, ejecutar los cuadernos en orden usando la raíz del repositorio como directorio de trabajo.

```powershell
.venv\Scripts\python.exe -c "import nbformat,sys; from nbconvert.preprocessors import ExecutePreprocessor; nb=nbformat.read(sys.argv[1],4); ExecutePreprocessor(timeout=900,kernel_name='python3').preprocess(nb,{'metadata':{'path':'.'}})" notebooks/02_Preprocesamiento.ipynb
.venv\Scripts\python.exe -c "import nbformat,sys; from nbconvert.preprocessors import ExecutePreprocessor; nb=nbformat.read(sys.argv[1],4); ExecutePreprocessor(timeout=900,kernel_name='python3').preprocess(nb,{'metadata':{'path':'.'}})" notebooks/05_Modelamiento.ipynb
```

El cuaderno 02 regenera el CSV limpio. El 05 reutiliza `models/mejores_hiperparametros.json` y exporta el estimador y `models/metricas.json`. La configuración publicada usa 1.050 árboles, 118 hojas, profundidad 12 y tasa de aprendizaje 0.010458503793355878. La opción `EJECUTAR_OPTUNA` permite explorar hasta 40 ensayos con tres pliegues por paciente. Está desactivada en la reproducción.

---

## 👥 Equipo

* **Alfredo Álvarez:** Ingeniería de datos, auditoría de calidad y perfilamiento exploratorio (EDA).
* **Diego Bustamante:** Modelamiento predictivo, optimización de hiperparámetros, validación cruzada y arquitectura de prototipo.
