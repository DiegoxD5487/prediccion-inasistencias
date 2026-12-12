# Hospital Aurora · Privacidad y uso del puntaje en el EFT

Durante la defensa EV3, el docente señaló dos problemas concretos. El nombre junto al porcentaje podía llevar al personal a interpretar una predicción a partir de experiencias previas, y la ficha ofrecía poco espacio para decidir el siguiente paso. El riesgo R9 forma parte de la [matriz del proyecto](T01-documento.md).

| Decisión | Versión EV3 | Revisión EFT |
| --- | --- | --- |
| Priorizar una cita | Nombre y riesgo compartían la agenda | La sesión abre por ID. La ficha conserva la hora, la edad, la estimación y la gestión en ambas vistas. |
| Contactar | Los flujos de gestión mostraban el nombre | La ficha y Twilio permiten consultar el teléfono ficticio de una sola cita con autorización. El SMS continúa siendo una simulación local. |
| Consultar identidades | La agenda nominal estaba abierta | El permiso individual de dirección o jefatura habilita la vista nominal. La aplicación permite salir inmediatamente y bloquea por inactividad. |
| Leer la ficha | Panel estrecho junto a la tabla | Panel destacado y persistente durante el desplazamiento en escritorio, con disposición adaptada a pantallas pequeñas. |
| Interpretar el riesgo | La demo ofrecía explicaciones y escenarios | El aviso ético acompaña la decisión. Se mantienen la explicación, los escenarios y la supervisión humana. |

## Requisitos y criterios de aceptación

| ID | Condición observable |
| --- | --- |
| RF1 | Al abrir o recargar, la agenda, las opciones de selección, el gráfico, la explicación, los diálogos y la bitácora usan identificadores durante la priorización. La búsqueda operativa admite el ID. |
| RF2 | Un operador habilitado puede consultar el dato de contacto ficticio de la cita elegida. Consultar otra cita requiere una nueva acción explícita. |
| RF3 | Un código incorrecto o una cuenta sin autorización mantiene la vista operativa. La dirección o jefatura habilitada puede entrar, consultar el registro y salir. El rol clínico u operativo por sí solo carece de privilegio administrativo. |
| RF4 | El equipo puede simular SMS y reintentos, registrar contacto y seguimiento, explicar el puntaje y explorar escenarios. La agenda conserva la cita con independencia de su riesgo. |
| RNF1 | La ficha aprovecha aproximadamente el 35–40 % del área de trabajo cuando cabe junto a la tabla. En pantallas estrechas el contenido se reorganiza. Los controles tienen foco visible, nombres accesibles y acceso por teclado. |
| RNF2 | La vista nominal caduca por inactividad. La sesión arranca en modo operativo aunque el navegador conserve gestiones previas. Las credenciales de demostración son públicas y ficticias. |
| RNF3 | Las predicciones de los doce casos y del escenario de referencia deben coincidir con EV3. El prototipo debe funcionar sin red. |

## Condiciones para tratar datos reales

El HTML autónomo distribuye los datos ficticios y el código al navegador. Quien inspeccione el archivo puede leerlos y quien controle el navegador puede modificar su almacenamiento y los registros locales. El bloqueo visual sirve para ensayar el flujo de trabajo.

Para producción, el hospital tendría que implementar:

- **Identidad y permisos.** Identificar a cada funcionario mediante el proveedor institucional, con autenticación multifactor para acceso privilegiado. Asignar y revocar por separado los permisos de priorizar, consultar un destino y abrir la agenda nominal. Revisar periódicamente la lista de jefaturas autorizadas.
- **Separación de datos en el servidor.** Entregar a la agenda operativa una respuesta con ID, hora, puntaje y estado. El servidor debe verificar rol, unidad, cita autorizada y finalidad en cada consulta de contacto. La respuesta devuelve únicamente el canal necesario. La consulta nominal requiere su propio permiso.
- **Sesiones y persistencia.** Aplicar expiración e invalidación de sesiones en servidor, revocación inmediata, cifrado en tránsito y en reposo, limitación de intentos y protección de dispositivos compartidos. Evitar persistir identidad, teléfonos, notas clínicas o credenciales en el almacenamiento local del equipo.
- **Auditoría.** Registrar actor, acción, resultado, hora y cita cuando proceda en un servicio protegido contra alteraciones. Limitar lectura y retención, revisar consultas anómalas y excluir códigos de acceso y contenido de mensajes de los registros.
- **Contacto y supervisión.** Verificar permisos y vigencia del destino, gestionar preferencias de comunicación y mantener las credenciales del proveedor SMS en servidor. La decisión de apoyo corresponde al equipo. El puntaje no debe activar cancelaciones, rechazos ni reasignaciones automáticas.

## Cómo evaluar si cambia la decisión humana

Las pruebas funcionales verifican qué información se muestra y quién puede solicitarla dentro del simulacro. Para medir el efecto sobre el sesgo de confirmación hace falta una comparación con usuarios.

Proponemos que personal de coordinación priorice citas **ficticias** con igual puntaje, horario y capacidad de contacto. Preparar conjuntos equivalentes y alternar, en orden contrabalanceado, una agenda nominal y una agenda por ID. Introducir un antecedente ficticio de familiaridad en algunos casos y mantenerlo equilibrado entre condiciones. Evitar que una persona vea el mismo caso dos veces.

Antes de la prueba, acordar qué diferencia sería relevante. Comparar la frecuencia de priorización y las justificaciones para casos equivalentes con y sin familiaridad, además del tiempo por decisión, errores de contacto y comprensión del porcentaje. Registrar la incertidumbre y diferencias entre usuarios. El reconocimiento indirecto, la memoria y la confianza excesiva en el puntaje siguen siendo posibles en ambas vistas. La efectividad de la mitigación queda pendiente de este estudio.

## Respaldo y evidencias

El respaldo reproducible de EV3 corresponde al commit `007b6745a7fd195e1e0396652bef980f1e28376b`. Desde la raíz se puede extraer una copia histórica sin cambiar de rama:

```sh
git archive --format=zip --output=../Hospital_Aurora_EV3.zip 007b6745a7fd195e1e0396652bef980f1e28376b index.html index_prototipo.html
```

La huella SHA-256 del HTML funcional EV3 es `3c2e5834730af8e9a4399d709371f1f98cd258684e2901f0f201b671adf6f810`. La entrada actual está en la [guía de la demo](README-de-demo.md). [Prueba funcional del EFT](evidencias/verificacion_prototipo_eft.json) · [Verificador reproducible](evidencias/verificar_prototipo_eft.mjs)
