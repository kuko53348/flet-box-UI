---
name: reusable-project-components
description: How composite components are stored, reused on screens, and exported
metadata:
  type: project
priority: high
---

# Reusable project components

Marketplace components that are added to a project become project-owned
definitions. A definition is stored once in `project.components`; a screen
canvas stores an instance with `componentId` and optional `componentProps`.
This keeps the component reusable across screens instead of copying its widget
tree each time.

The widget drawer's **Mis componentes** gallery lists the project's definitions
and inserts a reference into the active screen. Instance-level values such as
text, title, label, placeholder, image source and alt text can be overridden
without changing the shared definition.

The preview resolves component references from project data. Project
serialization and server persistence must retain both definitions and instance
references. Export emits component factories under `src/components/reusable/`
and screens import those factories, so the generated app shares the same module
wherever a component is used.

When changing this flow, keep ids stable, validate that every instance points
to an existing definition, and flush the active canvas to project state before
serializing or exporting. Never flatten reusable instances into copied trees at
export time.
