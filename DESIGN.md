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
  warning: "#805211"
  error: "#A33232"
typography:
  display:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.035em"
  heading:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Instrument Sans, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Instrument Sans, Arial, sans-serif"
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

El azul tinta (#172A36) identifica la navegación. El fondo gris verdoso (#F1F4F3) aminora la fatiga de una sesión extensa y el blanco separa el documento activo. El verde petróleo (#006B62) indica la acción y el progreso; verde pálido (#DCECE8) identifica selecciones y decisiones confirmadas. Texto principal #182A35, secundario #50646D y divisores #CAD5D5. Ámbar #805211 para delegación o advertencias, rojo #A33232 para errores. El texto y los iconos explican siempre el estado junto al color.

## Typography

Instrument Sans ofrece una voz precisa, legible y cálida en titulares y cuerpo. Carga local con fallback Arial. Titulares 40px escritorio y 30px móvil, 600, interlineado 1.15; títulos 24px/1.25; cuerpo 16px/1.55; etiquetas 14px/1.4. Anchura del texto entre 45 y 70 caracteres según tarea. Los identificadores y datos técnicos pueden utilizar monospace cuando aparezcan en exportaciones.

## Layout

Sistema de ritmo de 4px; separación 8, 16, 24, 32, 48px. Barra lateral de 240px a partir de 1100px, zona de trabajo con ancho máximo de 760px y registro lateral cuando el espacio lo permita. A partir de 768px el registro puede fluir bajo el contenido y la navegación pasa a cabecera. En móvil, una columna, margen 16px, acciones grandes y contenido sin desplazamiento horizontal. La pregunta y su respuesta reciben prioridad; los detalles técnicos se revelan después de aprobar.

## Elevation & Depth

Capas planas mediante fondo, papel y divisores. No hay degradados ni sombras decorativas. Las líneas marcan límites reales de regiones y filas; se evitan contenedores repetidos sin significado.

## Shapes

Radio 6px para controles (facilita identificar superficies interactivas), 8px únicamente si una superficie requiere separación. Iconografía Lucide de trazos uniformes de 1.8px, con texto en acciones importantes; los iconos decorativos se ocultan a tecnologías de asistencia.

## Components

- Navegación con etapas textuales, icono, estado actual y avance real. Los pasos bloqueados se distinguen y explican.
- Entrevista con titular, motivo o contexto, campo de respuesta y alternativas cuando ayudan. Acciones para continuar, delegar y retroceder.
- Registro de decisiones como filas con enunciado, estado y revisión. En móvil se coloca después del formulario.
- Revisión del encargo mediante secciones legibles y edición de decisiones. Aprobación explícita antes de generar la entrega.
- Documentos exportados con lista y previsualización, botones de copiar y descargar, y confirmaciones accesibles.
- Estados de error junto al problema y acción de recuperación. Estado vacío explica cómo iniciar. Carga solo para operaciones realmente asíncronas. Focus de 2px contrastante, objetivos táctiles de al menos 44px.
- Animación breve de 150–200ms para el feedback de controles y cambios de vista. Respeta `prefers-reduced-motion` y evita apariciones ornamentales.

## Do's and Don'ts

- Usa las etapas, decisiones y documentos reales como estructura visual.
- Prioriza la acción actual y la lectura larga. Mantén una jerarquía consistente en escritorio, tablet y móvil.
- Evita mosaicos de tarjetas, sombras gratuitas, degradados y métricas de adorno. Usa iconos con significado y etiquetas comprensibles.
- Comprueba contraste, foco, teclado, errores, vacíos y estados de avance en capturas reales durante cada entrega.
