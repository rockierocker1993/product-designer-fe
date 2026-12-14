# Project Architecture & Development Guide

## 1. Overview

This project is built using React.js and Vite, following a feature-based architecture designed for maintainability, scalability, readability, and reliability.

The architecture prioritizes:

- Separation of concerns.
- Single Responsibility Principle (SRP).
- Reusable components and business logic.
- Low coupling and high cohesion.
- Predictable state management.
- Consistent naming conventions.
- Centralized configuration.
- Testable and maintainable code.
- Minimal code duplication.
- Clear dependency boundaries.

### Core Principles

| Principle | Description |
|---|---|
| DRY | Avoid duplicate implementations. |
| KISS | Prefer simple and understandable solutions. |
| SOLID | Apply relevant object-oriented design principles. |
| SRP | Each module should have one clear responsibility. |
| Composition | Prefer component composition over unnecessary inheritance. |
| Separation of Concerns | Keep UI, business logic, API, and state management separate. |
| Explicit Dependencies | Avoid hidden dependencies and unnecessary global state. |
| YAGNI | Do not introduce abstractions without a real requirement. |

---

## 2. Technology Stack

The project uses the following architectural layers:

- React.js – UI framework.
- Vite – Development server and build tool.
- JavaScript or TypeScript – Application logic.
- Redux Toolkit – Global state management when required.
- React Hooks – Component lifecycle and local state.
- CSS Modules or organized global CSS – Styling.
- Axios or Fetch API – HTTP communication.
- Vitest – Unit and integration testing.
- ESLint – Code quality and consistency.

Use the existing dependencies whenever possible. Do not introduce additional libraries without a clear technical justification.

---

## 3. Recommended Project Structure

Use a feature-based architecture.

```text
src/
├── app/
│   ├── App.jsx
│   ├── main.jsx
│   ├── routes/
│   │   └── AppRoutes.jsx
│   ├── providers/
│   │   └── AppProviders.jsx
│   └── store/
│       ├── index.js
│       └── rootReducer.js
│
├── assets/
│   ├── images/
│   ├── icons/
│   ├── fonts/
│   └── styles/
│       ├── globals.css
│       ├── variables.css
│       ├── reset.css
│       └── typography.css
│
├── components/
│   ├── ui/
│   │   ├── Button/
│   │   │   ├── Button.jsx
│   │   │   ├── Button.module.css
│   │   │   └── index.js
│   │   ├── Input/
│   │   ├── Modal/
│   │   ├── Dropdown/
│   │   └── Tooltip/
│   │
│   └── layout/
│       ├── AppLayout/
│       ├── Header/
│       └── Sidebar/
│
├── features/
│   ├── canvas/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── store/
│   │   └── index.js
│   │
│   ├── design/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── store/
│   │   └── index.js
│   │
│   ├── layers/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── store/
│   │
│   ├── products/
│   ├── images/
│   ├── fonts/
│   └── export/
│
├── services/
│   ├── api/
│   │   ├── apiClient.js
│   │   ├── apiEndpoints.js
│   │   └── interceptors/
│   └── storage/
│
├── hooks/
│   ├── useDebounce.js
│   └── useClickOutside.js
│
├── utils/
│   ├── formatters/
│   ├── validators/
│   └── helpers/
│
├── constants/
│   ├── appConstants.js
│   └── storageKeys.js
│
├── config/
│   ├── appConfig.js
│   └── environment.js
│
└── test/
    ├── setup.js
    ├── mocks/
    └── helpers/
```

### Folder Responsibilities

| Folder | Responsibility |
|---|---|
| `app/` | Application initialization, routing, providers, and store setup. |
| `assets/` | Static assets and global styles. |
| `components/ui/` | Generic reusable UI components. |
| `components/layout/` | Shared application layouts. |
| `features/` | Domain-specific functionality. |
| `services/` | External integrations and infrastructure services. |
| `hooks/` | Generic reusable React hooks. |
| `utils/` | Pure reusable utility functions. |
| `constants/` | Shared application constants. |
| `config/` | Environment and application configuration. |
| `test/` | Shared testing infrastructure. |

### Feature Organization

Each feature should encapsulate its own implementation.

Example:

