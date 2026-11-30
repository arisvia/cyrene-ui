import { For, createMemo, createSignal, type Component } from 'solid-js'
import * as Icons from '../src/icons'
import {
  Accordion,
  Alert,
  AsyncState,
  BackToTop,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  CircularProgress,
  CodeBlock,
  CommandPalette,
  ContextMenu,
  CopyButton,
  Descriptions,
  Divider,
  Drawer,
  Dropdown,
  Empty,
  FileUpload,
  FormField,
  IconButton,
  InfoTip,
  Input,
  Kbd,
  Modal,
  ModalHost,
  MultiSelect,
  NumberInput,
  PageHeader,
  Pagination,
  Popover,
  Progress,
  RadioGroup,
  SaveBar,
  Segmented,
  Select,
  Skeleton,
  Slider,
  Spinner,
  StatCard,
  StatusDot,
  Switch,
  TabTransition,
  Table,
  Tabs,
  TagInput,
  Textarea,
  Toaster,
  Tooltip,
  UIProvider,
  copyToClipboard,
  modal,
  toast,
  useThemeStore,
  type IconProps,
  type UILocale,
} from '../src'

interface DemoRow {
  id: string
  name: string
  protocol: string
  latency: number
  status: 'active' | 'paused' | 'error'
}

const DEMO_ROWS: DemoRow[] = [
  { id: '1', name: 'qoder-cn', protocol: 'OpenAI Chat', latency: 412, status: 'active' },
  { id: '2', name: 'codebuddy-cn', protocol: 'OpenAI Chat', latency: 538, status: 'active' },
  { id: '3', name: 'antigravity', protocol: 'Gemini Native', latency: 295, status: 'paused' },
]

const ICON_ENTRIES = Object.entries(Icons).filter(
  (entry): entry is [string, Component<IconProps>] =>
    entry[0].startsWith('Icon') && typeof entry[1] === 'function',
)

