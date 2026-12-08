import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({ api: { update: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}|${Object.values(p).join(',')}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('../../api/database-backup-api', () => ({
  updateDatabaseBackupScheduleApi: (...a) => api.update(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import DatabaseBackupSchedule from '../database-backup-schedule.vue'

const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

const config = (extra = {}) => ({ frequency: 'daily', enabled: true, hour: 3, ...extra })

function mountIt(configData = config()) {
  const w = mountWithPlugins(DatabaseBackupSchedule, {
    props: { configData },
    global: {
      stubs: {
        FlotoDrawerForm: slotStub('FlotoDrawerForm', {
          slotProps: {
            actions: {
              submit: () => w.vm.$.setupState.handleUpdate(),
              hide: () => w.vm.$.setupState.handleCancel(),
            },
          },
        }),
        MTooltip: slotStub('MTooltip'),
      },
    },
  })
  wrappers.push(w)
  return w
}
const open = async (w) => {
  await w.find('.stub-MButton').trigger('click')
  vi.advanceTimersByTime(400)
  await w.vm.$nextTick()
}
const state = (w) => w.vm.$.setupState

describe('DatabaseBackupSchedule', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    api.update = vi.fn()
  })

  it('opens read-only with a copy of the saved schedule after 400ms', async () => {
    const w = mountIt()
    await w.find('.stub-MButton').trigger('click')
    expect(state(w).isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(state(w).isDrawerOpen).toBe(true)
    expect(state(w).editing).toBe(false)
    expect(state(w).formData).toEqual(config())
    expect(state(w).formData).not.toBe(w.props('configData'))
  })

  it('shows the saved frequency name and yes/no in read mode', async () => {
    const w = mountIt(config({ enabled: false }))
    await open(w)
    expect(w.text()).toContain('daily')
    expect(w.text()).toContain('no')
    expect(w.findAll('.stub-MSwitch')).toHaveLength(0)
  })

  it('shows a placeholder and hides enabled when there is no schedule yet', async () => {
    const w = mountIt({})
    await open(w)
    expect(w.text()).toContain('---')
    expect(w.findAllComponents({ name: 'FlotoDropdownPicker' })).toHaveLength(0)
    expect(w.text()).not.toContain('enabled')
  })

  it.each([
    ['once', 'OnceInput'],
    ['daily', 'DailyInput'],
    ['weekly', 'WeeklyInput'],
    ['monthly', 'MonthlyInput'],
  ])('renders only the %s input for that frequency', async (freq, comp) => {
    const w = mountIt(config({ frequency: freq }))
    await open(w)
    expect(w.findComponent({ name: comp }).exists()).toBe(true)
    expect(
      ['OnceInput', 'DailyInput', 'WeeklyInput', 'MonthlyInput'].filter((n) =>
        w.findComponent({ name: n }).exists()
      )
    ).toEqual([comp])
  })

  it('pencil enters edit mode and shows the editable controls and Update button', async () => {
    const w = mountIt()
    await open(w)
    const pencil = w.find('[data-slot="default"] [data-slot="trigger"] .stub-MButton')
    await pencil.trigger('click')
    expect(state(w).editing).toBe(true)
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'MSwitch' }).exists()).toBe(true)
    expect(w.find('[data-slot="actions"]').text()).toContain('update')
    expect(w.find('[data-slot="actions"]').text()).toContain('cancel')
  })

  it('Done label replaces Update/Cancel while only viewing', async () => {
    const w = mountIt()
    await open(w)
    expect(w.find('[data-slot="actions"]').text()).toBe('done')
  })

  it('editing writes frequency and enabled into the form', async () => {
    const w = mountIt()
    await open(w)
    state(w).editing = true
    await w.vm.$nextTick()
    w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'weekly')
    w.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', false)
    await w.vm.$nextTick()
    expect(state(w).formData).toMatchObject({ frequency: 'weekly', enabled: false })
  })

  it('cancelling an edit restores the saved schedule and returns to view mode', async () => {
    const w = mountIt()
    await open(w)
    state(w).editing = true
    state(w).formData = { frequency: 'monthly' }
    await w.vm.$nextTick()
    const close = w.find('[data-slot="default"] [data-slot="trigger"] .stub-MButton')
    await close.trigger('click')
    expect(state(w).editing).toBe(false)
    expect(state(w).formData).toEqual(config())
  })

  it('Update sends the schedule-only request with a message, then refreshes and closes', async () => {
    const saved = config({ frequency: 'weekly' })
    api.update.mockResolvedValue(saved)
    const w = mountIt()
    await open(w)
    state(w).editing = true
    state(w).formData = config({ hour: 9 })
    await w.vm.$nextTick()
    const update = w.find('[data-slot="actions"] .stub-MButton')
    update.trigger('click')
    expect(state(w).processing).toBe(true)
    await flushPromises()
    const [data, message, scheduleOnly] = api.update.mock.calls[0]
    expect(data.schedule).toMatchObject({ hour: 9 })
    expect(data).toMatchObject({ hour: 9, enabled: true })
    expect(message).toBe('updated_successfully|database_backup_schedule')
    expect(scheduleOnly).toBe(true)
    expect(state(w).isDrawerOpen).toBe(false)
    expect(state(w).editing).toBe(false)
    expect(state(w).processing).toBe(false)
    expect(state(w).formData).toEqual(saved)
    expect(w.emitted('refresh')).toHaveLength(1)
  })

  it('cancel from the drawer closes it and clears the working copy', async () => {
    const w = mountIt()
    await open(w)
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await w.vm.$nextTick()
    expect(state(w).isDrawerOpen).toBe(false)
    expect(state(w).formData).toEqual({})
  })
})
