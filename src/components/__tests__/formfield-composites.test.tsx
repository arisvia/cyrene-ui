import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@solidjs/testing-library'
import { FormField, RadioGroup, Segmented } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('FormField association for composite controls', () => {
  it('wires id and description to RadioGroup and Segmented containers', () => {
    const { getByRole } = render(() => (
      <>
        <FormField label="Mode" hint="Pick a mode">
          <RadioGroup value="a" onChange={() => {}} options={[{ value: 'a', label: 'A' }]} />
        </FormField>
        <FormField label="View" error="Required">
          <Segmented value="x" onChange={() => {}} options={[{ value: 'x', label: 'X' }]} />
        </FormField>
      </>
    ))
    const group = getByRole('radiogroup')
    expect(group.id).toBeTruthy()
    expect(document.querySelector(`label[for="${group.id}"]`)?.textContent).toContain('Mode')
    expect(document.getElementById(group.getAttribute('aria-describedby')!)?.textContent).toContain('Pick a mode')

    const tablist = getByRole('tablist')
    expect(tablist.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(tablist.getAttribute('aria-describedby')!)?.textContent).toContain('Required')
  })
})
