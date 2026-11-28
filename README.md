# cyrene-ui

Shared Liquid Glass **Solid.js + Tailwind CSS v4** component library extracted from `cyrene-gateway` and `subrefine`.

## Installation

Install directly from GitHub Release Tags:

```json
{
  "dependencies": {
    "cyrene-ui": "github:arisvia/cyrene-ui#v0.1.0"
  }
}
```

## Tailwind CSS v4 Setup

Import the theme stylesheet (and optional bundled variable fonts) in your app CSS entrypoint and let Tailwind scan `cyrene-ui` source files:

```css
@import 'cyrene-ui/fonts.css';
@import 'cyrene-ui/theme.css';
@source '../node_modules/cyrene-ui/src';
```

> If your host environment uses system fonts or offline WebViews without Fontsource assets, omit `cyrene-ui/fonts.css` and import only `cyrene-ui/theme.css`.

## Usage

```tsx
import {
  Button,
  Card,
  Select,
  ToastHost,
  ConfirmDialogHost,
  UIProvider,
  toast,
  useThemeStore,
} from 'cyrene-ui'

export function App() {
  const theme = useThemeStore()
  return (
    <UIProvider locale="zh-CN">
      <Card class="p-5">
        <Button variant="primary" onClick={e => theme.toggleMode(e)}>
          Toggle Theme
        </Button>
      </Card>
      <ToastHost />
      <ConfirmDialogHost />
    </UIProvider>
  )
}
```

## Components

- **Layout & Surfaces**: `AppShell`, `Card`, `PageHeader`, `Divider`, `StatCard`, `KeyValue`
- **Actions**: `Button`, `IconButton`, `CopyButton`, `Kbd`
- **Inputs & Forms**: `Input`, `Textarea`, `NumberInput`, `Field`, `FileUpload`, `TagInput`
- **Selection**: `Select` (grouped + keyboard scroll), `MultiSelect`, `Toggle`, `Checkbox`, `RadioGroup`, `SegmentedControl` (`Segmented`), `Slider`
- **Overlays**: `Modal`, `Drawer`, `Popover`, `DropdownMenu`, `ContextMenu`, `ConfirmDialogHost` (`confirm`, `alert`), `Tooltip`, `Hint`
- **Feedback & Progress**: `Alert`, `Badge`, `Empty`, `Spinner`, `StatusPulse`, `Skeleton`, `LoadState`, `Progress`, `CircularProgress`, `ToastHost` (`toast`)
- **Navigation**: `Tabs`, `TabTransition`, `CommandPalette`, `Pagination`, `Breadcrumb`, `BackToTop`, `UnsavedChangesBar`
- **Data Display**: `DataTable`, `CodeBlock`, `Accordion`
- **Utilities**: `createThemeStore` / `useThemeStore`, `applyStoredTheme` / `generateThemeInitScript` / `cyrene-ui/theme-init.js`, `UIProvider` / `setUILocale`, `copyToClipboard`, `formatBytes`, `58` stroke icons

## Development

```sh
npm install
npm run dev       # launch interactive Showcase at http://localhost:20130
npm run typecheck
npm test
npm run build
```