export default function App() {
  const theme = useThemeStore()
  const [locale, setLocale] = createSignal<UILocale>('zh-CN')
  const [section, setSection] = createSignal<'inputs' | 'overlay' | 'data' | 'feedback' | 'icons'>('inputs')

  const [textVal, setTextVal] = createSignal('sk-cyrene-demo-token')
  const [pwdVal, setPwdVal] = createSignal('secret-passphrase')
  const [areaVal, setAreaVal] = createSignal('Supports multi-line input and character counting.')
  const [numVal, setNumVal] = createSignal(3)
  const [selectVal, setSelectVal] = createSignal('lossless')
  const [multiVal, setMultiVal] = createSignal(['qoder-cn', 'codebuddy-cn'])
  const [radioVal, setRadioVal] = createSignal('chat')
  const [segVal, setSegVal] = createSignal('balanced')
  const [switchVal, setSwitchVal] = createSignal(true)
  const [checkVal, setCheckVal] = createSignal(true)
  const [sliderVal, setSliderVal] = createSignal(72)
  const [tags, setTags] = createSignal(['qoder-cn', 'codebuddy-cn'])
  const [dirty, setDirty] = createSignal(false)

  const [modalOpen, setModalOpen] = createSignal(false)
  const [drawerOpen, setDrawerOpen] = createSignal(false)
  const [cmdOpen, setCmdOpen] = createSignal(false)
  const [page, setPage] = createSignal(2)
  const [sortDir, setSortDir] = createSignal<'asc' | 'desc'>('asc')
  const [file, setFile] = createSignal<File | null>(null)
  const [loadReady, setLoadReady] = createSignal(true)
  const [iconQuery, setIconQuery] = createSignal('')

  const sortedRows = () =>
    [...DEMO_ROWS].sort((a, b) => (sortDir() === 'asc' ? a.latency - b.latency : b.latency - a.latency))

  const filteredIcons = createMemo(() => {
    const q = iconQuery().trim().toLowerCase()
    if (!q) return ICON_ENTRIES
    return ICON_ENTRIES.filter(([name]) => name.toLowerCase().includes(q))
  })

  return (
    <UIProvider locale={locale()}>
      <div class="relative min-h-screen bg-bg text-text pb-24">
        <div class="app-ambient" aria-hidden="true" />
        <div class="relative z-raised max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <PageHeader
            sticky
            title="Cyrene UI Showcase"
            subtitle="Shared Liquid Glass Solid.js + Tailwind CSS v4 component library"
            badge={<Badge tone="indigo">v{__APP_VERSION__}</Badge>}
            actions={
              <div class="flex items-center gap-2 flex-wrap">
                <Button size="sm" variant="secondary" onClick={() => setCmdOpen(true)}>
                  <Icons.IconSearch size={13} />
                  <span>Command</span>
                  <Kbd>Ctrl+K</Kbd>
                </Button>
                <div class="flex items-center gap-1.5 mr-1">
                  <For each={theme.colorOptions}>
                    {opt => (
                      <button
                        type="button"
                        aria-label={opt.label}
                        title={opt.label}
                        onClick={() => theme.setColor(opt.id)}
                        class={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                          theme.color() === opt.id ? 'border-foreground scale-110' : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        style={{ 'background-color': opt.primary }}
                      />
                    )}
                  </For>
                </div>
                <Segmented<UILocale>
                  value={locale()}
                  onChange={setLocale}
                  options={[
                    { value: 'zh-CN', label: '中文' },
                    { value: 'en-US', label: 'EN' },
                  ]}
                />
                <IconButton
                  variant="secondary"
                  aria-label="Toggle theme mode"
                  onClick={e => theme.toggleMode(e)}
                >
                  {theme.mode() === 'light' ? <Icons.IconMoon size={16} /> : <Icons.IconSun size={16} />}
                </IconButton>
              </div>
            }
          >
            <Tabs
              variant="pill"
              value={section()}
              onChange={setSection}
              items={[
                { value: 'inputs', label: '表单与输入', icon: <Icons.IconSettings size={14} /> },
                { value: 'overlay', label: '浮层与菜单', icon: <Icons.IconLayers size={14} /> },
                { value: 'data', label: '数据展示', icon: <Icons.IconCode size={14} /> },
                { value: 'feedback', label: '反馈与导航', icon: <Icons.IconSparkles size={14} /> },
                { value: 'icons', label: '图标画廊', icon: <Icons.IconPalette size={14} />, badge: ICON_ENTRIES.length },
              ]}
            />
          </PageHeader>

          <TabTransition
            value={section()}
            order={['inputs', 'overlay', 'data', 'feedback', 'icons']}
            views={{
              inputs: () => (
                <div class="space-y-6">
                  <Card class="p-5 space-y-4">
                    <div class="flex items-center justify-between">
                      <h2 class="text-sm font-semibold">Buttons, Segmented (Sliding), Copy & Kbd</h2>
                      <InfoTip text="Tooltips & InfoTips render inside Portal so card edges never clip them." />
                    </div>
                    <div class="flex flex-wrap items-center gap-2.5">
                      <Button variant="primary" size="sm">Primary SM</Button>
                      <Button variant="secondary" size="md">Secondary MD</Button>
                      <Button variant="ghost" size="md">Ghost</Button>
                      <Button variant="danger" size="md">Danger</Button>
                      <Button variant="primary" loading>Loading</Button>
                      <CopyButton text="https://github.com/arisvia/cyrene-ui" label="Copy Repo" />
                      <Divider orientation="vertical" class="h-5" />
                      <span class="text-xs text-muted inline-flex items-center gap-1">
                        Command <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
                      </span>
                    </div>
                    <Segmented
                      block
                      size="md"
                      value={segVal()}
                      onChange={setSegVal}
                      options={[
                        { value: 'lossless', label: 'Lossless', icon: <Icons.IconCheck size={14} /> },
                        { value: 'balanced', label: 'Balanced', icon: <Icons.IconSliders size={14} /> },
                        { value: 'aggressive', label: 'Aggressive', icon: <Icons.IconZap size={14} /> },
                      ]}
                    />
                  </Card>

                  <Card class="p-5 space-y-4">
                    <h2 class="text-sm font-semibold">Inputs, Select (Grouped), MultiSelect & TagInput</h2>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField label="Search / Clearable Input" required hint="Includes prefix slot & clear button">
                        <Input
                          value={textVal()}
                          onInput={v => { setTextVal(v); setDirty(true) }}
                          prefix={<Icons.IconSearch size={14} />}
                          clearable
                        />
                      </FormField>
                      <FormField label="Password with Toggle">
                        <Input
                          type="password"
                          passwordToggle
                          value={pwdVal()}
                          onInput={setPwdVal}
                        />
                      </FormField>
                      <FormField label="Grouped Select (Keyboard Scroll)">
                        <Select
                          value={selectVal()}
                          onChange={v => { setSelectVal(v); setDirty(true) }}
                          options={[
                            { group: 'Safe', value: 'lossless', label: 'Lossless Clean', badge: 'SAFE', description: 'Only strips ANSI & blank lines' },
                            { group: 'Compression', value: 'balanced', label: 'Balanced Trim', badge: 'STD' },
                            { group: 'Compression', value: 'aggressive', label: 'Aggressive', badge: 'MAX' },
                          ]}
                        />
                      </FormField>
                      <FormField label="MultiSelect Filter">
                        <MultiSelect
                          values={multiVal()}
                          onChange={v => { setMultiVal(v); setDirty(true) }}
                          placeholder="Select relays..."
                          options={[
                            { group: 'OAuth Relays', value: 'qoder-cn', label: 'Qoder (CN)', badge: 'OAuth' },
                            { group: 'OAuth Relays', value: 'codebuddy-cn', label: 'CodeBuddy (CN)', badge: 'OAuth' },
                            { group: 'OAuth Relays', value: 'antigravity', label: 'Antigravity', badge: 'Gemini' },
                            { group: 'API Direct', value: 'deepseek', label: 'DeepSeek', badge: 'API' },
                          ]}
                        />
                      </FormField>
                      <FormField label="Number Stepper (1 - 10)">
                        <NumberInput value={numVal()} onChange={setNumVal} min={1} max={10} />
                      </FormField>
                      <FormField label="Invalid State Example" error="Please enter a valid positive number">
                        <NumberInput value={0} onChange={() => {}} min={1} invalid />
                      </FormField>
                    </div>
                    <FormField label="TagInput with Quick Suggestions">
                      <TagInput
                        values={tags()}
                        onChange={v => { setTags(v); setDirty(true) }}
                        suggestions={[
                          { value: 'qoder-cn' },
                          { value: 'codebuddy-cn' },
                          { value: 'antigravity' },
                          { value: 'grok-cli' },
                        ]}
                      />
                    </FormField>
                    <FormField label="Textarea with Character Count">
                      <Textarea value={areaVal()} onInput={setAreaVal} rows={3} maxLength={200} showCount />
                    </FormField>
                  </Card>

                  <Card class="p-5 space-y-4">
                    <h2 class="text-sm font-semibold">Selection & Range Controls</h2>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <RadioGroup
                        variant="card"
                        value={radioVal()}
                        onChange={setRadioVal}
                        options={[
                          { value: 'chat', label: 'Chat Completions', description: 'Zero translation overhead for OpenAI-native relays' },
                          { value: 'messages', label: 'Anthropic Messages', description: 'Translates via Claude adapter' },
                        ]}
                      />
                      <div class="space-y-4">
                        <div class="flex items-center justify-between">
                          <Checkbox checked={checkVal()} onChange={setCheckVal} label="Enable focus ring buffer" />
                          <Switch ariaLabel="Feature switch" checked={switchVal()} onChange={setSwitchVal} />
                        </div>
                        <Slider label="Context Budget" value={sliderVal()} unit="%" onChange={setSliderVal} />
                        <FileUpload value={file()} onChange={setFile} accept=".json,.md" />
                      </div>
                    </div>
                  </Card>
                </div>
              ),
              overlay: () => (
                <div class="space-y-5">
                  <Card class="p-5 space-y-5">
                    <h2 class="text-sm font-semibold">Modal, Drawer, Popover, Dropdown & Confirm Queue</h2>
                    <div class="flex flex-wrap items-center gap-3">
                      <Button variant="primary" onClick={() => setModalOpen(true)}>Open Modal</Button>
                      <Button variant="secondary" onClick={() => setDrawerOpen(true)}>Open Drawer</Button>
                      <Popover
                        trigger={<Button variant="secondary">Open Popover</Button>}
                        content={close => (
                          <div class="space-y-3">
                            <div class="text-xs font-semibold text-foreground">Quick Filter Popover</div>
                            <Checkbox checked={checkVal()} onChange={setCheckVal} label="Include OAuth relays" />
                            <div class="flex justify-end gap-2 pt-1">
                              <Button size="sm" variant="primary" onClick={close}>Apply</Button>
                            </div>
                          </div>
                        )}
                      />
                      <Button
                        variant="danger"
                        onClick={async () => {
                          const ok = await modal.confirm({ message: 'Queue-safe confirm dialog. Proceed?', variant: 'danger' })
                          if (ok) toast.success('Confirmed')
                        }}
                      >
                        Trigger Confirm
                      </Button>
                      <Button
                        onClick={() => modal.alert('Alert dialog with queue support.', 'Notice')}
                      >
                        Trigger Alert
                      </Button>
                      <Dropdown
                        trigger={
                          <Button variant="secondary">
                            <span>Actions</span>
                            <Icons.IconMoreVertical size={14} />
                          </Button>
                        }
                        items={[
                          { label: 'New Item', icon: <Icons.IconPlus size={13} />, shortcut: '⌘N', onSelect: () => toast.info('Selected New Item') },
                          { label: 'Mark Done', icon: <Icons.IconCheck size={13} />, onSelect: () => toast.success('Marked Done') },
                          { divider: true },
                          { label: 'Delete Entry', danger: true, onSelect: () => toast.warning('Delete clicked') },
                        ]}
                      />
                      <Tooltip content="Portal Tooltip automatically avoids clipping & flips on viewport edges">
                        <Button variant="ghost">Hover / Focus Tooltip</Button>
                      </Tooltip>
                    </div>
                  </Card>

                  <ContextMenu
                    items={[
                      { label: 'Copy Identifier', icon: <Icons.IconClipboard size={13} />, onSelect: () => toast.success('Copied!') },
                      { label: 'Inspect Details', icon: <Icons.IconEye size={13} />, onSelect: () => setDrawerOpen(true) },
                      { divider: true },
                      { label: 'Reset Row', danger: true, icon: <Icons.IconRotateCcw size={13} />, onSelect: () => toast.warning('Reset clicked') },
                    ]}
                  >
                    <Card hover class="p-6 text-center border-dashed">
                      <div class="text-xs font-medium text-foreground">Right-Click ContextMenu Zone</div>
                      <div class="text-2xs text-faint mt-1">Right-click anywhere inside this card to open the native-style Liquid Glass menu.</div>
                    </Card>
                  </ContextMenu>
                </div>
              ),
              data: () => (
                <div class="space-y-5">
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard label="Requests / 24h" value="12,480" trend={{ label: '+14.2%', tone: 'green' }} icon={<Icons.IconActivity size={18} />} />
                    <StatCard label="Avg Latency" value="415 ms" hint="P50 upstream completion latency" />
                    <StatCard label="Active Relays" value="4 / 5" trend={{ label: 'Healthy', tone: 'indigo' }} />
                  </div>

                  <Table
                    columns={[
                      { key: 'name', header: 'Provider', cell: r => <span class="font-mono font-medium">{r.name}</span> },
                      { key: 'protocol', header: 'Protocol', cell: r => <Badge tone="blue">{r.protocol}</Badge> },
                      { key: 'latency', header: 'Latency (ms)', sortable: true, align: 'right', cell: r => <span class="font-mono tabular-nums">{r.latency}</span> },
                      { key: 'status', header: 'State', cell: r => <div class="inline-flex items-center gap-2"><StatusDot status={r.status} /><span>{r.status}</span></div> },
                    ]}
                    data={sortedRows()}
                    sortBy="latency"
                    sortDir={sortDir()}
                    onSort={(_, dir) => setSortDir(dir)}
                  />

                  <Card class="p-5 space-y-4">
                    <Descriptions
                      items={[
                        { label: 'Upstream Mode', value: 'OpenAI Chat Completions' },
                        { label: 'RTK Compression', value: 'lossless' },
                        { label: 'Cache Strategy', value: 'LRU (2000 entries, 1h TTL)', span: 2 },
                      ]}
                    />
                    <CodeBlock
                      title="Usage Example"
                      language="css"
                      code={`@import 'cyrene-ui/fonts.css';\n@import 'cyrene-ui/theme.css';\n@source '../node_modules/cyrene-ui/src';`}
                    />
                    <Accordion
                      items={[
                        { id: '1', title: 'Why source-level SolidJS distribution?', content: 'Consumers compile cyrene-ui with their own solid-js runtime so signals never split across bundle boundaries.' },
                        { id: '2', title: 'Can non-Go projects use it?', content: 'Yes, any Solid.js + Vite + Tailwind CSS v4 frontend (Go, Rust, C++ WebView) can import the exact same package.' },
                      ]}
                    />
                  </Card>
                </div>
              ),
              feedback: () => (
                <div class="space-y-5">
                  <Card class="p-5 space-y-4">
                    <Breadcrumb
                      items={[
                        { label: 'Home', icon: <Icons.IconHome size={12} />, onClick: () => setSection('inputs') },
                        { label: 'Components', onClick: () => setSection('data') },
                        { label: 'Feedback & Navigation' },
                      ]}
                    />
                    <Divider label="Alerts & Toasts" />
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Alert variant="success" title="Release Published" closable>v1.14.1 artifacts uploaded.</Alert>
                      <Alert variant="warning" title="Rate Limit Notice">Sibling connection standby active.</Alert>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                      <Button size="sm" onClick={() => toast.success('Operation completed (hover pauses auto-close)')}>Show Success Toast</Button>
                      <Button size="sm" onClick={() => toast.error('Upstream returned HTTP 502', 'Gateway Error')}>Show Error Toast</Button>
                      <Button size="sm" onClick={() => setLoadReady(r => !r)}>Toggle AsyncState Skeleton</Button>
                    </div>
                    <Divider label="Progress & AsyncState" />
                    <div class="flex items-center gap-6 flex-wrap">
                      <div class="flex-1 min-w-52 space-y-3">
                        <Progress value={sliderVal()} label="Quota Remaining" showValue tone="accent" />
                        <Progress indeterminate label="Syncing Model Catalog..." size="sm" tone="info" />
                      </div>
                      <CircularProgress value={sliderVal()} tone="success" />
                      <Spinner size="lg" />
                    </div>
                    <AsyncState ready={loadReady()} error={false} onRetry={() => setLoadReady(true)} fallback={<Skeleton class="h-12 w-full" />}>
                      <Empty title="All Systems Nominal" description="Toggle AsyncState above to preview the skeleton fallback." />
                    </AsyncState>
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <Pagination page={page()} totalPages={12} showSummary onChange={setPage} />
                      <Pagination page={page()} totalPages={12} compact onChange={setPage} />
                    </div>
                  </Card>
                </div>
              ),
              icons: () => (
                <Card class="p-5 space-y-4">
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 class="text-sm font-semibold">Stroke Icon Gallery ({filteredIcons().length} / {ICON_ENTRIES.length})</h2>
                      <p class="text-xs text-faint mt-0.5">Click any icon card to copy JSX tag.</p>
                    </div>
                    <Input
                      value={iconQuery()}
                      onInput={setIconQuery}
                      placeholder="Search icons (e.g. Chevron, Eye, Sparkles)..."
                      prefix={<Icons.IconSearch size={14} />}
                      clearable
                      class="sm:w-64"
                    />
                  </div>
                  <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                    <For each={filteredIcons()}>
                      {([name, IconComp]) => (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyToClipboard(`<${name} />`)
                            if (ok) toast.success(`Copied <${name} />`)
                          }}
                          class="ui-control flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-subtle bg-control hover:bg-hover hover:border-glass-border-hover cursor-pointer text-center"
                        >
                          <IconComp size={20} class="text-accent" />
                          <span class="font-mono text-3xs text-muted truncate w-full">{name}</span>
                        </button>
                      )}
                    </For>
                  </div>
                </Card>
              ),
            }}
          />
        </div>

        <CommandPalette
          open={cmdOpen()}
          onOpen={() => setCmdOpen(true)}
          onClose={() => setCmdOpen(false)}
          enableShortcut
          items={[
            { id: 'tab-inputs', group: 'Sections', label: 'Form & Input Controls', icon: <Icons.IconSettings size={15} />, onSelect: () => setSection('inputs') },
            { id: 'tab-overlay', group: 'Sections', label: 'Overlays, Popover & ContextMenu', icon: <Icons.IconLayers size={15} />, onSelect: () => setSection('overlay') },
            { id: 'tab-data', group: 'Sections', label: 'Table & Cards', icon: <Icons.IconCode size={15} />, onSelect: () => setSection('data') },
            { id: 'tab-icons', group: 'Sections', label: 'Icon Gallery (58 Icons)', icon: <Icons.IconPalette size={15} />, onSelect: () => setSection('icons') },
            { id: 'theme-toggle', group: 'Theme', label: 'Toggle Dark / Light Mode', shortcut: 'Theme', icon: <Icons.IconSun size={15} />, onSelect: () => theme.toggleMode() },
          ]}
        />

        <Modal open={modalOpen()} onClose={() => setModalOpen(false)} title="Cyrene UI Modal" footer={<Button variant="primary" onClick={() => setModalOpen(false)}>Close</Button>}>
          <p class="text-xs text-muted leading-relaxed">Supports Escape key dismissal, backdrop blur, focus trapping, and scroll lock.</p>
        </Modal>

        <Drawer open={drawerOpen()} onClose={() => setDrawerOpen(false)} title="Detail Drawer" footer={<Button variant="primary" onClick={() => setDrawerOpen(false)}>Done</Button>}>
          <Descriptions
            columns={1}
            items={[
              { label: 'Side', value: 'Right slide-over' },
              { label: 'Accessibility', value: 'Focus trap + Escape + ARIA modal dialog' },
            ]}
          />
        </Drawer>

        <SaveBar
          show={dirty()}
          onReset={() => setDirty(false)}
          onSave={() => {
            setDirty(false)
            toast.success('Demo changes saved')
          }}
        />
        <BackToTop />
        <Toaster />
        <ModalHost />
      </div>
    </UIProvider>
  )
}