```text
features/canvas/
├── components/
│   ├── CanvasEditor.jsx
│   ├── CanvasToolbar.jsx
│   └── CanvasViewport.jsx
│
├── hooks/
│   ├── useCanvas.js
│   └── useCanvasEvents.js
│
├── controllers/
│   ├── canvasController.js
│   └── canvasSelectionController.js
│
├── services/
│   ├── canvasFactory.js
│   └── canvasExportService.js
│
├── models/
│   ├── canvasObjectModel.js
│   └── canvasConfig.js
│
├── utils/
│   ├── canvasCoordinates.js
│   └── canvasTransform.js
│
├── constants/
│   └── canvasConstants.js
│
├── store/
│   ├── canvasSlice.js
│   └── canvasSelectors.js
│
└── index.js
```

Do not create folders containing only one unnecessary file. Create abstractions based on actual domain complexity.

---

## 4. Architecture Flowchart

### Application Initialization

```mermaid
flowchart TD
    A[Browser] --> B[index.html]
    B --> C[main.jsx]
    C --> D[AppProviders]
    D --> E[Redux Store]
    D --> F[Router]
    F --> G[App Layout]
    G --> H[Feature Modules]
    H --> I[Feature Components]
    H --> J[Feature Hooks]
    H --> K[Feature Services]
    K --> L[API Client]
    L --> M[Backend API]
```

### Feature Architecture

```mermaid
flowchart TD
    A[User Interaction] --> B[React Component]
    B --> C[Custom Hook]
    C --> D{Operation Type}
    D -->|UI State| E[Local React State]
    D -->|Global State| F[Redux Action]
    D -->|Business Operation| G[Feature Service]
    G --> H[API Client]
    H --> I[Backend]
    I --> H
    H --> G
    G --> J[Result]
    J --> F
    J --> C
    F --> K[Selectors]
    K --> B
    E --> B
```

### Data Flow Principles

1. Components should focus on rendering and user interaction.
2. Hooks should encapsulate reusable component behavior.
3. Services should handle business operations and external communication.
4. Redux should manage shared application state.
5. Selectors should provide derived state.
6. Utility functions should remain independent and preferably pure.
7. API communication should go through a centralized API client.

---

## 5. Naming Conventions

Consistency is mandatory throughout the project.

### File and Folder Naming

| Type | Convention | Example |
|---|---|---|
| React Component | PascalCase | `CanvasEditor.jsx` |
| Component Folder | kebab-case | `canvas-editor/` |
| Custom Hook | camelCase with use prefix | `useCanvas.js` |
| Service | camelCase | `canvasExportService.js` |
| Controller | camelCase | `canvasController.js` |
| Utility | camelCase | `canvasCoordinates.js` |
| Redux Slice | camelCase | `canvasSlice.js` |
| Selector | camelCase | `canvasSelectors.js` |
| Constants | camelCase | `canvasConstants.js` |
| CSS Module | ComponentName.module.css | `CanvasEditor.module.css` |
| Test | ComponentName.test.jsx | `CanvasEditor.test.jsx` |

### Function Naming

Use descriptive verbs.

Good:

```javascript
createCanvas()
initializeCanvas()
updateCanvasDimensions()
calculatePrintResolution()
exportDesignAsPng()
getSelectedCanvasObject()
validatePrintArea()
```

Avoid:

```javascript
doCanvas()
handleData()
process()
run()
execute()
getData()
```

Use `handle` for UI event handlers:

```javascript
const handleSaveClick = () => {};
const handleCanvasMouseDown = () => {};
```

Use `on` for callback props:

```javascript
function CanvasToolbar({ onSave, onExport }) {}
```

### Variable Naming

Use meaningful names.

```javascript
const canvasWidth = 1200;
const printAreaWidthCm = 30;
const selectedObject = canvas.getActiveObject();
const isCanvasReady = true;
```

Boolean variables should use meaningful prefixes:

- `is`
- `has`
- `can`
- `should`

Avoid ambiguous abbreviations unless they are established domain terminology.

---

## 6. React Component Guidelines

### Single Responsibility

A component should have a clear responsibility.

Avoid large components that contain:

- API requests.
- Complex business logic.
- Canvas initialization.
- State synchronization.
- Event management.
- Multiple unrelated UI sections.

Extract these responsibilities into hooks, services, or smaller components.

### Component Example

```jsx
import styles from './CanvasToolbar.module.css';

export function CanvasToolbar({
    onSave,
    onExport,
    isSaving,
}) {
    return (
        <div className={styles.toolbar}>
            <button
                type="button"
                onClick={onSave}
                disabled={isSaving}
            >
                Save
            </button>

            <button
                type="button"
                onClick={onExport}
            >
                Export
            </button>
        </div>
    );
}
```

