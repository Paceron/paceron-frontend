# Visor + acciones de foto — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tocar un avatar abre un visor con la foto en grande y acciones según de quién es la foto (editable → Cambiar/Quitar; ajena → solo ver), en un solo componente.

**Architecture:** Un helper puro decide qué hace el tap (`view-editable`/`view-readonly`/`none`) según `editable`/`viewable`/`hasPhoto`. `AvatarPicker` usa ese helper y, cuando corresponde, monta un `PhotoViewerModal` nuevo (lightbox presentacional). Los call-sites editables lo heredan sin cambios; los solo-lectura hacen opt-in con `viewable` solo donde el tap está libre.

**Tech Stack:** React Native + RN Web, NativeWind, `expo-image`, `Modal` de RN, `react-native-reanimated` (`useReducedMotion`). Sin dependencias nuevas.

**Spec:** `docs/superpowers/specs/2026-11-28-profile-photo-viewer-design.md`

## Global Constraints

- Todo elemento visual lleva `nativeID` **y** `testID` kebab-case únicos (regla ESLint `local/require-native-id`).
- El `Modal` del visor tiene un descendiente con `nativeID` terminado en `-backdrop` que tiene `onPress` (regla `local/require-modal-backdrop-close`).
- Nada fuera de `forms/fields.jsx`/`responsive-select-field.jsx` importa `SelectField`/`PickerField` (no aplica acá, no se usan selects).
- Sin tests de render de componentes (convención): solo se testea lógica pura en `__tests__/`.
- Theming claro/oscuro inline con `dark:`. Responsive sin clases `sm:`/`md:`/`lg:`.
- La animación del visor respeta reduced-motion (patrón `components/shared/skeleton.jsx`).
- `npm test` y `npm run lint` en verde antes de considerar hecho.

## Review Focus

- **Imagen que falla al cargar dentro del visor** (404 del bucket, conocido): debe caer a un placeholder/estado vacío, no mostrar imagen rota ni romper — Task 2 lo maneja con `onError`, verificación manual.
- **Editable sin foto**: tocar abre el visor con placeholder y la acción “Cambiar foto”; no dispara el picker directo — cubierto por el test de Task 1.
- **Solo-lectura `viewable` sin foto**: no-op, no abre visor vacío — cubierto por el test de Task 1.
- **`onRemove` ausente en un call-site editable** (ej. register): el visor no muestra "Quitar" — Task 2 lo gatea por prop, verificación manual.
- **Avatar `viewable` dentro de otro `Modal`** (stacking, ej. participante en sesión en vivo): comportamiento nativo distinto — Task 4, verificación en device.

---

### Task 1: Helper puro de decisión de tap

**Files:**
- Create: `utils/avatar-tap.js`
- Test: `__tests__/avatar-tap.test.js`

**Interfaces:**
- Produces: `resolveAvatarTap({ editable, viewable, hasPhoto }) -> 'view-editable' | 'view-readonly' | 'none'`

- [ ] **Step 1: Escribir el test que falla** — `__tests__/avatar-tap.test.js`, un caso por fila de la tabla del spec:

```js
import { resolveAvatarTap } from '../utils/avatar-tap.js';

test('editable con foto -> visor editable', () => {
  expect(resolveAvatarTap({ editable: true, viewable: false, hasPhoto: true })).toBe('view-editable');
});
test('editable sin foto -> visor editable (cambiar desde el visor)', () => {
  expect(resolveAvatarTap({ editable: true, viewable: false, hasPhoto: false })).toBe('view-editable');
});
test('solo lectura viewable con foto -> visor solo lectura', () => {
  expect(resolveAvatarTap({ editable: false, viewable: true, hasPhoto: true })).toBe('view-readonly');
});
test('solo lectura viewable sin foto -> nada', () => {
  expect(resolveAvatarTap({ editable: false, viewable: true, hasPhoto: false })).toBe('none');
});
test('solo lectura sin viewable -> nada (el padre maneja el tap)', () => {
  expect(resolveAvatarTap({ editable: false, viewable: false, hasPhoto: true })).toBe('none');
});
```

- [ ] **Step 2: Correr y verificar que falla** — `npx jest avatar-tap` → FAIL ("resolveAvatarTap is not a function").
- [ ] **Step 3: Implementar `resolveAvatarTap({ editable, viewable, hasPhoto })` en `utils/avatar-tap.js`** — `editable` siempre devuelve `'view-editable'` (con o sin foto; el picker se elige desde “Cambiar foto” dentro del visor), `viewable` con foto devuelve `'view-readonly'`, el resto `'none'`.
- [ ] **Step 4: Correr y verificar que pasa** — `npx jest avatar-tap` → PASS (5/5).
- [ ] **Step 5: Commit** — `git add utils/avatar-tap.js __tests__/avatar-tap.test.js && git commit -m "feat(avatar): resolve tap action by ownership and photo presence"`

---

### Task 2: `PhotoViewerModal` (lightbox presentacional)

**Files:**
- Create: `components/shared/photo-viewer-modal.jsx`

**Interfaces:**
- Consumes: nada de tasks previas.
- Produces: `PhotoViewerModal({ visible, onClose, uri, editable, onChange, onRemove, title, idPrefix, accessibilityLabel })` — componente.

