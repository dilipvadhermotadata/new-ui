import { describe, it, expect } from 'vitest'
import { useAiPanelMode } from '../useAiPanelMode'

describe('useAiPanelMode', () => {
  it('returns expected API', () => {
    const pm = useAiPanelMode()
    expect(pm).toHaveProperty('isPanelMode')
    expect(pm).toHaveProperty('isOpen')
    expect(pm).toHaveProperty('isPanelActive')
    expect(pm).toHaveProperty('setIsPanelMode')
    expect(pm).toHaveProperty('setIsOpen')
    expect(pm).toHaveProperty('toggleOpen')
    expect(pm).toHaveProperty('togglePanelMode')
  })

  it('setIsPanelMode changes isPanelMode', () => {
    const pm = useAiPanelMode()
    pm.setIsPanelMode(true)
    expect(pm.isPanelMode.value).toBe(true)
    pm.setIsPanelMode(false)
    expect(pm.isPanelMode.value).toBe(false)
  })

  it('setIsOpen changes isOpen', () => {
    const pm = useAiPanelMode()
    pm.setIsOpen(true)
    expect(pm.isOpen.value).toBe(true)
    pm.setIsOpen(false)
    expect(pm.isOpen.value).toBe(false)
  })

  it('toggleOpen toggles isOpen', () => {
    const pm = useAiPanelMode()
    pm.setIsOpen(false)
    pm.toggleOpen()
    expect(pm.isOpen.value).toBe(true)
    pm.toggleOpen()
    expect(pm.isOpen.value).toBe(false)
  })

  it('togglePanelMode toggles isPanelMode', () => {
    const pm = useAiPanelMode()
    pm.setIsPanelMode(false)
    pm.togglePanelMode()
    expect(pm.isPanelMode.value).toBe(true)
  })

  it('isPanelActive returns correct value', () => {
    const pm = useAiPanelMode()
    pm.setIsPanelMode(true)
    pm.setIsOpen(true)
    expect(pm.isPanelActive()).toBe(true)
    pm.setIsOpen(false)
    expect(pm.isPanelActive()).toBe(false)
  })
})
