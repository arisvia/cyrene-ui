import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@solidjs/testing-library'
import { FileUpload } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('FileUpload drag & drop accept filter', () => {
  it('rejects dropped files that do not match accept and keeps highlight over children', () => {
    const onChange = vi.fn()
    const { getByRole } = render(() => <FileUpload accept=".json,image/*" onChange={onChange} />)
    const zone = getByRole('button')
    const child = zone.firstElementChild!

    fireEvent.dragOver(zone)
    expect(zone.className).toContain('border-accent')
    // happy-dom drops DragEvent.relatedTarget, so dispatch real MouseEvents to exercise the guard.
    zone.dispatchEvent(new MouseEvent('dragleave', { bubbles: true, relatedTarget: child }))
    expect(zone.className).toContain('border-accent')
    zone.dispatchEvent(new MouseEvent('dragleave', { bubbles: true, relatedTarget: document.body }))
    expect(zone.className).not.toContain('border-accent')

    const exe = new File(['x'], 'evil.exe', { type: 'application/x-msdownload' })
    fireEvent.drop(zone, { dataTransfer: { files: [exe] } })
    expect(onChange).not.toHaveBeenCalled()

    const png = new File(['x'], 'pic.png', { type: 'image/png' })
    fireEvent.drop(zone, { dataTransfer: { files: [png] } })
    expect(onChange).toHaveBeenCalledWith(png)

    const json = new File(['{}'], 'cfg.json', { type: '' })
    fireEvent.drop(zone, { dataTransfer: { files: [json] } })
    expect(onChange).toHaveBeenCalledWith(json)
  })

  it('accept="*/*" allows any dropped file', () => {
    const onChange = vi.fn()
    const { getByRole } = render(() => <FileUpload accept="*/*" onChange={onChange} />)
    const exe = new File(['x'], 'anything.exe', { type: 'application/x-msdownload' })
    fireEvent.drop(getByRole('button'), { dataTransfer: { files: [exe] } })
    expect(onChange).toHaveBeenCalledWith(exe)
  })
})