### Component Rules

- Prefer functional components.
- Use named exports by default.
- Keep JSX readable.
- Avoid deeply nested conditional rendering.
- Avoid unnecessary prop drilling.
- Use composition where appropriate.
- Avoid components with too many responsibilities.
- Do not create generic components that are only used once without a clear reuse requirement.

---

## 7. Custom Hooks Guidelines

Custom hooks should encapsulate reusable React behavior.

Example:

```javascript
import { useEffect, useState } from 'react';

export function useDebounce(value, delay = 300) {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => clearTimeout(timeoutId);
    }, [value, delay]);

    return debouncedValue;
}
```

Rules:

- Hook names must start with `use`.
- Hooks must follow React Rules of Hooks.
- Avoid putting unrelated business operations inside one hook.
- Clean up subscriptions and event listeners.
- Avoid unnecessary `useMemo` and `useCallback`.
- Do not use hooks to hide complex business logic that belongs in services.

---

## 8. CSS Architecture

Use CSS Modules for component-specific styling.

Global styles should only contain application-wide rules.

### CSS Structure

```text
assets/styles/
├── reset.css
├── variables.css
├── typography.css
├── globals.css
└── utilities.css
```

Component styles should be colocated:

```text
CanvasEditor/
├── CanvasEditor.jsx
└── CanvasEditor.module.css
```

### CSS Naming

Use descriptive class names.

```css
.canvasEditor {}
.canvasEditor__toolbar {}
.canvasEditor__viewport {}
.canvasEditor__sidebar {}
```

For CSS Modules, prefer simple local class names:

```css
.container {}
.toolbar {}
.viewport {}
.sidebar {}
```

### CSS Rules

- Avoid unnecessary global selectors.
- Avoid inline styles for static presentation.
- Avoid duplicate CSS declarations.
- Avoid `!important` unless there is a documented reason.
- Use CSS variables for shared design tokens.
- Use consistent spacing, typography, and color tokens.
- Remove unused styles.
- Avoid excessive selector nesting.
- Keep responsive behavior close to the component styles.

Example:

```css
:root {
    --color-primary: #084d42;
    --color-background: #ffffff;
    --color-surface: #f5f7f6;
    --color-text: #202b28;
    --color-border: #e3e9e6;

    --spacing-xs: 4px;
    --spacing-sm: 8px;
    --spacing-md: 16px;
    --spacing-lg: 24px;
    --spacing-xl: 32px;

    --radius-sm: 4px;
    --radius-md: 8px;
    --radius-lg: 12px;
}
```

---

## 9. State Management

Use the simplest state management solution that satisfies the requirement.

### State Selection

| Requirement | Recommended Solution |
|---|---|
| Temporary UI state | `useState` |
| Complex local state transitions | `useReducer` |
| Shared application state | Redux Toolkit |
| Server state | Existing API/query layer or dedicated server-state solution |
| Derived state | Selectors or computed values |
| Persistent preferences | Dedicated storage service |

### Redux Guidelines

- Use Redux Toolkit slices.
- Keep reducers predictable.
- Use selectors for derived state.
- Avoid duplicating data across slices.
- Do not store functions, class instances, DOM elements, or Fabric.js instances in Redux.
- Keep state serializable.
- Avoid unnecessary global state.

For Fabric.js, keep canvas instances and object references outside Redux. Store serializable identifiers and application-level design data instead.

---

## 10. Service and API Architecture

All API communication should use a centralized client.

Example:

```javascript
// services/api/apiClient.js

import axios from 'axios';

export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});
```

Feature-specific API services should be organized by domain.

```text
features/
└── products/
    └── services/
        ├── productApi.js
        └── productService.js
```

Responsibilities:

- `productApi.js`: HTTP communication.
- `productService.js`: Business operations and transformations.

Avoid direct Axios calls inside UI components.

---

## 11. Error Handling

Use consistent error handling.

Rules:

- Never silently swallow errors.
- Avoid empty catch blocks.
- Provide meaningful error messages.
- Separate user-facing errors from technical logs.
- Handle loading, success, empty, and error states.
- Avoid exposing internal stack traces to users.

Example:

```javascript
export async function fetchProducts() {
    try {
        const response = await apiClient.get('/products');

        return response.data;
    } catch (error) {
        throw new Error(
            'Unable to retrieve products.',
            { cause: error }
        );
    }
}
```

Preserve useful original error information and handle errors at the appropriate application boundary.

---

## 12. Code Complexity Guidelines

