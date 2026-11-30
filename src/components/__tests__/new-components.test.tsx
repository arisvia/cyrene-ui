import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import {
  Accordion,
  BackToTop,
  Breadcrumb,
  Button,
  CircularProgress,
  CodeBlock,
  CopyButton,
  Descriptions,
  Divider,
  Drawer,
  Dropdown,
  NumberInput,
  Pagination,
  Progress,
  RadioGroup,
  SaveBar,
  StatCard,
  Table,
  Tabs,
  TagInput,
  Tooltip,
} from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('Drawer & Dropdown & Tooltip', () => {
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

  it('opens Dropdown and triggers item callback', () => {
    const onSelect = vi.fn()
    render(() => (
      <Dropdown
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
  it('supports keyboard ArrowRight navigation in Tabs and moves focus cleanly', () => {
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
    tabs[0].focus()
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' })
    expect(tab()).toBe('b')
    expect(document.activeElement).toBe(tabs[1])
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

  it('renders Pagination compact mode with inline summary only and navigates pages', () => {
    const [page, setPage] = createSignal(2)
    const { getByRole, getByText, queryByRole, getAllByText } = render(() => (
      <Pagination page={page()} totalPages={5} showSummary compact onChange={setPage} />
    ))
    expect(getAllByText('2 / 5')).toHaveLength(1)
    expect(queryByRole('button', { name: '1' })).toBeNull()
    expect(queryByRole('button', { name: '5' })).toBeNull()
    fireEvent.click(getByRole('button', { name: '上一页' }))
    expect(page()).toBe(1)
    expect(getByText('1 / 5')).toBeTruthy()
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

describe('Table, CodeBlock, Accordion, StatCard, Descriptions, Divider & CopyButton', () => {
  it('renders Table sorting, empty state, CodeBlock, Accordion and StatCard', () => {
    const onSort = vi.fn()
    const [rows, setRows] = createSignal([{ name: 'qoder-cn', ms: 120 }])
    const { getByText } = render(() => (
      <>
        <Divider label="Stats" />
        <StatCard label="Total" value="42" trend={{ label: '+5%', tone: 'green' }} />
        <Descriptions items={[{ label: 'Key', value: 'Val' }]} />
        <CodeBlock title="JSON" language="json" code='{"ok":true}' />
        <CopyButton text="abc" label="Copy ID" />
        <Accordion items={[{ id: 'q1', title: 'Question', content: 'Answer text' }]} />
        <Table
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

  it('syncs CopyButton icon-only title with ariaLabel/title prop and switches to copied text', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    })

    const { getByRole } = render(() => (
      <>
        <CopyButton text="secret-key" ariaLabel="复制密钥" />
        <CopyButton text="cmd" title="复制命令" />
      </>
    ))

    const keyBtn = getByRole('button', { name: '复制密钥' })
    expect(keyBtn.getAttribute('title')).toBe('复制密钥')
    fireEvent.click(keyBtn)
    await Promise.resolve()
    await Promise.resolve()
    expect(keyBtn.getAttribute('title')).toBe('已复制')

    const cmdBtn = getByRole('button', { name: '复制命令' })
    expect(cmdBtn.getAttribute('title')).toBe('复制命令')
    fireEvent.click(cmdBtn)
    await Promise.resolve()
    await Promise.resolve()
    expect(cmdBtn.getAttribute('title')).toBe('已复制')
  })

  it('preserves Table DOM rows via keyField, isolates interactive child clicks, supports Enter on row, and cancels pending CopyButton timer on unmount', async () => {
    const [rows, setRows] = createSignal([
      { id: 'r1', name: 'Node A', ms: 10 },
      { id: 'r2', name: 'Node B', ms: 20 },
    ])
    const onRowClick = vi.fn()
    const onCopied = vi.fn()
    let resolveCopy!: () => void
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn(() => new Promise<void>(r => { resolveCopy = r })) },
    })

    const { container, getByRole, unmount } = render(() => (
      <>
        <Table
          keyField="id"
          data={rows()}
          onRowClick={onRowClick}
          columns={[
            { key: 'name', header: 'Name', cell: r => r.name },
            { key: 'ms', header: 'MS', cell: r => `${r.ms}` },
            { key: 'act', header: 'Act', cell: r => <button type="button">Edit {r.id}</button> },
          ]}
        />
        <CopyButton text="pending" onCopied={onCopied} ariaLabel="AsyncCopy" />
      </>
    ))

    const firstTr = container.querySelector('tbody tr') as HTMLTableRowElement
    expect(firstTr.textContent).toContain('Node A')

    // Recreate objects with same keyField id -> existing <tr> node is preserved
    setRows([
      { id: 'r1', name: 'Node A*', ms: 15 },
      { id: 'r2', name: 'Node B', ms: 20 },
    ])
    expect(container.querySelector('tbody tr')).toBe(firstTr)
    expect(firstTr.textContent).toContain('Node A*')
    expect(firstTr.textContent).toContain('15')

    // Interactive button click inside row must not trigger onRowClick
    fireEvent.click(getByRole('button', { name: 'Edit r1' }))
    expect(onRowClick).not.toHaveBeenCalled()

    // Direct row click & Enter trigger onRowClick with latest row data
    fireEvent.click(firstTr.querySelector('td')!)
    expect(onRowClick).toHaveBeenCalledTimes(1)
    expect(onRowClick).toHaveBeenCalledWith({ id: 'r1', name: 'Node A*', ms: 15 })

    firstTr.focus()
    fireEvent.keyDown(firstTr, { key: 'Enter' })
    expect(onRowClick).toHaveBeenCalledTimes(2)

    // Unmount while clipboard promise is still pending -> no post-unmount callback/timer
    fireEvent.click(getByRole('button', { name: 'AsyncCopy' }))
    unmount()
    resolveCopy()
    await Promise.resolve()
    await Promise.resolve()
    expect(onCopied).not.toHaveBeenCalled()
  })
})

describe('Phase 2 Surface, DataDisplay, Navigation & SaveBar/BackToTop enhancements', () => {
  it('uses interactive InfoTip on StatCard without triggering card onClick, and supports Descriptions span={3}', () => {
    const onCardClick = vi.fn()
    const { container, getByRole, getByText } = render(() => (
      <div>
        <StatCard
          label="Active Nodes"
          value={42}
          hint="Healthy edge nodes"
          onClick={onCardClick}
        />
        <Descriptions
          columns={3}
          items={[
            { label: 'One', value: 'v1', span: 1 },
            { label: 'Two', value: 'v2', span: 2 },
            { label: 'Full', value: 'v3', span: 3 },
          ]}
        />
      </div>
    ))

    const tipBtn = getByRole('button', { name: 'Healthy edge nodes' })
    fireEvent.click(tipBtn)
    expect(onCardClick).not.toHaveBeenCalled()
    expect(within(document.body).getByRole('tooltip').textContent).toContain('Healthy edge nodes')

    fireEvent.click(getByText('Active Nodes'))
    expect(onCardClick).toHaveBeenCalledTimes(1)

    const descCells = Array.from(container.querySelectorAll('dl > div'))
    expect(descCells[0].className).not.toContain('col-span')
    expect(descCells[1].className).toContain('sm:col-span-2')
    expect(descCells[1].className).not.toContain('lg:col-span-3')
    expect(descCells[2].className).toContain('sm:col-span-2')
    expect(descCells[2].className).toContain('lg:col-span-3')
  })

  it('supports Table stickyHeader, maxHeight, selectedKey/isRowSelected & custom emptyState', () => {
    const [rows, setRows] = createSignal([
      { id: '1', name: 'Row 1' },
      { id: '2', name: 'Row 2' },
    ])
    const { container, queryByText } = render(() => (
      <Table
        keyField="id"
        data={rows()}
        stickyHeader
        maxHeight="240px"
        selectedKey="2"
        emptyState={<div>No matching nodes</div>}
        columns={[{ key: 'name', header: 'Name', cell: r => r.name }]}
      />
    ))

    const wrapper = container.firstElementChild as HTMLElement
    expect(wrapper.style.maxHeight).toBe('240px')
    expect(wrapper.className).toContain('overflow-y-auto')
    expect(container.querySelector('thead')!.className).toContain('sticky')

    const bodyRows = container.querySelectorAll('tbody tr')
    expect(bodyRows[0].getAttribute('aria-selected')).toBe('false')
    expect(bodyRows[1].getAttribute('aria-selected')).toBe('true')
    expect(bodyRows[1].className).toContain('bg-accent/10')

    setRows([])
    expect(queryByText('No matching nodes')).toBeTruthy()
  })

  it('supports controlled Accordion with ARIA controls/labelledby and Tabs Home/End shortcuts', () => {
    const [openIds, setOpenIds] = createSignal<string[]>(['a1'])
    const [tab, setTab] = createSignal('t2')

    const { getByRole, container } = render(() => (
      <div>
        <Accordion
          openIds={openIds()}
          onOpenChange={setOpenIds}
          items={[
            { id: 'a1', title: 'First Section', content: 'Content 1' },
            { id: 'a2', title: 'Second Section', content: 'Content 2' },
          ]}
        />
        <Tabs
          value={tab()}
          onChange={setTab}
          items={[
            { value: 't0', label: 'Disabled Start', disabled: true },
            { value: 't1', label: 'Alpha' },
            { value: 't2', label: 'Beta' },
            { value: 't2b', label: 'Gamma' },
            { value: 't3', label: 'Disabled End', disabled: true },
          ]}
        />
      </div>
    ))

    const btn1 = getByRole('button', { name: 'First Section' })
    const btn2 = getByRole('button', { name: 'Second Section' })
    const region = container.querySelector('[role="region"]')!
    expect(btn1.getAttribute('aria-expanded')).toBe('true')
    expect(btn1.getAttribute('aria-controls')).toBe(region.id)
    expect(region.getAttribute('aria-labelledby')).toBe(btn1.id)
    expect(btn2.getAttribute('aria-controls')).toBeNull()

    fireEvent.click(btn2)
    expect(openIds()).toEqual(['a2'])

    const tabBtns = container.querySelectorAll('[role="tab"]') as NodeListOf<HTMLButtonElement>
    tabBtns[2].focus()
    fireEvent.keyDown(tabBtns[2], { key: 'Home' })
    expect(tab()).toBe('t1')

    fireEvent.keyDown(tabBtns[1], { key: 'End' })
    expect(tab()).toBe('t2b')
  })

  it('shifts BackToTop above active SaveBar to prevent bottom-right overlap', () => {
    const [dirty, setDirty] = createSignal(false)
    vi.stubGlobal('scrollY', 400)

    const { container } = render(() => (
      <>
        <BackToTop threshold={100} />
        <SaveBar show={dirty()} onSave={() => {}} />
      </>
    ))

    const backBtn = container.querySelector('button[aria-label="回到顶部"]')!
    const backWrapper = backBtn.parentElement!
    expect(backWrapper.className).toContain('bottom-6')

    setDirty(true)
    expect(backWrapper.className).toContain('bottom-22')
    expect(backWrapper.className).not.toContain('bottom-6')

    setDirty(false)
    expect(backWrapper.className).toContain('bottom-6')
  })
})
