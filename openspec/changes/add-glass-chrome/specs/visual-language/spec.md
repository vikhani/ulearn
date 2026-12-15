# Spec Delta

## Purpose

Defines ulearn's material and layering rules: where the translucent glass material may be used, the ambient gradient backdrop behind the content, and the legibility and accessibility constraints on translucent surfaces.

## ADDED Requirements

### Requirement: Glass material reserved for functional chrome

The app SHALL render functional chrome and transient overlays — the top navigation, dialogs, dropdown menus, and toasts — with a translucent glass material, and SHALL render content surfaces (course cards, lesson rows, forms, and progress panels) with opaque backgrounds.

#### Scenario: Navigation uses the glass material

- **WHEN** the application shell renders
- **THEN** the top navigation is displayed with the translucent glass material

#### Scenario: Transient overlays use the glass material

- **WHEN** a dialog, dropdown menu, or toast is shown
- **THEN** it is displayed with the translucent glass material

#### Scenario: Content surfaces stay opaque

- **WHEN** a Course card, Lesson row, form, or progress panel renders
- **THEN** it uses an opaque background and does not use the glass material

### Requirement: Ambient gradient backdrop

The app SHALL render a fixed, low-contrast, accent-tinted gradient behind the content, with a variant for each theme, and the backdrop SHALL NOT scroll with the content.

#### Scenario: Backdrop is present and fixed

- **WHEN** any page is rendered and the user scrolls
- **THEN** an ambient gradient is visible behind the content and stays in place

#### Scenario: Backdrop matches the theme

- **WHEN** the theme is light or dark
- **THEN** the backdrop renders the corresponding variant

### Requirement: Legibility of translucent surfaces

The app SHALL keep text and controls on the glass material legible, providing a contrast ratio of at least 4.5:1 against the material in both light and dark themes, by combining the blur with a semi-opaque tint rather than relying on blur alone.

#### Scenario: Text on the navigation is legible in both themes

- **WHEN** the top navigation renders in the light or dark theme
- **THEN** its labels and controls meet at least a 4.5:1 contrast ratio against the material

#### Scenario: Legibility holds over varying content

- **WHEN** page content of varying color scrolls beneath the navigation
- **THEN** the navigation's labels and controls remain legible

### Requirement: Accessibility and support fallbacks

The app SHALL render opaque in place of the glass material when the user prefers reduced transparency, SHALL strengthen the material's edge and tint when the user prefers increased contrast, and SHALL render usable opaque surfaces when the platform does not support backdrop blur.

#### Scenario: Reduced transparency yields opaque surfaces

- **WHEN** the user has enabled reduced transparency
- **THEN** the navigation and overlays render with opaque backgrounds

#### Scenario: Increased contrast strengthens separation

- **WHEN** the user has enabled increased contrast
- **THEN** the navigation and overlays render with stronger borders and tint

#### Scenario: Unsupported blur falls back to opaque

- **WHEN** the platform does not support backdrop blur
- **THEN** the navigation and overlays render with opaque backgrounds