Keep functions and components simple.

Recommended guidelines:

| Metric | Target |
|---|---|
| Function length | Prefer under 40 lines |
| Component size | Prefer under 200 lines |
| Nesting depth | Maximum 3–4 levels |
| Function parameters | Prefer 3 or fewer |
| Cyclomatic complexity | Prefer 10 or lower |
| Duplicate logic | Extract when genuinely shared |
| Magic numbers | Move to named constants |
| Deep conditional logic | Simplify or extract |

These are review targets, not absolute limits. Do not split code artificially just to meet line counts.

### Refactoring Priorities

1. Remove duplicate implementations.
2. Extract repeated calculations.
3. Simplify conditional branches.
4. Reduce nested callbacks.
5. Remove unused code.
6. Separate business logic from UI.
7. Reduce unnecessary dependencies.
8. Improve naming and module boundaries.

---

## 13. Testing Strategy

Use Vitest and React Testing Library where appropriate.

Recommended test organization:

```text
features/
└── canvas/
    ├── services/
    │   ├── canvasExportService.js
    │   └── canvasExportService.test.js
    ├── utils/
    │   ├── canvasCoordinates.js
    │   └── canvasCoordinates.test.js
    └── components/
        ├── CanvasEditor.jsx
        └── CanvasEditor.test.jsx
```

Testing priorities:

- Utility functions.
- Business calculations.
- State transitions.
- API services.
- Complex hooks.
- Critical user workflows.
- Export and data transformation logic.

Test actual behavior rather than implementation details.

---

## 14. Import Guidelines

Prefer consistent import paths.

Example:

```javascript
import { CanvasEditor } from '@/features/canvas';
import { Button } from '@/components/ui/Button';
import { useDebounce } from '@/hooks/useDebounce';
```

Rules:

- Use aliases consistently.
- Avoid excessively long relative paths.
- Avoid circular dependencies.
- Avoid importing internal files from unrelated features.
- Expose public feature APIs through `index.js` when useful.
- Do not create barrel files that introduce circular dependencies or unnecessarily increase coupling.

---

## 15. Environment Configuration

Use Vite environment variables.

Example:

```text
.env
.env.development
.env.production
.env.example
```

Example:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

Rules:

- Never expose secrets through `VITE_` variables.
- Validate required environment configuration.
- Keep `.env` files out of version control.
- Maintain `.env.example` with safe placeholder values.

---

## 16. Code Quality and Validation

Before merging any refactoring:

```bash
npm run lint
npm run test
npm run build
```

Add or maintain the corresponding scripts in `package.json`.

The refactoring is considered complete only when:

- The application builds successfully.
- Existing workflows still work.
- No unresolved imports remain.
- No unintended circular dependencies exist.
- No duplicated implementation remains without justification.
- Critical tests pass.
- No unused code or dead CSS remains.
- The documentation reflects the actual architecture.

---

## 17. Development Workflow

Every new feature should follow this workflow:

1. Identify the feature domain.
2. Identify existing reusable components and services.
3. Define its responsibility and dependencies.
4. Implement business logic separately from UI.
5. Implement UI components.
6. Add validation and error handling.
7. Add tests.
8. Run lint and build.
9. Update documentation if architecture changes.

---

## 18. Architecture Decision Principles

Before introducing a new abstraction, ask:

- Does this solve an existing problem?
- Is the logic actually shared?
- Will this reduce coupling?
- Does this improve readability?
- Is the abstraction easier to understand than the original implementation?
- Does it introduce unnecessary dependencies?

Prefer straightforward code over excessive abstraction.

---

## 19. Definition of Done

A refactoring task is complete when:

- [ ] Project structure follows the documented architecture.
- [ ] File and folder names follow naming conventions.
- [ ] Functions and components have clear responsibilities.
- [ ] Duplicate logic has been removed.
- [ ] Shared code is reusable where appropriate.
- [ ] CSS is organized and unused styles are removed.
- [ ] API communication is centralized.
- [ ] State management is predictable and serializable.
- [ ] Error handling is consistent.
- [ ] Critical functionality is tested.
- [ ] No broken imports or circular dependencies.
- [ ] Lint passes.
- [ ] Tests pass.
- [ ] Production build succeeds.
- [ ] README.md and HELPME.md are updated.

---

## 20. Maintenance

This document is the architectural reference for the project.

All future development and refactoring should follow these principles.

When the architecture changes, update this documentation to reflect the actual implementation rather than leaving outdated examples.
