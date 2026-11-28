import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import {
  Accordion,
  Breadcrumb,
  Button,
  CircularProgress,
  CodeBlock,
  CopyButton,
  DataTable,
  Divider,
  Drawer,
  DropdownMenu,
  KeyValue,
  NumberInput,
  Pagination,
  Progress,
  RadioGroup,
  StatCard,
  Tabs,
  TagInput,
  Tooltip,
} from '../../index'

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
})

describe('Drawer & DropdownMenu & Tooltip', () => {
  it('opens Drawer on specified side and closes on Escape', () => {
    const onClose = vi.fn()
    render(() => (
      <Drawer open side="left" onClose={onClose} title="Inspector">
        <span>Details</span>
      </Drawer>
    ))
    const dialog = within(document.body).getByRole('dialog')
    expect(dialog.textContent).toContain('Details')
    expect(dialog.className).toContain('animate-drawer-slide-in-left')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('opens DropdownMenu and triggers item callback', () => {
    const onSelect = vi.fn()
    render(() => (
      <DropdownMenu
        trigger={<Button>Menu</Button>}
        items={[
          { label: 'Rename', onSelect },
          { divider: true },
          { label: 'Disabled', disabled: true, onSelect },
        ]}
      />
    ))
    const body = within(document.body)
    fireEvent.click(body.getByRole('button', { name: 'Menu' }))
    const menu = body.getByRole('menu')
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Rename' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(body.queryByRole('menu')).toBeNull()
  })

  it('shows Tooltip on focus and hides on blur', () => {
    const { getByRole } = render(() => (
      <Tooltip content="Extra context">
        <button type="button">Trigger</button>
      </Tooltip>
    ))
    const btn = getByRole('button', { name: 'Trigger' })
    const body = within(document.body)
    expect(body.queryByRole('tooltip')).toBeNull()
    fireEvent.focusIn(btn)
    expect(body.getByRole('tooltip').textContent).toContain('Extra context')
    fireEvent.focusOut(btn)
    expect(body.queryByRole('tooltip')).toBeNull()
  })
})

describe('Tabs, Pagination, Breadcrumb & Navigation', () => {
  it('supports keyboard ArrowRight navigation in Tabs', () => {
    const [tab, setTab] = createSignal<'a' | 'b'>('a')
    const { getAllByRole } = render(() => (
      <Tabs
        value={tab()}
        onChange={setTab}
        items={[
          { value: 'a', label: 'First' },
          { value: 'b', label: 'Second' },
        ]}
      />
    ))
    const tabs = getAllByRole('tab')
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' })
    expect(tab()).toBe('b')
  })

  it('navigates pages in Pagination and renders Breadcrumb', () => {
    const [page, setPage] = createSignal(2)
    const onCrumb = vi.fn()
    const { getByRole, getByText } = render(() => (
      <>
        <Pagination page={page()} totalPages={5} showSummary onChange={setPage} />
        <Breadcrumb items={[{ label: 'Root', onClick: onCrumb }, { label: 'Leaf' }]} />
      </>
    ))
    fireEvent.click(getByRole('button', { name: '下一页' }))
    expect(page()).toBe(3)
    fireEvent.click(getByText('Root'))
    expect(onCrumb).toHaveBeenCalledTimes(1)
  })
})

describe('RadioGroup, TagInput, NumberInput & Progress', () => {
  it('selects RadioGroup option and clamps NumberInput', () => {
    const [radio, setRadio] = createSignal('a')
    const [num, setNum] = createSignal(1)
    const { getByLabelText, getByRole } = render(() => (
      <>
        <RadioGroup
          value={radio()}
          onChange={setRadio}
          options={[
            { value: 'a', label: 'Option A' },
            { value: 'b', label: 'Option B' },
          ]}
        />
        <NumberInput value={num()} onChange={setNum} min={1} max={3} />
      </>
    ))
    fireEvent.click(getByLabelText('Option B'))
    expect(radio()).toBe('b')

    const decBtn = getByRole('button', { name: '减少' }) as HTMLButtonElement
    const incBtn = getByRole('button', { name: '增加' }) as HTMLButtonElement
    expect(decBtn.disabled).toBe(true)
    fireEvent.click(incBtn)
    expect(num()).toBe(2)
  })

  it('adds, deduplicates, and removes tags in TagInput', () => {
    const [tags, setTags] = createSignal(['qoder-cn'])
    const { container, getByText } = render(() => (
      <TagInput values={tags()} onChange={setTags} suggestions={[{ value: 'codebuddy-cn' }, { value: 'qoder-cn' }]} />
    ))
    const input = container.querySelector('input')!
    fireEvent.input(input, { target: { value: 'QODER-CN' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(tags()).toEqual(['qoder-cn'])

    fireEvent.click(getByText('+ codebuddy-cn'))
    expect(tags()).toEqual(['qoder-cn', 'codebuddy-cn'])
  })

  it('renders Progress & CircularProgress attributes', () => {
    const { getAllByRole } = render(() => (
      <>
        <Progress value={40} max={100} label="Upload" showValue />
        <CircularProgress value={75} label="Quota" />
      </>
    ))
    const bars = getAllByRole('progressbar')
    expect(bars[0].getAttribute('aria-valuenow')).toBe('40')
    expect(bars[1].getAttribute('aria-valuenow')).toBe('75')
  })
})

describe('DataTable, CodeBlock, Accordion, StatCard, KeyValue, Divider & CopyButton', () => {
  it('renders DataTable sorting, empty state, CodeBlock, Accordion and StatCard', () => {
    const onSort = vi.fn()
    const [rows, setRows] = createSignal([{ name: 'qoder-cn', ms: 120 }])
    const { getByText } = render(() => (
      <>
        <Divider label="Stats" />
        <StatCard label="Total" value="42" trend={{ label: '+5%', tone: 'green' }} />
        <KeyValue items={[{ label: 'Key', value: 'Val' }]} />
        <CodeBlock title="JSON" language="json" code='{"ok":true}' />
        <CopyButton text="abc" label="Copy ID" />
        <Accordion items={[{ id: 'q1', title: 'Question', content: 'Answer text' }]} />
        <DataTable
          columns={[
            { key: 'name', header: 'Name', cell: r => r.name },
            { key: 'ms', header: 'Latency', sortable: true, cell: r => `${r.ms}ms` },
          ]}
          data={rows()}
          sortBy="ms"
          sortDir="asc"
          onSort={onSort}
          emptyMessage="No rows"
        />
      </>
    ))

    fireEvent.click(getByText('Latency'))
    expect(onSort).toHaveBeenCalledWith('ms', 'desc')

    fireEvent.click(getByText('Question'))
    expect(getByText('Answer text')).toBeTruthy()

    setRows([])
    expect(getByText('No rows')).toBeTruthy()
  })
})
