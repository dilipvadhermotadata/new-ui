import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'gid-1') }))
vi.mock('@/utils/color', () => ({ hexToRgbA: vi.fn(() => 'rgba(1,2,3,0.2)') }))
vi.mock('@/data/ai-bot', () => ({
  allowedMultipleChildBrains: [],
  disAllowedChildren: ['response'],
  dropOnlyOnLast: ['action'],
  chatBrainType: { ERROR_RESPONSE: 'error_response', SUCESS_RESPONSE: 'success_response' },
}))
vi.mock('../../utils', () => ({
  brainConfig: { WIDTH: 100, HEIGHT: 50 },
  getBrainPosition: vi.fn((b) => ({
    x: 10,
    y: 20,
    data: b.data || {},
    children: b.children || [],
  })),
  availableControls: [
    { type: 'text', icon: 'text', color: '#aaa' },
    { type: 'start', icon: 'flag', color: '#000' },
  ],
}))

import Brain from '../brain.vue'

describe('Brain', () => {
  const canvasContext = {
    dragingControl: { control: { type: 'text' } },
    dropBrain: vi.fn(),
    setCurrentActiveBrain: vi.fn(),
    removeFlowBrain: vi.fn(),
  }

  const mountComp = (props = {}) =>
    mount(Brain, {
      props: {
        brain: { data: { name: 'My Brain', type: 'text' }, children: [] },
        canDelete: true,
        ...props,
      },
      global: {
        provide: { canvasContext },
      },
    })

  it('renders without errors', () => {
    expect(mountComp().exists()).toBe(true)
  })

  it('shows brain data name', () => {
    expect(mountComp().text()).toContain('My Brain')
  })

  it('renders delete icon when canDelete', () => {
    const w = mountComp({ canDelete: true })
    expect(w.find('.remove-action').exists()).toBe(true)
  })

  it('hides delete icon when canDelete false', () => {
    const w = mountComp({ canDelete: false })
    expect(w.find('.remove-action').exists()).toBe(false)
  })

  it('hides delete icon for ERROR_RESPONSE type', () => {
    const w = mountComp({
      brain: { data: { type: 'error_response', name: 'E' }, children: [] },
    })
    expect(w.find('.remove-action').exists()).toBe(false)
  })

  it('drop calls dropBrain on canvasContext', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.drop({})
    expect(canvasContext.dropBrain).toHaveBeenCalled()
    expect(state.tryToDrop).toBe(false)
  })

  it('allowDrop sets allowToDrop true', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    const ev = { preventDefault: vi.fn() }
    state.allowDrop(ev)
    expect(state.allowToDrop).toBe(true)
    expect(ev.preventDefault).toHaveBeenCalled()
  })

  it('allowDrop returns early for dropOnlyOnLast with children', () => {
    canvasContext.dragingControl.control.type = 'action'
    const w = mountComp({
      brain: { data: { name: 'B', type: 'text' }, children: [{ id: 1 }] },
    })
    const state = w.vm.$.setupState
    const ev = { preventDefault: vi.fn() }
    state.allowDrop(ev)
    expect(state.allowToDrop).toBe(true)
    expect(ev.preventDefault).not.toHaveBeenCalled()
    // restore
    canvasContext.dragingControl.control.type = 'text'
  })

  it('allowDrop returns early for disAllowedChildren', () => {
    const w = mountComp({
      brain: { data: { name: 'B', type: 'response' }, children: [] },
    })
    const state = w.vm.$.setupState
    const ev = { preventDefault: vi.fn() }
    state.allowDrop(ev)
    expect(ev.preventDefault).not.toHaveBeenCalled()
  })

  it('handleBrainClick calls setCurrentActiveBrain', () => {
    const w = mountComp()
    w.vm.$.setupState.handleBrainClick()
    expect(canvasContext.setCurrentActiveBrain).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'My Brain' })
    )
  })

  it('dragenter sets tryToDrop to true', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.dragenter()
    expect(state.tryToDrop).toBe(true)
  })

  it('dragleave sets tryToDrop to false', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.dragenter()
    state.dragleave()
    expect(state.tryToDrop).toBe(false)
  })

  it('handleRemove calls removeFlowBrain', () => {
    const w = mountComp()
    w.vm.$.setupState.handleRemove()
    expect(canvasContext.removeFlowBrain).toHaveBeenCalled()
  })

  it('currentControl computed matches by type', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.currentControl).toBeDefined()
    expect(state.currentControl.type).toBe('text')
  })

  it('currentControl falls back to start control', () => {
    const w = mountComp({ brain: { data: { type: 'start', name: 'S' }, children: [] } })
    const state = w.vm.$.setupState
    expect(state.currentControl.type).toBe('start')
  })

  it('showRemoveConfirmModal toggles', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.showRemoveConfirmModal = true
    expect(state.showRemoveConfirmModal).toBe(true)
  })
})
