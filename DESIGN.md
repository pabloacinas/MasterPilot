---
name: MasterPilot
description: De una idea a un plan de desarrollo verificable.
colors:
  shell: "#172A36"
  background: "#F1F4F3"
  paper: "#FFFFFF"
  ink: "#182A35"
  muted: "#50646D"
  line: "#CAD5D5"
  primary: "#006B62"
  primary-deep: "#00544D"
  soft: "#DCECE8"
  rail-accent: "#B4E3D8"
  rail-line: "#52736E"
  rail-muted: "#B5C8CA"
  rail-active: "#30524F"
  control-line: "#728B8B"
  warning: "#805211"
  error: "#A33232"
typography:
  display:
    fontFamily: "Rethink Sans, Arial, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.035em"
  heading:
    fontFamily: "Rethink Sans, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Rethink Sans, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  mobile-display:
    fontFamily: "Rethink Sans, Arial, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.15
  section-title:
    fontFamily: "Rethink Sans, Arial, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.25
  lead:
    fontFamily: "Rethink Sans, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
  compact:
    fontFamily: "Rethink Sans, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "Rethink Sans, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: "6px"
  surface: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "48px"
components:
  primary-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "12px 18px"
---

# Sistema de diseño MasterPilot

## Overview

Dirección visual inicial: un espacio de trabajo para descubrir y fijar decisiones. El foco es una pregunta comprensible e inmediatamente útil. Una columna de decisiones a su lado transforma el avance abstracto en información visible, con relación directa entre la entrevista y el documento final. El carácter de MasterPilot está en esa relación, en su navegación azul tinta y en el verde petróleo usado para avance, selección y aprobación.

El público incluye personas que pueden sentirse inseguras ante términos técnicos. La composición es serena, pragmática y accesible, con lenguaje cotidiano. Las vistas de trabajo permanecen densas solo cuando sus contenidos lo requieren.

Referencias profesionales estudiadas:

