import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getVariableApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createVariableApi: vi.fn(() => Promise.resolve({ id: 1, propKey: 'key', variable: 'val' })),
  updateVariableApi: vi.fn(() => Promise.resolve({ id: 1, propKey: 'key', variable: 'val' })),
  deleteVariableApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('../variable-form.vue', () => ({
  default: { name: 'VariableForm', template: '<div />' },
}))

import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../__tests__/slot-stubs'
import ManageVariableDrawer from '../manage-variable-drawer.vue'
import {
  getVariableApi,
  createVariableApi,
  updateVariableApi,
  deleteVariableApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'

describe('ManageVariableDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(ManageVariableDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('triggerDrawer opens the drawer after timeout', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(ManageVariableDrawer)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    wrapper.vm.triggerDrawer()
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleHide closes the drawer after timeout', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(ManageVariableDrawer)
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleHide()
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('fetchFn calls getVariableApi and returns data', async () => {
    const wrapper = shallowMount(ManageVariableDrawer)
    const result = await wrapper.vm.fetchFn(10, 0)
    expect(getVariableApi).toHaveBeenCalledWith(10, 0)
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('createVariable calls createVariableApi', async () => {
    const wrapper = shallowMount(ManageVariableDrawer)
    const data = { propKey: 'newKey', variable: 'newVal' }
    await wrapper.vm.createVariable(data)
    expect(createVariableApi).toHaveBeenCalledWith(data)
  })

  it('updateVariable calls updateVariableApi', async () => {
    const wrapper = shallowMount(ManageVariableDrawer)
    const data = { id: 1, propKey: 'key', variable: 'val' }
    await wrapper.vm.updateVariable(data)
    expect(updateVariableApi).toHaveBeenCalledWith(data)
  })

  it('deleteVariable calls deleteVariableApi with id', async () => {
    const wrapper = shallowMount(ManageVariableDrawer)
    await wrapper.vm.deleteVariable({ id: 42 })
    expect(deleteVariableApi).toHaveBeenCalledWith(42)
  })

  describe('rendered drawer', () => {
    const fns = {
      hide: vi.fn(),
      create: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
    }
    const mountWith = (item) =>
      fullMount(ManageVariableDrawer, {
        global: {
          stubs: {
            ...slotStubs([
              'MButton',
              'MRow',
              'MCol',
              'MTooltip',
              'MIcon',
              'FlotoDeleteBtn',
              'VariableForm',
            ]),
            FlotoDrawer: scopedStub('FlotoDrawer', { ...fns, item, processing: false }),
            FlotoCrudContainer: scopedStub('FlotoCrudContainer', {
              ...fns,
              item,
              processing: false,
              resetForm: vi.fn(),
            }),
          },
        },
      })

    beforeEach(() => Object.values(fns).forEach((f) => f.mockClear()))

    it('opens from the trigger and wires toolbar, row and form actions', async () => {
      vi.useFakeTimers()
      const wrapper = mountWith({ id: 2, propKey: 'k', variable: 'v', canDelete: true })
      await wrapper.find('a').trigger('click')
      vi.advanceTimersByTime(100)
      vi.useRealTimers()
      expect(wrapper.vm.isDrawerOpen).toBe(true)
      expect(wrapper.text()).toContain('edit_module')
      expect(wrapper.text()).toContain('k')
      await wrapper.find('#create-manage-variable-btn').trigger('click')
      expect(fns.create).toHaveBeenCalled()
      await wrapper.find('[name=pencil]').trigger('click')
      expect(fns.edit).toHaveBeenCalled()
      await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(fns.remove).toHaveBeenCalled()
      await wrapper.find('#update-save-btn').trigger('click')
      await wrapper.find('#cancel-btn').trigger('click')
      expect(fns.submit).toHaveBeenCalled()
      expect(fns.cancel).toHaveBeenCalled()
    })

    it('shows placeholders, create header and hides delete for a new variable', () => {
      const wrapper = mountWith({ canDelete: false })
      expect(wrapper.text()).toContain('create_module')
      expect(wrapper.text()).toContain('---')
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
    })

    it('closes the drawer on hide event', async () => {
      vi.useFakeTimers()
      const wrapper = mountWith({})
      wrapper.vm.isDrawerOpen = true
      await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      vi.advanceTimersByTime(500)
      vi.useRealTimers()
      expect(wrapper.vm.isDrawerOpen).toBe(false)
    })
  })
})
