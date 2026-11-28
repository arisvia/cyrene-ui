import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import {
  Alert,
  Button,
  Checkbox,
  Empty,
  Field,
  FileUpload,
  Hint,
  IconButton,
  Input,
  Modal,
  NumberInput,
  PageHeader,
  Segmented,
  SegmentedControl,
  Select,
  Slider,
  TabTransition,
  TagInput,
  Textarea,
  Toggle,
} from '../../index'

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
})

describe('Button & IconButton', () => {
  it('renders loading state disabled and aria-busy', () => {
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

describe('Input, Textarea & Field', () => {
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

  it('renders Field with error state without wrapping controls in <label>', () => {
    const { container, getByRole } = render(() => (
      <Field label="Token" for="tok-input" required error="Token is required">
        <Input id="tok-input" value="" invalid />
      </Field>
    ))
    expect(container.querySelector('label')?.getAttribute('for')).toBe('tok-input')
    expect(getByRole('alert').textContent).toContain('Token is required')
  })
})

describe('Select keyboard navigation', () => {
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

  it('supports SegmentedControl keyboard arrows, Segmented alias, and invalid flags on NumberInput/TagInput', () => {
    const [seg, setSeg] = createSignal<'x' | 'y'>('x')
    expect(Segmented).toBe(SegmentedControl)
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
})

describe('Checkbox, Toggle & Slider', () => {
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
    const { getByRole } = render(() => <Toggle ariaLabel="Switch" checked={false} onChange={onChange} />)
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

describe('Modal, Alert, Empty, Hint, FileUpload & TabTransition', () => {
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

  it('renders Empty, Hint, FileUpload and TabTransition', () => {
    const [tab] = createSignal<'a' | 'b'>('a')
    const { getByText, getByRole } = render(() => (
      <>
        <Empty message="Nothing here" />
        <Hint text="Helpful tip" />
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
})
