![Cyrene UI](docs/assets/banner.jpg)

# Cyrene UI

Shared Liquid Glass **Solid.js + Tailwind CSS v4** component library for `cyrene-*` apps.

- Live Showcase: **https://arisvia.github.io/cyrene-ui/**

## Installation

```json
{
  "dependencies": {
    "cyrene-ui": "github:arisvia/cyrene-ui#v0.3.0"
  }
}
```

Import styles in your CSS entrypoint (omit `fonts.css` for system-font/offline builds):

```css
@import 'cyrene-ui/fonts.css';
@import 'cyrene-ui/theme.css';
@source '../node_modules/cyrene-ui/src';
```

## Usage

```tsx
import { Button, Card, Toaster, ModalHost, UIProvider, useThemeStore } from 'cyrene-ui'

export function App() {
  const theme = useThemeStore()
  return (
    <UIProvider locale="zh-CN">
      <Card class="p-5">
        <Button variant="primary" onClick={e => theme.toggleMode(e)}>Toggle Theme</Button>
      </Card>
      <Toaster />
      <ModalHost />
    </UIProvider>
  )
}
```

## Components

- **Layout**: `AppShell` (supports `scrollStorageKey`), `Card`, `PageHeader`, `Divider`, `StatCard`, `Descriptions`
- **Actions & Forms**: `Button`, `IconButton`, `CopyButton`, `Kbd`, `Input`, `Textarea`, `NumberInput`, `FormField`, `FileUpload`, `TagInput`
- **Selection**: `Select`, `MultiSelect`, `Switch`, `Checkbox`, `RadioGroup`, `Segmented`, `Slider`
- **Overlays**: `Modal`, `Drawer`, `Popover`, `Dropdown`, `ContextMenu`, `ModalHost`, `Tooltip`, `InfoTip`
- **Feedback & Navigation**: `Alert`, `Badge`, `Empty`, `Spinner`, `StatusDot`, `Skeleton`, `AsyncState`, `Progress`, `CircularProgress`, `Toaster`, `Tabs`, `TabTransition`, `CommandPalette`, `Pagination`, `Breadcrumb`, `BackToTop`, `SaveBar`
- **Data & Utils**: `Table`, `CodeBlock`, `Accordion`, `useThemeStore`, `cyrene-ui/theme-init.js`, `UIProvider`, 58 stroke icons

## Development

```sh
npm ci
npm run dev        # Showcase at http://localhost:20130
npm run typecheck && npm test && npm run build
```

## License

[MIT](LICENSE) © 2026 arisvia
