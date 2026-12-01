# Visor + acciones de foto — `AvatarPicker` extendido

**Fecha:** 2026-11-28
**Rama:** `feature/profile-photo-viewer` (worktree `.worktrees/profile-photo-viewer`, desde `develop`)
**Estado:** diseño para aprobar — nada implementado todavía.

## Intención y por qué

Hoy, en los lugares donde el avatar es editable (mi perfil, ícono de equipo que
administro), gestionar la foto es tocar el avatar y que se abra el selector de
imagen **de una**, sin poder ver primero la foto en grande; los controles son dos
badges minúsculos (lápiz = elegir, basurero = quitar). Y en los lugares donde el
avatar es ajeno (roster, leaderboard, etc.) no hay ninguna forma de verlo más
grande.

Queremos un solo componente que, al tocar el avatar, muestre la foto en grande y
ofrezca las acciones correctas **según de quién es la foto**:
- **Propia / administrada (editable):** ver grande + Cambiar + Quitar.
- **Ajena (solo lectura):** ver grande, nada más.

Es trabajo **aditivo y self-contained** (pocos archivos), a propósito: corre en
paralelo a la sesión de estilos de opencode (`feature/ux-polish-multi-assignment`),
que al momento de escribir esto **no toca** ninguno de los archivos de este
proyecto (verificado: 6 archivos, cero solapamiento).

## Objetivos

- Tocar un avatar con foto abre un **visor** (lightbox) con la imagen en grande.
- El visor muestra acciones **según propiedad**, que el componente ya conoce por
  `editable = Boolean(onPick)`:
  - editable → fila de acciones `[Cambiar foto] [Quitar]` + cerrar.
  - solo lectura → solo cerrar (y cerrar al tocar el backdrop).
- Un mismo componente (`AvatarPicker` extendido) maneja los dos casos; el call-site
  no decide los controles, solo provee `onPick`/`onRemove` (o no).
- El visor en solo lectura es **opt-in** por prop (`viewable`), para no robarle el
  tap a los padres que ya manejan el toque del avatar (header, drawer).

## No-objetivos / anti-objetivos

- **No** zoom con pinch ni paneo en v1 (es una foto de perfil, no un documento).
  Imagen grande centrada que entra en pantalla, y listo. Reconsiderable después.
- **No** tocar el flujo de subida/borrado real: `onPick` (abre el `ImagePicker`,
  sube) y `onRemove` ya existen en los call-sites editables; el visor solo los
  **dispara**, no los reimplementa.
- **No** convertir en tappable-para-ver todo avatar solo-lectura del árbol. Header
  y drawer conservan su tap propio (menú / "ver perfil"); solo hacen opt-in los
  lugares de identidad donde ver la cara/ícono más grande aporta.
- **No** sumar dependencias nuevas (usa `expo-image` y el `Modal` de RN, ya en uso).
- **Anti-objetivo:** que un avatar editable deje de **parecer** editable. Por eso el
  badge de lápiz se conserva como señal de "esto se puede gestionar".

## Restricciones (reglas del repo)

- Todo elemento visual lleva `nativeID` **y** `testID` kebab-case únicos
  (`local/require-native-id`).
- El `Modal` del visor tiene backdrop que cierra al tocar afuera, con un
  descendiente `nativeID` terminado en `-backdrop` que tiene `onPress`
  (`local/require-modal-backdrop-close`). Si adentro hubiera algo scrolleable
  (no es el caso acá), iría backdrop+card como hermanos absolutos; como el visor
  no scrollea, alcanza backdrop→card con el card `Pressable` no-op que frena la
  propagación.
- Responsive desde el día uno: el visor se adapta a cualquier ancho de viewport
  (en web ancha no ocupa toda la pantalla; en mobile usa casi todo el ancho). Nada
  de clases `sm:`/`md:`/`lg:`; si hace falta decidir estructura por ancho, va en JS.
- Theming claro/oscuro inline con `dark:`.
- Animación del visor (fade) respeta `prefers-reduced-motion` (patrón
  `components/shared/skeleton.jsx` / `useReducedMotion`).
- Sin tests de render de componentes (convención). La lógica pura que se extraiga
  (si alguna) se testea en `__tests__/`.

## Approaches considerados

- **A (elegido) — extender `AvatarPicker` con visor opt-in + modal factorizado.**
  Toda la lógica de foto (pick/remove/fallback) ya vive ahí; los call-sites
  editables lo heredan sin cambios; el prop `viewable` evita la colisión con
  header/drawer; 1 archivo nuevo + 1 modificado → colisión mínima con opencode;
  cumple gestionar-la-mía y ver-las-ajenas. Es además lo que el usuario insinuó:
  un componente, controles según propiedad.
- **B — `PhotoViewerModal` separado y cada call-site lo cablea.** Más desacoplado
  (sirve para cualquier imagen), pero reparte wiring en cada lugar y son dos piezas
  a coordinar por call-site. Descartado: más superficie de cambio por poco beneficio
  acá, donde el disparador natural es siempre el avatar.
- **C — solo mi foto, diferir las ajenas.** No cumple el pedido explícito de ver las
  ajenas en grande. Descartado (a lo sumo sería un fraseo en fases, no un approach).

## El cómo decidido

