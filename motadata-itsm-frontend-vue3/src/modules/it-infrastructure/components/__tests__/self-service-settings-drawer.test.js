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

vi.mock('../../it-infrastructure-api', () => ({
  getQuestionsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteQuestionApi: vi.fn(() => Promise.resolve()),
  updateQuestionApi: vi.fn(() => Promise.resolve({ id: 1 })),
  createQuestionApi: vi.fn(() => Promise.resolve({ id: 2 })),
}))

vi.mock('../../../organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: vi.fn(() => Promise.resolve({ selfServiceSetting: true })),
  updateTenantPrefrencesApi: vi.fn(() => Promise.resolve({ selfServiceSetting: false })),
}))

vi.mock('@modules/organization/components/single-item.vue', () => ({
  default: { name: 'Item', template: '<div />' },
}))

vi.mock('@components/sortable/sortable-list-item.vue', () => ({
  default: { name: 'SortableListItem', template: '<div><slot /></div>' },
}))

vi.mock('./add-question-form.vue', () => ({
  default: { name: 'AddQuestionForm', template: '<div />' },
}))

import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../__tests__/slot-stubs'
import SelfServiceSettingsDrawer from '../self-service-settings-drawer.vue'
import {
  getQuestionsApi,
  createQuestionApi,
  updateQuestionApi,
  deleteQuestionApi,
} from '../../it-infrastructure-api'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '../../../organization/tenant-prefrences-api'

describe('SelfServiceSettingsDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(SelfServiceSettingsDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('trigger fetches tenant preferences and opens drawer', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(SelfServiceSettingsDrawer)
    wrapper.vm.trigger()
    vi.advanceTimersByTime(500)
    await Promise.resolve()
    expect(getTenantPrefrencesApi).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('getQuestions calls getQuestionsApi', async () => {
    const wrapper = shallowMount(SelfServiceSettingsDrawer)
    await wrapper.vm.getQuestions()
    expect(getQuestionsApi).toHaveBeenCalled()
  })

  it('deleteQuestion calls deleteQuestionApi', async () => {
    const wrapper = shallowMount(SelfServiceSettingsDrawer)
    const item = { id: 5 }
    await wrapper.vm.deleteQuestion(item)
    expect(deleteQuestionApi).toHaveBeenCalledWith(item)
  })

  it('updateQuestion calls updateQuestionApi', async () => {
    const wrapper = shallowMount(SelfServiceSettingsDrawer)
    const item = { id: 5, text: 'Q?' }
    await wrapper.vm.updateQuestion(item)
    expect(updateQuestionApi).toHaveBeenCalledWith(item)
  })

  it('createQuestion calls createQuestionApi', async () => {
    const wrapper = shallowMount(SelfServiceSettingsDrawer)
    wrapper.vm.crudContainer = { refresh: vi.fn() }
    await wrapper.vm.createQuestion({ text: 'New Q?' })
    expect(createQuestionApi).toHaveBeenCalled()
  })

  it('updateSelfService calls updateTenantPrefrencesApi', () => {
    const wrapper = shallowMount(SelfServiceSettingsDrawer)
    wrapper.vm.updateSelfService(true)
    expect(updateTenantPrefrencesApi).toHaveBeenCalledWith(
      { selfServiceSetting: true },
      'self_service_settings'
    )
  })

  describe('rendered drawer', () => {
    const fns = {
      hide: vi.fn(),
      create: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    }
    const refresh = vi.fn()
    const scope = { ...fns, item: { id: 1 }, processing: false }
    const mountFull = () =>
      fullMount(SelfServiceSettingsDrawer, {
        global: {
          stubs: {
            ...slotStubs([
              'MButton',
              'MRow',
              'MCol',
              'MSwitch',
              'MDivider',
              'FlotoFormItem',
              'AddQuestionForm',
              'SortableListItem',
              'Item',
            ]),
            FlotoDrawerForm: scopedStub('FlotoDrawerForm', scope),
            FlotoCrudContainer: scopedStub('FlotoCrudContainer', scope, { refresh }),
          },
        },
      })
    const open = async (wrapper) => {
      vi.useFakeTimers()
      await wrapper.find('a').trigger('click')
      await vi.advanceTimersByTimeAsync(400)
      vi.useRealTimers()
      await flushPromises()
    }

    beforeEach(() => {
      Object.values(fns).forEach((f) => f.mockClear())
      refresh.mockClear()
      updateTenantPrefrencesApi.mockClear()
    })

    it('opens the drawer on click and loads the self-service setting', async () => {
      const wrapper = mountFull()
      await open(wrapper)
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
      expect(wrapper.vm.$.setupState.selfServiceSetting).toBe(true)
    })

    it('toggles the setting and shows the add-question button and list items when enabled', async () => {
      const wrapper = mountFull()
      await open(wrapper)
      const add = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'add_question')
      await add.vm.$emit('click')
      expect(fns.create).toHaveBeenCalled()
      const item = wrapper.findComponent({ name: 'Item' })
      expect(item.exists()).toBe(true)
      await item.vm.$emit('update', { id: 1 })
      await item.vm.$emit('remove')
      await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change')
      await flushPromises()
      expect(updateTenantPrefrencesApi).toHaveBeenCalledWith(
        { selfServiceSetting: false },
        'self_service_settings'
      )
      expect(wrapper.vm.$.setupState.selfServiceSetting).toBe(false)
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'Item' }).exists()).toBe(false)
    })

    it('wires form actions and the drawer cancel button', async () => {
      const wrapper = mountFull()
      await open(wrapper)
      await wrapper.find('#add-btn').trigger('click')
      await wrapper.find('#cancel-btn').trigger('click')
      expect(fns.submit).toHaveBeenCalled()
      expect(fns.cancel).toHaveBeenCalled()
      const hideBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'cancel' && !b.attributes('id'))
      await hideBtn.vm.$emit('click')
      expect(fns.hide).toHaveBeenCalled()
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    })

    it('refreshes the crud container after creating a question', async () => {
      const wrapper = mountFull()
      await wrapper.vm.$.setupState.createQuestion({ text: 'Q' })
      expect(refresh).toHaveBeenCalled()
    })
  })
})