- [ ] **Step 1: Implementar el componente en `components/shared/photo-viewer-modal.jsx`** con esta estructura (mirror de un modal existente del repo para backdrop-close y de `skeleton.jsx` para reduced-motion):
  - `Modal` `transparent`, `animationType={reducedMotion ? 'none' : 'fade'}` (`useReducedMotion` de reanimated), `onRequestClose={onClose}`, `nativeID="${idPrefix}"`.
  - Backdrop `Pressable` `nativeID="${idPrefix}-backdrop"` con `onPress={onClose}`, `className="absolute inset-0 bg-black/70"`.
  - Card `Pressable` no-op (`onPress={() => {}}`) `nativeID="${idPrefix}-card"`, centrado, acotado (`max-w` razonable para que en web ancha no ocupe todo; la imagen entra completa).
  - `Image` de `expo-image`, `contentFit="contain"`, con `onError` que setea un estado de fallo y muestra un placeholder (ícono `image-off`) en vez de imagen rota (Review Focus #1).
  - Si `editable`: fila de acciones — `[Cambiar foto]` (`onPress` cierra el visor y llama `onChange`), y `[Quitar]` solo si `onRemove` viene y hay `uri` (`onPress={onRemove}`). Botón `[Cerrar]` explícito siempre (`onPress={onClose}`).
  - `nativeID`/`testID` en todos los elementos; clases `dark:`.
- [ ] **Step 2: Verificar lint** — `npm run lint` → 0 errores (las reglas `require-native-id` y `require-modal-backdrop-close` cubren la estructura del modal).
- [ ] **Step 3: Commit** — `git add components/shared/photo-viewer-modal.jsx && git commit -m "feat(shared): add photo viewer modal with ownership-gated actions"`

---

### Task 3: Extender `AvatarPicker` para usar el helper y montar el visor

**Files:**
- Modify: `components/shared/avatar-picker.jsx`

**Interfaces:**
- Consumes: `resolveAvatarTap` (Task 1), `PhotoViewerModal` (Task 2).
- Produces: `AvatarPicker` suma el prop `viewable = false` (resto de la firma intacta).

- [ ] **Step 1: Modificar `components/shared/avatar-picker.jsx`:**
  - Sumar `viewable = false` a los props.
  - `const hasPhoto = Boolean(uri) && !imageFailed;` (ya existe como `showImage`).
  - Estado `const [viewerVisible, setViewerVisible] = useState(false);`.
  - `onPress` del avatar: `switch (resolveAvatarTap({ editable, viewable, hasPhoto }))` → `'view-editable'`/`'view-readonly'`: `setViewerVisible(true)`; `'none'`: nada.
  - `disabled = loading || (!editable && !viewable)` (así el solo-lectura sin `viewable` sigue cediendo el tap al padre, como hoy).
  - Montar `<PhotoViewerModal visible={viewerVisible} onClose={() => setViewerVisible(false)} uri={uri} editable={editable} onChange={onPick} onRemove={onRemove} idPrefix={`${idPrefix}-viewer`} accessibilityLabel={accessibilityLabel} />`.
  - **Sacar el badge inline de basurero** (`${idPrefix}-remove-button`); **conservar** el badge de lápiz (`${idPrefix}-edit-badge`).
- [ ] **Step 2: Verificar lint** — `npm run lint` → 0 errores.
- [ ] **Step 3: Verificar que el test de Task 1 sigue verde y nada se rompió** — `npm test` → suites en verde.
- [ ] **Step 4: Commit** — `git add components/shared/avatar-picker.jsx && git commit -m "feat(avatar): open photo viewer on tap, drop inline remove badge"`

---

### Task 4: Opt-in `viewable` en los call-sites solo-lectura de identidad

**Files:**
- Modify: los call-sites de `AvatarPicker` solo-lectura donde el tap del avatar está **libre** (criterio del spec). Candidatos: `components/team/team-detail-screen.jsx` (roster), `components/team/leaderboard-tab.jsx`, `components/session-runtime/participant-avatar.jsx`, `components/achievements/trophy-case-tab.jsx`, `components/team/team-search-screen.jsx`, `components/team/teams-list-screen.jsx`.

**Interfaces:**
- Consumes: `AvatarPicker` con `viewable` (Task 3).

- [ ] **Step 1: Por cada candidato, verificar que el avatar NO esté dentro de un `Pressable` padre que ya maneje el tap** (abrir menú de fila, navegar). Donde el tap esté libre, pasar `viewable` al `AvatarPicker`. Donde esté ocupado (como header/drawer), **no** tocarlo y anotarlo.
- [ ] **Step 2: Verificar lint** — `npm run lint` → 0 errores.
- [ ] **Step 3: Commit** — `git add -A && git commit -m "feat(avatar): enable photo viewer on read-only identity avatars"`

---

### Task 5: Verificación final + guion de prueba manual

**Files:** ninguno (verificación).

- [ ] **Step 1: Suite + lint** — `npm test` (incluye `avatar-tap`) y `npm run lint`, los dos en verde.
- [ ] **Step 2: Entregar al usuario un guion de prueba manual** (el preview no corre desde el worktree — `.claude/launch.json` vive en el checkout principal): (a) Mi perfil → tocar mi foto → visor con `[Cambiar][Quitar][Cerrar]`; sin foto → visor con placeholder y “Cambiar foto”. (b) Ícono de equipo que administro → ídem. (c) Avatar ajeno en roster/leaderboard con `viewable` → visor solo lectura. (d) Header (web) y drawer (mobile) → siguen abriendo su menú, NO el visor. (e) Foto que falla a cargar → placeholder en el visor, no imagen rota. (f) Dark mode y un viewport angosto.
