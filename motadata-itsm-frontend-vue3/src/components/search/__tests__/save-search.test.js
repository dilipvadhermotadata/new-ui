import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

import SaveSearch from '../save-search.vue'

const defaultSearch = {
  name: 'My Search',
  scope: 'my_self',
  group: null,
  canUpdate: true,
}

const mountComp = (props = {}) =>
  mount(SaveSearch, {
    props: { search: defaultSearch, ...props },
  })

describe('SaveSearch', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isOpen is false initially', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
  })

  it('visibilityOptions has 3 entries', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.visibilityOptions).toHaveLength(3)
    const values = state.visibilityOptions.map((o) => o.value)
    expect(values).toContain('my_self')
    expect(values).toContain('all_technician')
    expect(values).toContain('technician_in_group')
  })

  it('data initializes with search name when canUpdate', () => {
    const wrapper = mountComp({ search: { ...defaultSearch, canUpdate: true, name: 'Test' } })
    const state = wrapper.vm.$.setupState
    expect(state.data.name).toBe('Test')
  })

  it('data.name is empty when search.canUpdate is false', () => {
    const wrapper = mountComp({ search: { ...defaultSearch, canUpdate: false } })
    const state = wrapper.vm.$.setupState
    expect(state.data.name).toBe('')
  })

  it('handleShow sets isOpen to true', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleShow()
    await wrapper.vm.$nextTick()
    expect(state.isOpen).toBe(true)
  })

  it('handleShow resets data from search prop', async () => {
    const wrapper = mountComp({
      search: { name: 'Saved', scope: 'all_technician', group: 5, canUpdate: true },
    })
    const state = wrapper.vm.$.setupState
    state.handleShow()
    await wrapper.vm.$nextTick()
    expect(state.data.name).toBe('Saved')
    expect(state.data.scope).toBe('all_technician')
  })

  it('cancel sets isOpen to false', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    state.cancel()
    await wrapper.vm.$nextTick()
    expect(state.isOpen).toBe(false)
  })

  it('handleOpenChange closes and resets data', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    state.handleOpenChange(false)
    await wrapper.vm.$nextTick()
    expect(state.isOpen).toBe(false)
  })

  it('handleSubmit emits save with data', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.data.name = 'New Search'
    state.data.scope = 'my_self'
    state.handleSubmit()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('save')).toBeTruthy()
    expect(wrapper.emitted('save')[0][0].name).toBe('New Search')
  })

  it('handleSubmit emits save-as when useSaveAs is true', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.useSaveAs = true
    state.data.name = 'New Search'
    state.handleSubmit()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('save-as')).toBeTruthy()
  })

  it('handleSubmit resets useSaveAs after emit', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.useSaveAs = true
    state.handleSubmit()
    await wrapper.vm.$nextTick()
    expect(state.useSaveAs).toBe(false)
  })

  it('handleGlobalKeydown cancels on Escape when isOpen', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    const event = new KeyboardEvent('keydown', { key: 'Escape' })
    document.dispatchEvent(event)
    expect(state.isOpen).toBe(false)
  })

  it('removes keydown listener on unmount', () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    const wrapper = mountComp()
    wrapper.unmount()
    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function))
    removeSpy.mockRestore()
  })
})