- [Typeform](https://www.typeform.com/guides/the-ultimate-guide-for-an-online-form-builder), una pregunta a la vez, avance legible y continuidad móvil.
- [Linear Projects](https://linear.app/changelog/2024-05-02-the-next-generation-of-linear-projects), contexto del objetivo, documentos y decisiones junto a la ejecución.
- [GitHub Spec Kit](https://github.github.com/spec-kit/), claridad del recorrido entre especificación, planificación y tareas. Referencia funcional y documental.

Se combinan estas cualidades para una entrevista y un registro de decisiones propios de MasterPilot. Se descartó la estructura de tablero de métricas y el chat con burbujas apiladas porque hacen más difícil reconocer qué se ha decidido y qué queda por resolver.

## Colors

El azul tinta (#172A36) identifica la navegación. El fondo gris verdoso (#F1F4F3) aminora la fatiga de una sesión extensa y el blanco separa el documento activo. El verde petróleo (#006B62) indica la acción y el progreso; verde pálido (#DCECE8) identifica selecciones y decisiones confirmadas. Texto principal #182A35, secundario #50646D y divisores #CAD5D5. Ámbar #805211 para delegación o advertencias, rojo #A33232 para errores. El texto y los iconos explican siempre el estado junto al color. En navegación oscura, acento #B4E3D8, divisores #52736E, texto secundario #B5C8CA y selección #30524F. El borde interactivo #728B8B mantiene contraste perceptible sobre papel y fondo.

## Typography

Rethink Sans ofrece una voz precisa, legible y cálida en titulares y cuerpo. Carga local con fallback Arial. Titulares 40px escritorio y 30px móvil, 600, interlineado 1.15; títulos 24px/1.25; cuerpo 16px/1.55; introducción 18px; subtítulos 20px; etiquetas 14px/1.4; 12px en etiquetas compactas de navegación móvil. Anchura del texto entre 45 y 70 caracteres según tarea. Los identificadores y datos técnicos pueden utilizar monospace cuando aparezcan en exportaciones.

## Layout

Sistema de ritmo de 4px; separación 8, 16, 24, 32, 48px. Barra lateral de 240px a partir de 1100px, zona de trabajo con ancho máximo de 760px y registro lateral cuando el espacio lo permita. Por debajo de 1100px la navegación pasa a cabecera con etiquetas breves. Por debajo de 860px el registro fluye bajo el contenido y puede desplegarse bajo demanda. En móvil, una columna, margen 16px, acciones grandes y contenido sin desplazamiento horizontal. La pregunta y su respuesta reciben prioridad; los detalles técnicos se revelan después de aprobar.

## Elevation & Depth

Capas planas mediante fondo, papel y divisores. No hay degradados ni sombras decorativas. Las líneas marcan límites reales de regiones y filas; se evitan contenedores repetidos sin significado.

## Shapes

Radio 6px para controles (facilita identificar superficies interactivas), 8px únicamente si una superficie requiere separación. Iconografía Lucide de trazos uniformes de 2px, con texto en acciones importantes; los iconos decorativos se ocultan a tecnologías de asistencia.

## Components

- Navegación con etapas textuales, icono, estado actual y avance real. Los pasos bloqueados se distinguen y explican.
- Entrevista con titular, motivo o contexto, campo de respuesta y alternativas cuando ayudan; si existen alternativas, se revela la respuesta libre bajo demanda. Acciones para continuar, delegar y retroceder.
- Registro de decisiones como filas con enunciado, estado y revisión. En móvil se coloca después del formulario.
- Revisión del encargo mediante secciones legibles y edición de decisiones. Aprobación explícita antes de generar la entrega.
- Documentos exportados con lista y previsualización, botones de copiar y descargar, y confirmaciones accesibles. En móvil estrecho se utiliza un selector nativo para mantener visible la previsualización.
- Estados de error junto al problema y acción de recuperación. Estado vacío explica cómo iniciar. Carga solo para operaciones realmente asíncronas. Focus de 2px contrastante, objetivos táctiles de al menos 44px.
- Animación breve de 150–200ms para el feedback de controles y cambios de vista. Respeta `prefers-reduced-motion` y evita apariciones ornamentales.

## Do's and Don'ts

- Usa las etapas, decisiones y documentos reales como estructura visual.
- Prioriza la acción actual y la lectura larga. Mantén una jerarquía consistente en escritorio, tablet y móvil.
- Evita mosaicos de tarjetas, sombras gratuitas, degradados y métricas de adorno. Usa iconos con significado y etiquetas comprensibles.
- Comprueba contraste, foco, teclado, errores, vacíos y estados de avance en capturas reales durante cada entrega.

## Estado y alcance del sistema visual

Este documento describe los tokens de la interfaz de referencia local, conservada durante Sprint 0. El espacio experimental local incorpora preferencias y tema oscuro; el chat adaptativo se ampliará en los sprints correspondientes. Tailwind se integra con sus capas de tema y utilidades sin aplicar un reset al prototipo existente.

## Estudio conversacional · Fase 1

Modo Operate. Conservar Rethink Sans y los tokens del producto. Cabecera compacta azul tinta con acceso a proyectos y ajustes, hoja central de lectura de 760 px y una pregunta visible por turno. El campo de idea es el punto de entrada. Las opciones se leen como líneas de una conversación con controles de selección, recomendación en verde y consecuencias visibles. El resumen editable y el historial se despliegan dentro del mismo proyecto. Los bocetos son secuencias de pantallas de ejemplo controladas. La entrega destaca el enlace al repositorio y la instrucción inicial. En móvil se apilan las acciones y se mantienen etiquetas y foco visibles.

Referencias funcionales de [Linear](https://linear.app/docs/projects) para la relación entre resumen, documentos e hitos y [Typeform](https://www.typeform.com/) para concentrar la atención en una pregunta.

## Conexiones y asistente experimental local

Dentro del mundo visual existente, las conexiones son una superficie de operación. La selección de proveedor y el estado de GitHub se muestran como filas legibles y formularios claros junto a acciones de edición y prueba. Se distinguen las claves introducidas de la información pública del perfil; los secretos se solicitan en campos de contraseña y nunca se muestran una vez guardados. La autorización de créditos aparece junto a la acción que puede consumirlos. La interfaz de IA muestra el estado, preguntas, conflictos, borrador de requisitos, plan provisional y métricas cuando se conocen. Los flujos de trabajo siguen siendo de una sola columna en móvil, con navegación compacta de IA y ajustes. Las referencias funcionales son las páginas de claves de Google AI Studio, OpenRouter y los ajustes de credenciales de GitHub; se adapta su claridad de estados a la identidad propia de MasterPilot.

## Tema oscuro

El tema oscuro utiliza las mismas proporciones y jerarquías que el tema claro. Fondo #16272F, superficie #223944, texto principal #E8F0EE, texto secundario #B5C8CA, divisor #405B62, acción #B4E3D8, acción hover #91CDBC, superficie de selección #30524F, borde de control #799C9B, advertencia #E2BC73 y error #F7A5A5. La preferencia puede seguir el sistema operativo.