### Componentes

1. **`components/shared/photo-viewer-modal.jsx`** (nuevo). Presentacional puro.
   Props:
   - `visible: boolean`, `onClose: () => void`
   - `uri: string | null` — la foto a mostrar grande (si `null`, ver "editable sin
     foto" abajo; en solo-lectura sin foto el visor no se abre).
   - `editable: boolean` — si muestra la fila de acciones.
   - `onChange?: () => void` — "Cambiar foto" (dispara el `onPick` del call-site).
   - `onRemove?: () => void` — "Quitar" (solo se muestra si viene y hay `uri`).
   - `title?: string`, `idPrefix: string`, `accessibilityLabel?`.
   Estructura: `Modal` `animationType` fade (gateado por reduced-motion) →
   backdrop `Pressable` (`${idPrefix}-backdrop`, `onPress={onClose}`) → card
   `Pressable` no-op (`${idPrefix}-card`) con la `Image` (`expo-image`,
   `contentFit="contain"`, acotada con `max-w`/`max-h` para no ocupar todo en web
   ancha) y, si `editable`, una fila de acciones `[Cambiar foto] [Quitar]`. Botón de
   cerrar explícito además del backdrop. `nativeID`/`testID` en todo.

2. **`components/shared/avatar-picker.jsx`** (modificado). Suma el prop
   `viewable = false` y el estado del visor. Lógica del `onPress` del avatar:
   | caso | condición | acción al tocar |
   |---|---|---|
   | editable, con foto | `onPick` y `uri` | abre el visor (editable) |
   | editable, sin foto | `onPick` y `!uri` | abre el visor (editable) con placeholder; “Cambiar foto” dispara el picker |
   | solo lectura, viewable, con foto | `!onPick` y `viewable` y `uri` | abre el visor (solo lectura) |
   | solo lectura, sin viewable | `!onPick` y `!viewable` | comportamiento actual: deshabilitado, el padre maneja el tap |
   | solo lectura, viewable, sin foto | `!onPick` y `viewable` y `!uri` | no-op (no hay foto que ver) |

   El visor dispara `onChange = onPick` y `onRemove = onRemove`. Al elegir
   "Cambiar", el visor se cierra y se llama `onPick` (abre el `ImagePicker` del
   call-site). "Quitar" llama `onRemove` directo (mismo comportamiento que el
   basurero actual; si un call-site quisiera confirmar, lo hace en su `onRemove`).

### Badges inline

- **Lápiz (editar):** se conserva — es la señal de que el avatar es gestionable.
- **Basurero (quitar):** se **saca**. "Quitar" ahora vive en el visor; dos caminos
  de borrado era redundante.

### Call-sites

- **Editables** (ya pasan `onPick`/`onRemove`): heredan el visor sin cambios de
  props. `components/profile/profile-screen.jsx`, `edit-profile-screen.jsx`,
  `team-detail-screen.jsx` (ícono de equipo, dueño), `team-general-info-fields.jsx`,
  `register-screen.jsx`.
- **Solo-lectura que hacen opt-in `viewable`** (identidad, ver más grande aporta):
  roster y leaderboard en `team-detail-screen.jsx`/`leaderboard-tab.jsx`,
  `components/session-runtime/participant-avatar.jsx`, `trophy-case-tab.jsx`,
  `team-search-screen.jsx`, `teams-list-screen.jsx`. (Lista a confirmar/ajustar por
  el builder al cablear; el criterio es el que manda, no la enumeración exacta.)
  **Criterio duro:** solo se hace opt-in donde el tap del avatar está **libre** —
  si el avatar vive dentro de un `Pressable` padre que ya maneja el toque (abrir un
  menú de fila, navegar), hacerlo `viewable` le robaría ese tap, igual que pasaría
  en el header/drawer. En esos casos NO se opt-in (o se resuelve con un área de tap
  separada, fuera de alcance acá). El builder verifica cada call-site antes de
  prender `viewable`.
- **NO opt-in** (conservan su tap propio): `app-web-shell.jsx` (menú),
  `app-mobile-shell.jsx` (drawer "ver perfil"). Quedan igual.

## Qué queda para el builder

- Decidir el ancho/alto máximo del visor por plataforma (un valor concreto que se
  vea bien en web ancha y en mobile) — criterio: grande pero que no tape todo en
  desktop, y que la imagen entre completa (`contentFit="contain"`).
- Confirmar la lista exacta de call-sites solo-lectura que reciben `viewable`
  (aplicar el criterio de "lugar de identidad"; header/drawer quedan afuera sí o sí).
- Copys de los botones ("Cambiar foto", "Quitar", "Cerrar", "Agregar foto" si se usa).
- Verificación visual en preview web + device: tocar mi foto → visor con acciones;
  tocar un avatar ajeno con `viewable` → visor solo lectura; confirmar que header y
  drawer siguen abriendo su menú, no el visor.
- Gatear `animationType` del `Modal` por reduced-motion (`'none'` cuando está
  activo, `'fade'` si no).
- Verificar el stacking cuando un avatar `viewable` vive dentro de otro `Modal`
  (ej. `participant-avatar` si se usa en un modal de sesión en vivo): un `Modal`
  sobre otro puede comportarse distinto en Android/web — confirmar en device.
