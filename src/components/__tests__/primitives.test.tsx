import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import {
  Alert,
  Button,
  Checkbox,
  Empty,
  FileUpload,
  FormField,
  IconButton,
  InfoTip,
  Input,
  Modal,
  NumberInput,
  PageHeader,
  Segmented,
  Select,
  Slider,
  Switch,
  TabTransition,
  TagInput,
  Textarea,
} from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('Button, IconButton & PageHeader', () => {
  it('renders loading state disabled, aria-busy, and current-color Spinner', () => {
    const onClick = vi.fn()
    const { getByRole } = render(() => (
      <Button variant="primary" loading onClick={onClick}>
        Save
      </Button>
    ))
    const btn = getByRole('button') as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    expect(btn.getAttribute('aria-busy')).toBe('true')
    const spinner = btn.querySelector('.animate-spin')!
    expect(spinner.classList.contains('border-t-current')).toBe(true)
    expect(spinner.classList.contains('border-t-accent')).toBe(false)
    fireEvent.click(btn)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('uses safe stickyTop default on PageHeader sticky mode and respects custom stickyTop', () => {
    const { container } = render(() => (
      <>
        <PageHeader sticky title="Default Sticky" />
        <PageHeader sticky stickyTop="top-19" title="Custom Topbar Offset" />
      </>
    ))
    const headers = container.querySelectorAll('header')
    expect(headers[0].classList.contains('top-3')).toBe(true)
    expect(headers[0].classList.contains('top-19')).toBe(false)
    expect(headers[1].classList.contains('top-19')).toBe(true)
  })

  it('renders IconButton sizes cleanly', () => {
    const { getByRole } = render(() => (
      <IconButton size="xs" aria-label="Edit">
        <span>E</span>
      </IconButton>
    ))
    const btn = getByRole('button', { name: 'Edit' })
    expect(btn.classList.contains('w-6')).toBe(true)
    expect(btn.classList.contains('h-6')).toBe(true)
  })
})

describe('Input, Textarea & FormField', () => {
  it('supports clearable button and password reveal toggle on Input', () => {
    const [val, setVal] = createSignal('secret')
    const { container, getByRole } = render(() => (
      <Input type="password" value={val()} onInput={setVal} clearable passwordToggle ariaLabel="Secret" />
    ))
    const input = container.querySelector('input')!
    expect(input.type).toBe('password')

    fireEvent.click(getByRole('button', { name: '显示密码' }))
    expect(input.type).toBe('text')

    fireEvent.click(getByRole('button', { name: '清除' }))
    expect(val()).toBe('')
  })

  it('applies default padding on Textarea and shows character count', () => {
    const { container, getByText } = render(() => (
      <Textarea value="hello" maxLength={50} showCount />
    ))
    const ta = container.querySelector('textarea')!
    expect(ta.classList.contains('px-3')).toBe(true)
    expect(ta.classList.contains('py-2')).toBe(true)
    expect(getByText('5 / 50')).toBeTruthy()
  })

  it('renders FormField with error state without wrapping controls in <label>', () => {
    const { container, getByRole } = render(() => (
      <FormField label="Token" for="tok-input" required error="Token is required">
        <Input id="tok-input" value="" invalid />
      </FormField>
    ))
    expect(container.querySelector('label')?.getAttribute('for')).toBe('tok-input')
    expect(getByRole('alert').textContent).toContain('Token is required')
  })
})

describe('Select & Segmented keyboard navigation', () => {
  it('ArrowDown/ArrowUp moves highlight without firing onChange until Enter and renders groups & invalid', async () => {
    const onChange = vi.fn()
    render(() => (
      <Select
        value="a"
        invalid
        options={[
          { group: 'G1', value: 'a', label: 'Alpha' },
          { group: 'G2', value: 'b', label: 'Beta' },
          { group: 'G2', value: 'c', label: 'Gamma' },
        ]}
        onChange={onChange}
        ariaLabel="Pick"
      />
    ))
    const view = within(document.body)
    const combo = view.getByRole('combobox')
    expect(combo.getAttribute('aria-invalid')).toBe('true')
    combo.focus()
    fireEvent.click(combo)
    await Promise.resolve()
    expect(combo.getAttribute('aria-expanded')).toBe('true')
    expect(view.getByText('G1')).toBeTruthy()
    expect(view.getByText('G2')).toBeTruthy()

    fireEvent.keyDown(window, { key: 'ArrowDown' })
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('b')
    expect(combo.getAttribute('aria-expanded')).toBe('false')
  })

  it('loads Select options beyond 40 on scroll, reveals selected item past 40, and resets search on close', async () => {
    const bigOpts = Array.from({ length: 100 }, (_, i) => ({
      value: `opt-${i}`,
      label: `Option ${i}`,
    }))
    const [val, setVal] = createSignal('opt-55')
    render(() => <Select value={val()} onChange={setVal} options={bigOpts} ariaLabel="BigSelect" />)
    const body = within(document.body)
    const combo = body.getByRole('combobox')
    fireEvent.click(combo)
    await Promise.resolve()

    // Selected option past 40 is included on initial open
    expect(body.getByRole('option', { name: 'Option 55' })).toBeTruthy()
    expect(body.queryByRole('option', { name: 'Option 90' })).toBeNull()

    const listbox = body.getByRole('listbox')
    Object.defineProperty(listbox, 'scrollHeight', { configurable: true, value: 1000 })
    Object.defineProperty(listbox, 'clientHeight', { configurable: true, value: 200 })
    Object.defineProperty(listbox, 'scrollTop', { configurable: true, value: 750 })
    fireEvent.scroll(listbox)
    expect(body.getByRole('option', { name: 'Option 90' })).toBeTruthy()

    const search = body.getByRole('textbox') as HTMLInputElement
    fireEvent.input(search, { target: { value: 'Option 3' } })
    expect(search.value).toBe('Option 3')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(combo.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(combo)
    await Promise.resolve()
    expect((body.getByRole('textbox') as HTMLInputElement).value).toBe('')
  })

  it('supports Segmented keyboard arrows and invalid flags on NumberInput/TagInput', () => {
    const [seg, setSeg] = createSignal<'x' | 'y'>('x')
    const { getAllByRole, getByRole, container } = render(() => (
      <>
        <Segmented
          block
          size="lg"
          value={seg()}
          onChange={setSeg}
          options={[
            { value: 'x', label: 'OptX' },
            { value: 'y', label: 'OptY' },
          ]}
        />
        <NumberInput value={1} onChange={() => {}} invalid ariaLabel="Count" />
        <TagInput values={[]} onChange={() => {}} invalid ariaLabel="Tags" />
      </>
    ))
    const tabs = getAllByRole('tab')
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' })
    expect(seg()).toBe('y')
    expect(getByRole('spinbutton', { name: 'Count' }).getAttribute('aria-invalid')).toBe('true')
    expect(container.querySelector('input[aria-label="Tags"]')?.getAttribute('aria-invalid')).toBe('true')
  })

  it('separates scroll container from relative thumb track, passes MouseEvent on click, and tracks label/font updates', async () => {
    const observed: Element[] = []
    class MockResizeObserver {
      private cb: ResizeObserverCallback
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb
        MockResizeObserver.instances.push(this)
      }
      observe(el: Element) { observed.push(el) }
      unobserve() {}
      disconnect() {}
      trigger() { this.cb([], this as unknown as ResizeObserver) }
      static instances: MockResizeObserver[] = []
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver)

    let resolveFonts!: () => void
    const fontsReady = new Promise<void>(r => { resolveFonts = r })
    const fontListeners = new Set<() => void>()
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        ready: fontsReady,
        addEventListener: (_type: string, fn: () => void) => fontListeners.add(fn),
        removeEventListener: (_type: string, fn: () => void) => fontListeners.delete(fn),
      },
    })

    const [val, setVal] = createSignal<'a' | 'b'>('a')
    const [badgeCount, setBadgeCount] = createSignal(1)
    const onChange = vi.fn((next: 'a' | 'b', _event?: MouseEvent) => setVal(next))

    const { getByRole, getAllByRole } = render(() => (
      <Segmented
        value={val()}
        onChange={onChange}
        options={[
          { value: 'a', label: `All (${badgeCount()})` },
          { value: 'b', label: 'Active' },
        ]}
      />
    ))

    const tablist = getByRole('tablist')
    const track = tablist.firstElementChild as HTMLElement
    expect(tablist.classList.contains('overflow-x-auto')).toBe(true)
    expect(tablist.classList.contains('relative')).toBe(false)
    expect(track.classList.contains('relative')).toBe(true)
    expect(track.classList.contains('overflow-x-auto')).toBe(false)

    const tabs = getAllByRole('tab')
    expect(observed).toContain(track)
    expect(observed).toContain(tabs[0])
    expect(observed).toContain(tabs[1])

    let widthA = 60
    let leftB = 68
    let widthB = 72
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
      if (this.getAttribute('role') !== 'tab') return 0
      return this.textContent?.includes('Active') ? leftB : 4
    })
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      if (this.getAttribute('role') !== 'tab') return 0
      return this.textContent?.includes('Active') ? widthB : widthA
    })

    // Trigger ResizeObserver callback on button size settlement
    MockResizeObserver.instances.forEach(ro => ro.trigger())
    const thumb = () => track.querySelector('span[aria-hidden="true"]') as HTMLElement
    expect(thumb().style.left).toBe('4px')
    expect(thumb().style.width).toBe('60px')

    // Click passes MouseEvent as second argument
    fireEvent.click(tabs[1])
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toBe('b')
    expect(onChange.mock.calls[0][1]).toBeInstanceOf(MouseEvent)

    await Promise.resolve()
    expect(thumb().style.left).toBe('68px')
    expect(thumb().style.width).toBe('72px')

    // Async label update shifts active second tab offsetLeft
    widthA = 90
    leftB = 98
    setBadgeCount(120)
    await Promise.resolve()
    expect(thumb().style.left).toBe('98px')

    // WebFont ready recalculates thumb
    leftB = 112
    widthB = 84
    resolveFonts()
    await fontsReady
    expect(thumb().style.left).toBe('112px')
    expect(thumb().style.width).toBe('84px')
  })
})

