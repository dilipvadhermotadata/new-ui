import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const mockUpdateApi = vi.fn()
vi.mock('../../api/database-backup-api', () => ({
  updateDatabaseBackupScheduleApi: (...args) => mockUpdateApi(...args),
}))

vi.mock('@components/schedule/daily-input.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/schedule/weekly-input.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/schedule/monthly-input.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/schedule/once-input.vue', () => ({ default: { template: '<div />' } }))

import DatabaseBackupSchedule from '../database-backup-schedule.vue'

const stubs = {
  FlotoDrawerForm: {
    template:
      '<div><slot /><slot name="header" /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
  },
  FlotoFormItem: { template: '<div><slot /></div>' },
  FlotoDropdownPicker: { template: '<div />' },
  MButton: { template: '<button><slot /></button>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MIcon: { template: '<i />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MSwitch: { template: '<input type="checkbox" />' },
}

describe('database-backup-schedule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockUpdateApi.mockResolvedValue({ frequency: 'daily', enabled: true })
  })
  afterEach(() => vi.useRealTimers())

  const mount = (props = {}) =>
    shallowMount(DatabaseBackupSchedule, {
      props: { configData: { frequency: 'daily', enabled: true }, ...props },
      global: { stubs },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('scheduleFrequencyOptions returns 4 options', () => {
    const w = mount()
    expect(w.vm.$.setupState.scheduleFrequencyOptions).toHaveLength(4)
  })

  it('handleCancel resets state', () => {
    const w = mount()
    w.vm.$.setupState.isDrawerOpen = true
    w.vm.$.setupState.formData = { a: 1 }
    w.vm.$.setupState.handleCancel()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('cancelEditing restores defaultData', () => {
    const w = mount()
    w.vm.$.setupState.defaultData = { frequency: 'weekly' }
    w.vm.$.setupState.editing = true
    w.vm.$.setupState.cancelEditing()
    expect(w.vm.$.setupState.editing).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual({ frequency: 'weekly' })
  })

  it('handleTrigger opens drawer after timeout and calls getSchedule', () => {
    const w = mount({ configData: { frequency: 'monthly' } })
    w.vm.$.setupState.handleTrigger()
    vi.advanceTimersByTime(500)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    expect(w.vm.$.setupState.formData.frequency).toBe('monthly')
  })

  it('handleUpdate calls api and refreshes', async () => {
    const w = mount()
    w.vm.$.setupState.formData = { frequency: 'daily', enabled: true }
    w.vm.$.setupState.handleUpdate()
    await flushPromises()
    expect(mockUpdateApi).toHaveBeenCalled()
    expect(w.emitted('refresh')).toBeTruthy()
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('handleUpdate calls api even when no formData', async () => {
    const w = mount()
    w.vm.$.setupState.formData = { frequency: 'daily' }
    w.vm.$.setupState.handleUpdate()
    await flushPromises()
    expect(mockUpdateApi).toHaveBeenCalled()
  })

  it('handleUpdate passes scheduleOnly=true so the API omits ftpConfiguration/dbBackupLocation (Bug: schedule save wiping FTP settings)', async () => {
    const w = mount()
    w.vm.$.setupState.formData = {
      frequency: 'daily',
      enabled: true,
      host: 'should-not-leak',
      password: 'should-not-leak',
    }
    w.vm.$.setupState.handleUpdate()
    await flushPromises()
    const [payload, , scheduleOnly] = mockUpdateApi.mock.calls[0]
    expect(scheduleOnly).toBe(true)
    expect(payload.schedule.frequency).toBe('daily')
  })
})
