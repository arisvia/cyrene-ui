# cyrene-ui

Shared Liquid Glass **Solid.js + Tailwind CSS v4** component library extracted from `cyrene-gateway` and `subrefine`.

## Installation

Install directly from GitHub Release Tags:

```json
{
  "dependencies": {
    "cyrene-ui": "github:arisvia/cyrene-ui#v0.2.0"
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
  Toaster,
  ModalHost,
  UIProvider,
  modal,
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
      <Toaster />
      <ModalHost />
    </UIProvider>
  )
}
```

## Components

- **Layout & Surfaces**: `AppShell`, `Card`, `PageHeader`, `Divider`, `StatCard`, `Descriptions`
- **Actions**: `Button`, `IconButton`, `CopyButton`, `Kbd`
- **Inputs & Forms**: `Input`, `Textarea`, `NumberInput`, `FormField`, `FileUpload`, `TagInput`
- **Selection**: `Select` (grouped + keyboard scroll + APG typeahead), `MultiSelect` (typeahead), `Switch`, `Checkbox`, `RadioGroup`, `Segmented`, `Slider`
- **Overlays**: `Modal`, `Drawer`, `Popover`, `Dropdown`, `ContextMenu`, `ModalHost` (`modal.confirm`, `modal.alert`), `Tooltip`, `InfoTip`
- **Feedback & Progress**: `Alert`, `Badge`, `Empty`, `Spinner`, `StatusDot`, `Skeleton`, `AsyncState`, `Progress`, `CircularProgress`, `Toaster` (`toast`)
- **Navigation**: `Tabs`, `TabTransition`, `CommandPalette`, `Pagination`, `Breadcrumb`, `BackToTop`, `SaveBar`
- **Data Display**: `Table`, `CodeBlock`, `Accordion`
- **Utilities**: `createThemeStore` / `useThemeStore`, `applyStoredTheme` / `generateThemeInitScript` / `cyrene-ui/theme-init.js`, `UIProvider` / `setUILocale`, `copyToClipboard`, `formatBytes`, `58` stroke icons

### AppShell scroll persistence

Pass `scrollStorageKey` to persist the scroll offset in `sessionStorage` across SPA remounts: `scrollMode="content"` tracks `<main>` `scrollTop`, the default window mode tracks `scrollY`. The offset is restored on mount and flushed on unmount.

```tsx
<AppShell nav={nav} scrollMode="content" scrollStorageKey="my-app-scroll" collapseStorageKey="my-app-collapsed">
  {children}
</AppShell>
```

## Live Preview

The interactive showcase is deployed to GitHub Pages on every push to `main` via `.github/workflows/pages.yml` (artifact-based `actions/deploy-pages`, no `gh-pages` branch):

**https://arisvia.github.io/cyrene-ui/**

> One-time repo setup: Settings → Pages → Build and deployment → Source: **GitHub Actions**.

## Development

```sh
npm install
npm run dev       # launch interactive Showcase at http://localhost:20130
npm run typecheck
npm test
npm run build
```