describe('Checkbox, Switch & Slider', () => {
  it('supports indeterminate state and switches alignment with description', () => {
    const [desc, setDesc] = createSignal<string | undefined>(undefined)
    const { container } = render(() => <Checkbox indeterminate description={desc()} label="Option" />)
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement
    expect(input.indeterminate).toBe(true)
    const label1 = container.querySelector('label')!
    expect(label1.classList.contains('inline-flex')).toBe(true)
    expect(label1.classList.contains('items-center')).toBe(true)

    setDesc('Extra details')
    const label2 = container.querySelector('label')!
    expect(label2.classList.contains('flex')).toBe(true)
    expect(label2.classList.contains('items-start')).toBe(true)
  })

  it('toggles switch role properly', () => {
    const onChange = vi.fn()
    const { getByRole } = render(() => <Switch ariaLabel="Switch" checked={false} onChange={onChange} />)
    fireEvent.click(getByRole('switch'))
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('avoids duplicate onChange when input and change fire with the same value on Slider', () => {
    const onChange = vi.fn()
    const { getByRole } = render(() => <Slider label="Gain" value={20} onChange={onChange} />)
    const range = getByRole('slider') as HTMLInputElement
    fireEvent.input(range, { target: { value: '50' } })
    fireEvent.change(range, { target: { value: '50' } })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(50)
  })
})

describe('Modal, Alert, Empty, InfoTip, FileUpload & TabTransition', () => {
  it('closes Modal on Escape and locks body scroll', () => {
    const onClose = vi.fn()
    render(() => (
      <Modal open onClose={onClose} title="Settings">
        <button type="button">Inside</button>
      </Modal>
    ))
    expect(document.body.style.overflow).toBe('hidden')
    const dialog = within(document.body).getByRole('dialog')
    expect(within(dialog).getByRole('button', { name: 'Inside' })).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('dismisses closable Alert', () => {
    const onClose = vi.fn()
    const { getByRole, queryByRole } = render(() => (
      <Alert variant="warning" closable onClose={onClose}>
        Check quota
      </Alert>
    ))
    fireEvent.click(within(getByRole('alert')).getByRole('button', { name: '关闭' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(queryByRole('alert')).toBeNull()
  })

  it('renders Empty, InfoTip, FileUpload and TabTransition', () => {
    const [tab] = createSignal<'a' | 'b'>('a')
    const { getByText, getByRole } = render(() => (
      <>
        <Empty message="Nothing here" />
        <InfoTip text="Helpful tip" />
        <FileUpload accept=".json" />
        <TabTransition value={tab()} views={{ a: () => <span>Tab A</span>, b: () => <span>Tab B</span> }} />
      </>
    ))
    expect(getByText('Nothing here')).toBeTruthy()
    fireEvent.focusIn(getByRole('button', { name: 'Helpful tip' }))
    expect(within(document.body).getByRole('tooltip').textContent).toContain('Helpful tip')
    expect(getByText('支持格式: .json')).toBeTruthy()
    expect(getByText('Tab A')).toBeTruthy()
  })

  it('allows NumberInput backspace clearing and intermediate typing below min, and resets FileUpload input value', () => {
    const onNumChange = vi.fn()
    const onFile = vi.fn()
    const { getByRole, container } = render(() => (
      <>
        <NumberInput value={12} min={10} max={100} onChange={onNumChange} ariaLabel="MinTen" />
        <FileUpload accept=".json" onChange={onFile} />
      </>
    ))
    const spin = getByRole('spinbutton', { name: 'MinTen' }) as HTMLInputElement
    fireEvent.input(spin, { target: { value: '' } })
    expect(onNumChange).not.toHaveBeenCalled()

    fireEvent.input(spin, { target: { value: '2' } })
    expect(onNumChange).not.toHaveBeenCalled()

    fireEvent.input(spin, { target: { value: '25' } })
    expect(onNumChange).toHaveBeenCalledWith(25)

    fireEvent.input(spin, { target: { value: '5' } })
    fireEvent.blur(spin)
    expect(onNumChange).toHaveBeenLastCalledWith(10)
    expect(spin.value).toBe('10')

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['{}'], 'cfg.json', { type: 'application/json' })
    Object.defineProperty(fileInput, 'files', { configurable: true, value: [file] })
    fireEvent.change(fileInput)
    expect(onFile).toHaveBeenCalledWith(file)
    expect(fileInput.value).toBe('')
  })

  it('strips duplicate ids and radio names on outgoing TabTransition clone snapshot', () => {
    const [tab, setTab] = createSignal<'a' | 'b'>('a')
    const { container } = render(() => (
      <TabTransition
        value={tab()}
        order={['a', 'b']}
        views={{
          a: () => (
            <div id="tab-a-panel">
              <input id="radio-a" type="radio" name="shared-radio" checked />
            </div>
          ),
          b: () => (
            <div id="tab-b-panel">
              <input id="radio-b" type="radio" name="shared-radio" checked />
            </div>
          ),
        }}
      />
    ))

    setTab('b')
    const inertSnapshot = container.querySelector('[inert]')!
    expect(inertSnapshot).toBeTruthy()
    expect(inertSnapshot.querySelector('[id]')).toBeNull()
    expect(inertSnapshot.querySelector('input[type="radio"]')?.hasAttribute('name')).toBe(false)
    expect((container.querySelector('#radio-b') as HTMLInputElement).checked).toBe(true)
  })

  it('ignores IME composing keystrokes on TagInput/Select and tracks standalone PageHeader sticky scroll', async () => {
    const [tags, setTags] = createSignal<string[]>([])
    const onSelect = vi.fn()
    vi.stubGlobal('scrollY', 0)

    const { container } = render(() => (
      <>
        <PageHeader sticky title="Standalone" />
        <TagInput values={tags()} onChange={setTags} ariaLabel="IMETags" />
        <Select
          value="a"
          onChange={onSelect}
          options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]}
          ariaLabel="IMESelect"
        />
      </>
    ))

    const header = container.querySelector('header')!
    expect(header.getAttribute('data-scrolled')).toBeNull()
    vi.stubGlobal('scrollY', 24)
    fireEvent.scroll(window)
    expect(header.getAttribute('data-scrolled')).toBe('true')

    const tagInput = container.querySelector('input[aria-label="IMETags"]') as HTMLInputElement
    fireEvent.input(tagInput, { target: { value: 'pinyin' } })
    fireEvent.keyDown(tagInput, { key: 'Enter', isComposing: true })
    expect(tags()).toEqual([])
    fireEvent.keyDown(tagInput, { key: 'Enter', isComposing: false })
    expect(tags()).toEqual(['pinyin'])

    const combo = within(document.body).getByRole('combobox')
    fireEvent.click(combo)
    await Promise.resolve()
    fireEvent.keyDown(window, { key: 'ArrowDown', isComposing: true })
    fireEvent.keyDown(window, { key: 'Enter', isComposing: true })
    expect(onSelect).not.toHaveBeenCalled()
    expect(combo.getAttribute('aria-expanded')).toBe('true')
  })
})

describe('Phase 2 FormField context & input/selection enhancements', () => {
  it('auto-links FormField id, describedBy and invalid across Input, Textarea, NumberInput, Select, TagInput, Slider, Switch and Checkbox', () => {
    const { container } = render(() => (
      <div class="space-y-4">
        <FormField label="Username" error="Too short">
          <Input value="ab" onInput={() => {}} maxLength={4} autoComplete="username" />
        </FormField>
        <FormField label="Bio" hint="Max 10 chars">
          <Textarea value="0123456789" maxLength={10} showCount resize="none" onInput={() => {}} />
        </FormField>
        <FormField label="Port" error="Out of range">
          <NumberInput value={80} onChange={() => {}} />
        </FormField>
        <FormField label="Role" error="Required role">
          <Select value="" onChange={() => {}} options={[{ value: 'admin', label: 'Admin' }]} />
        </FormField>
        <FormField label="Tags" hint="Comma separated">
          <TagInput values={['a']} onChange={() => {}} />
        </FormField>
        <FormField label="Volume" hint="0-100">
          <Slider value={40} onChange={() => {}} />
        </FormField>
        <FormField label="Enabled" hint="Toggle service">
          <Switch checked={false} onChange={() => {}} />
        </FormField>
        <FormField label="Agree" error="Must agree">
          <Checkbox checked={false} onChange={() => {}} />
        </FormField>
      </div>
    ))

    const labels = Array.from(container.querySelectorAll('label[for]')) as HTMLLabelElement[]
    // Username -> Input
    const usernameInput = document.getElementById(labels[0].htmlFor) as HTMLInputElement
    expect(usernameInput.tagName).toBe('INPUT')
    expect(usernameInput.getAttribute('aria-invalid')).toBe('true')
    expect(usernameInput.getAttribute('autocomplete')).toBe('username')
    const errId0 = usernameInput.getAttribute('aria-describedby')!
    expect(document.getElementById(errId0)?.textContent).toBe('Too short')

    // Bio -> Textarea with resize-none & text-danger count at maxLength
    const bioTextarea = document.getElementById(labels[1].htmlFor) as HTMLTextAreaElement
    expect(bioTextarea.tagName).toBe('TEXTAREA')
    expect(bioTextarea.className).toContain('resize-none')
    expect(bioTextarea.getAttribute('aria-invalid')).toBeNull()
    expect(document.getElementById(bioTextarea.getAttribute('aria-describedby')!)?.textContent).toBe('Max 10 chars')
    expect(bioTextarea.parentElement?.querySelector('.text-danger')?.textContent).toContain('10 / 10')

    // Port -> NumberInput
    const portInput = document.getElementById(labels[2].htmlFor) as HTMLInputElement
    expect(portInput.type).toBe('number')
    expect(portInput.getAttribute('aria-invalid')).toBe('true')
    expect(portInput.getAttribute('aria-describedby')).toBeTruthy()

    // Role -> Select combobox
    const roleBtn = document.getElementById(labels[3].htmlFor)!
    expect(roleBtn.getAttribute('role')).toBe('combobox')
    expect(roleBtn.getAttribute('aria-invalid')).toBe('true')
    expect(roleBtn.getAttribute('aria-describedby')).toBeTruthy()

    // Tags -> TagInput
    const tagInput = document.getElementById(labels[4].htmlFor) as HTMLInputElement
    expect(document.getElementById(tagInput.getAttribute('aria-describedby')!)?.textContent).toBe('Comma separated')

    // Volume -> Slider
    const slider = document.getElementById(labels[5].htmlFor) as HTMLInputElement
    expect(slider.type).toBe('range')
    expect(document.getElementById(slider.getAttribute('aria-describedby')!)?.textContent).toBe('0-100')

    // Enabled -> Switch
    const sw = document.getElementById(labels[6].htmlFor)!
    expect(sw.getAttribute('role')).toBe('switch')
    expect(document.getElementById(sw.getAttribute('aria-describedby')!)?.textContent).toBe('Toggle service')

    // Agree -> Checkbox
    const cb = document.getElementById(labels[7].htmlFor) as HTMLInputElement
    expect(cb.type).toBe('checkbox')
    expect(cb.getAttribute('aria-invalid')).toBe('true')
  })

  it('supports Input onChange/ref, Select searchable/clearable/disabled/Home/End, Switch label, Segmented disabled/Home/End & TagInput paste split', async () => {
    let inputEl: HTMLInputElement | undefined
    const onInputChange = vi.fn()
    const [sel, setSel] = createSignal('b')
    const [seg, setSeg] = createSignal('s1')
    const [sw, setSw] = createSignal(false)
    const [tags, setTags] = createSignal<string[]>([])
    const [noSplitTags, setNoSplitTags] = createSignal<string[]>([])

    const { getByRole, getByText, container } = render(() => (
      <div>
        <Input
          ref={el => { inputEl = el }}
          value=""
          ariaLabel="CommitField"
          enterKeyHint="search"
          onChange={onInputChange}
        />
        <Select
          value={sel()}
          onChange={setSel}
          placeholder="请选择..."
          searchable
          clearable
          ariaLabel="EnhancedSelect"
          options={[
            { value: 'a', label: 'Alpha', disabled: true },
            { value: 'b', label: 'Beta' },
            { value: 'c', label: 'Gamma' },
            { value: 'd', label: 'Delta', disabled: true },
          ]}
        />
        <Segmented
          value={seg()}
          onChange={setSeg}
          options={[
            { value: 's0', label: 'Zero', disabled: true },
            { value: 's1', label: 'One' },
            { value: 's2', label: 'Two' },
            { value: 's3', label: 'Three', disabled: true },
          ]}
        />
        <Switch checked={sw()} onChange={setSw} label="Enable feature" class="ml-2" />
        <TagInput values={tags()} onChange={setTags} ariaLabel="PasteTags" />
        <TagInput values={noSplitTags()} onChange={setNoSplitTags} splitOnPaste={false} ariaLabel="NoSplitTags" />
      </div>
    ))

    // Input ref, enterkeyhint & onChange
    expect(inputEl).toBeInstanceOf(HTMLInputElement)
    expect(inputEl?.getAttribute('enterkeyhint')).toBe('search')
    fireEvent.change(inputEl!, { target: { value: 'committed' } })
    expect(onInputChange).toHaveBeenCalledWith('committed')

    // Select clearable clears without opening menu
    const combo = getByRole('combobox', { name: 'EnhancedSelect' })
    const clearSelectBtn = getByRole('button', { name: '清除' })
    fireEvent.click(clearSelectBtn)
    expect(sel()).toBe('')
    expect(combo.textContent).toContain('请选择...')
    expect(combo.getAttribute('aria-expanded')).toBe('false')

    // Select searchable even with 4 options, disabled skip + Home/End
    combo.focus()
    fireEvent.click(combo)
    await Promise.resolve()
    const body = within(document.body)
    const searchInput = body.getByPlaceholderText('搜索选项...') as HTMLInputElement
    expect(searchInput).toBeTruthy()
    // Home/End inside search input must not hijack cursor navigation
    searchInput.focus()
    const initialActive = combo.getAttribute('aria-activedescendant')
    const endAllowed = fireEvent.keyDown(searchInput, { key: 'End' })
    expect(endAllowed).toBe(true)
    expect(combo.getAttribute('aria-activedescendant')).toBe(initialActive)

    combo.focus()
    fireEvent.keyDown(window, { key: 'End' })
    fireEvent.keyDown(window, { key: 'Enter' })
    // Last enabled is 'c' because 'd' is disabled
    expect(sel()).toBe('c')

    combo.focus()
    fireEvent.click(combo)
    await Promise.resolve()
    fireEvent.keyDown(window, { key: 'Home' })
    fireEvent.keyDown(window, { key: 'Enter' })
    // First enabled is 'b' because 'a' is disabled
    expect(sel()).toBe('b')

    // Clicking disabled option does nothing
    fireEvent.click(combo)
    await Promise.resolve()
    fireEvent.click(body.getByRole('option', { name: 'Alpha' }))
    expect(sel()).toBe('b')
    expect(combo.getAttribute('aria-expanded')).toBe('true')
    fireEvent.keyDown(window, { key: 'Escape' })

    // Segmented disabled & Home/End
    const segTabs = Array.from(container.querySelectorAll('[role="tab"]')) as HTMLButtonElement[]
    expect(segTabs[0].disabled).toBe(true)
    fireEvent.click(segTabs[0])
    expect(seg()).toBe('s1')
    segTabs[1].focus()
    fireEvent.keyDown(segTabs[1], { key: 'End' })
    expect(seg()).toBe('s2')
    fireEvent.keyDown(segTabs[2], { key: 'Home' })
    expect(seg()).toBe('s1')

    // Switch label & custom class
    const switchBtn = getByRole('switch')
    expect(switchBtn.parentElement?.className).toContain('ml-2')
    fireEvent.click(getByText('Enable feature'))
    expect(sw()).toBe(true)

    // TagInput container click focus + paste split
    const tagInput = container.querySelector('input[aria-label="PasteTags"]') as HTMLInputElement
    const focusSpy = vi.spyOn(tagInput, 'focus')
    fireEvent.click(tagInput.parentElement!)
    expect(focusSpy).toHaveBeenCalled()
    fireEvent.paste(tagInput, {
      clipboardData: { getData: () => 'foo, bar\nbaz' },
    })
    expect(tags()).toEqual(['foo', 'bar', 'baz'])

    const noSplitInput = container.querySelector('input[aria-label="NoSplitTags"]') as HTMLInputElement
    fireEvent.paste(noSplitInput, {
      clipboardData: { getData: () => 'foo,bar' },
    })
    expect(noSplitTags()).toEqual([])
  })
})
