import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'admin' })),
  }),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => String(d)) }))

vi.mock('../eosl-management-api', () => ({
  getEoslSyncSettingApi: vi.fn(() =>
    Promise.resolve({
      enableSchedule: false,
      recurringStartHour: 0,
      notifyTechnicianIds: [],
      proxyConfigId: null,
      lastSyncDate: 0,
    })
  ),
  updateEoslSyncSettingApi: vi.fn(() =>
    Promise.resolve({
      enableSchedule: true,
      recurringStartHour: 8,
      notifyTechnicianIds: [],
      proxyConfigId: null,
      lastSyncDate: 0,
    })
  ),
  updateEoslSyncSettingManuallApi: vi.fn(() => Promise.resolve()),
  getProcessStatusApi: vi.fn(() => Promise.resolve(false)),
}))

vi.mock('@/components/data-picker/proxy-server-picker.vue', () => ({
  default: {
    name: 'ProxyServerPicker',
    template: '<div class="stub-ProxyServerPicker" />',
    props: ['modelValue', 'asInput', 'searchable', 'placeholder', 'types'],
    emits: ['update:modelValue'],
  },
}))

vi.mock('@/components/schedule/hour-input.vue', () => ({
  default: {
    name: 'HourInput',
    template: '<div class="stub-HourInput" />',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import UpdateEoslDb from '../update-eosl-db.vue'

describe('eosl-sync/update-eosl-db.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = mountWithPlugins(UpdateEoslDb)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name UpdateEoslDb', () => {
    const wrapper = mountWithPlugins(UpdateEoslDb)
    expect(wrapper.vm.$options.name).toBe('UpdateEoslDb')
  })

  it('starts with processing false', () => {
    const wrapper = mountWithPlugins(UpdateEoslDb)
    const setup = wrapper.vm.$.setupState
    expect(setup.processing).toBe(false)
  })

  it('starts with updateNowProcessing false', () => {
    const wrapper = mountWithPlugins(UpdateEoslDb)
    const setup = wrapper.vm.$.setupState
    expect(setup.updateNowProcessing).toBe(false)
  })

  it('starts with isProcessRunning false', () => {
    const wrapper = mountWithPlugins(UpdateEoslDb)
    const setup = wrapper.vm.$.setupState
    expect(setup.isProcessRunning).toBe(false)
  })

  it('formData has expected default shape', () => {
    const wrapper = mountWithPlugins(UpdateEoslDb)
    const setup = wrapper.vm.$.setupState
    expect(setup.formData).toMatchObject({
      enableSchedule: false,
      notifyTechnicianIds: [],
      proxyConfigId: null,
    })
  })

  it('loads config on mount via getEoslSyncSettingApi', async () => {
    const { getEoslSyncSettingApi } = await import('../eosl-management-api')
    mountWithPlugins(UpdateEoslDb)
    await Promise.resolve()
    expect(getEoslSyncSettingApi).toHaveBeenCalled()
  })

  it('loads process status on mount via getProcessStatusApi', async () => {
    const { getProcessStatusApi } = await import('../eosl-management-api')
    mountWithPlugins(UpdateEoslDb)
    await Promise.resolve()
    expect(getProcessStatusApi).toHaveBeenCalled()
  })

  it('handleSubmit sets processing=true and calls updateEoslSyncSettingApi', async () => {
    const { updateEoslSyncSettingApi } = await import('../eosl-management-api')
    updateEoslSyncSettingApi.mockResolvedValue({
      enableSchedule: false,
      recurringStartHour: 0,
      notifyTechnicianIds: [],
      proxyConfigId: null,
      lastSyncDate: 0,
    })

    const wrapper = mountWithPlugins(UpdateEoslDb)
    // Drain onMounted calls first
    await flushPromises()
    const setup = wrapper.vm.$.setupState
    // Invoke handleSubmit and check processing=true then settles
    setup.handleSubmit()
    expect(setup.processing).toBe(true)
    await flushPromises()
    expect(updateEoslSyncSettingApi).toHaveBeenCalled()
    expect(setup.processing).toBe(false)
  })

  it('handleSubmit resets processing after api call', async () => {
    const { updateEoslSyncSettingApi } = await import('../eosl-management-api')
    updateEoslSyncSettingApi.mockResolvedValue({
      enableSchedule: false,
      recurringStartHour: 0,
      notifyTechnicianIds: [],
      proxyConfigId: null,
      lastSyncDate: 0,
    })
    const wrapper = mountWithPlugins(UpdateEoslDb)
    await flushPromises()
    const setup = wrapper.vm.$.setupState
    setup.handleSubmit()
    await flushPromises()
    expect(setup.processing).toBe(false)
  })

  it('updateEoslManually calls updateEoslSyncSettingManuallApi and sets isProcessRunning', async () => {
    const { updateEoslSyncSettingManuallApi } = await import('../eosl-management-api')
    updateEoslSyncSettingManuallApi.mockResolvedValue()

    const wrapper = mountWithPlugins(UpdateEoslDb)
    const setup = wrapper.vm.$.setupState
    const promise = setup.updateEoslManually()
    expect(setup.updateNowProcessing).toBe(true)
    await promise
    expect(setup.isProcessRunning).toBe(true)
    expect(setup.updateNowProcessing).toBe(false)
  })

  it('updateEoslManually resets updateNowProcessing on error', async () => {
    const { updateEoslSyncSettingManuallApi } = await import('../eosl-management-api')
    updateEoslSyncSettingManuallApi.mockRejectedValue(new Error('failed'))

    const wrapper = mountWithPlugins(UpdateEoslDb)
    await flushPromises()
    const setup = wrapper.vm.$.setupState
    setup.updateEoslManually()
    await flushPromises()
    expect(setup.updateNowProcessing).toBe(false)
  })

  it('getProcessStatus sets isProcessRunning from api', async () => {
    const { getProcessStatusApi } = await import('../eosl-management-api')
    getProcessStatusApi.mockResolvedValue(true)

    const wrapper = mountWithPlugins(UpdateEoslDb)
    const setup = wrapper.vm.$.setupState
    await setup.getProcessStatus()
    expect(setup.isProcessRunning).toBe(true)
  })

  describe('rendered slots', () => {
    const settings = {
      enableSchedule: true,
      recurringStartHour: 3,
      notifyTechnicianIds: [1],
      proxyConfigId: 2,
      lastSyncDate: 1700000000000,
    }
    const stubs = {
      FlotoPageHeader: {
        name: 'FlotoPageHeader',
        setup(_, { slots }) {
          return () =>
            h('div', [slots['title-append']?.(), slots['after-title']?.(), slots.default?.()])
        },
      },
      FlotoForm: {
        name: 'FlotoForm',
        emits: ['submit'],
        setup(_, { slots }) {
          return () => h('form', [slots.default?.(), slots.submit?.()])
        },
      },
      FlotoFormItem: {
        name: 'FlotoFormItem',
        setup(_, { slots, attrs }) {
          return () => h('div', { id: attrs.id }, slots.default?.())
        },
      },
      MButton: {
        name: 'MButton',
        props: ['disabled', 'loading'],
        emits: ['click'],
        setup(props, { slots, attrs, emit }) {
          return () =>
            h(
              'button',
              { id: attrs.id, disabled: props.disabled, onClick: () => emit('click') },
              slots.default?.()
            )
        },
      },
      MSwitch: {
        name: 'MSwitch',
        props: ['modelValue'],
        emits: ['update:modelValue'],
        template: '<div />',
      },
    }
    const mountIt = async (status = false, config = settings) => {
      const api = await import('../eosl-management-api')
      api.getEoslSyncSettingApi.mockResolvedValue({ ...config })
      api.getProcessStatusApi.mockResolvedValue(status)
      const wrapper = mountWithPlugins(UpdateEoslDb, { global: { stubs } })
      await flushPromises()
      return wrapper
    }

    it('shows the last sync date and enabled update button when idle', async () => {
      const w = await mountIt(false)
      expect(w.text()).toContain('last_updated_on_date')
      expect(w.text()).not.toContain('process_is_running')
      expect(w.find('#update-now-btn').attributes('disabled')).toBeUndefined()
    })

    it('hides the last sync line when never synced', async () => {
      const w = await mountIt(false, { ...settings, lastSyncDate: 0 })
      expect(w.text()).not.toContain('last_updated_on_date')
    })

    it('shows the running notice and disables update now while a process runs', async () => {
      const w = await mountIt(true)
      expect(w.text()).toContain('process_is_running')
      expect(w.find('#update-now-btn').attributes('disabled')).toBeDefined()
    })

    it('update now button triggers a manual sync and then marks the process running', async () => {
      const { updateEoslSyncSettingManuallApi } = await import('../eosl-management-api')
      updateEoslSyncSettingManuallApi.mockResolvedValue()
      const w = await mountIt(false)
      await w.find('#update-now-btn').trigger('click')
      await flushPromises()
      expect(updateEoslSyncSettingManuallApi).toHaveBeenCalled()
      expect(w.text()).toContain('process_is_running')
    })

    it('shows schedule fields only when scheduling is enabled and edits write to the form data', async () => {
      const w = await mountIt(false)
      expect(w.find('#hour-input').exists()).toBe(true)
      expect(w.text()).toContain('schedule_type_daily')
      w.findComponent({ name: 'HourInput' }).vm.$emit('update:modelValue', 9)
      w.findComponent({ name: 'ProxyServerPicker' }).vm.$emit('update:modelValue', 5)
      w.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('update:modelValue', [4, 5])
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.formData).toMatchObject({
        recurringStartHour: 9,
        proxyConfigId: 5,
        notifyTechnicianIds: [4, 5],
      })
      w.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', false)
      await w.vm.$nextTick()
      expect(w.find('#hour-input').exists()).toBe(false)
      expect(w.text()).not.toContain('schedule_type_daily')
    })

    it('saves the form data on submit and renders the cancel link', async () => {
      const { updateEoslSyncSettingApi } = await import('../eosl-management-api')
      const w = await mountIt(false)
      expect(w.find('#cancel-btn').exists()).toBe(true)
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(updateEoslSyncSettingApi).toHaveBeenCalledWith(expect.objectContaining(settings))
    })
  })
})
