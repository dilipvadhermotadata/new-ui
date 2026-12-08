import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, reactive, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({ api: { support: null, get: null, update: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@modules/workflow/workflow-api', () => ({
  getSupportDataApi: (...a) => api.support(...a),
}))
vi.mock('../../api/data-archive-api', () => ({
  getAssetChangeLogArchiveApi: (...a) => api.get(...a),
  updateAssetChangeLogArchiveApi: (...a) => api.update(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { emitModel } from '@tests/helpers/emit-model'
import { slotStub } from '@tests/helpers/slot-stub'
import AutoArchiveForm from '../auto-archive-form.vue'
import AutoArchiveItem from '../auto-archive-item.vue'
import AutoPurgeForm from '../auto-purge-form.vue'
import AutoPurgeItem from '../auto-purge-item.vue'
import AssetChangeLogArchive from '../asset-change-log-archive.vue'
import AssetChangeLogForm from '../asset-change-log-form.vue'
import AssetChangeLogItem from '../asset-change-log-item.vue'

const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})
const track = (w) => {
  wrappers.push(w)
  return w
}

describe('AutoArchiveForm', () => {
  const mountForm = (formData, props = {}) => {
    const resetForm = vi.fn()
    const w = track(
      mountWithPlugins(AutoArchiveForm, {
        props: { formData, resetForm, statusOptions: [], moduleName: 'request', ...props },
      })
    )
    return { w, resetForm }
  }

  it.each([
    ['once', 'OnceInput'],
    ['daily', 'DailyInput'],
    ['weekly', 'WeeklyInput'],
    ['monthly', 'MonthlyInput'],
  ])('shows the %s schedule input only for that frequency', (freq, comp) => {
    const { w } = mountForm({ frequency: freq })
    expect(w.findComponent({ name: comp }).exists()).toBe(true)
    const others = ['OnceInput', 'DailyInput', 'WeeklyInput', 'MonthlyInput'].filter(
      (n) => n !== comp
    )
    others.forEach((n) => expect(w.findComponent({ name: n }).exists()).toBe(false))
  })

  it('writes dropdown, switch and picker changes into the form model', async () => {
    const formData = { statusId: 1 }
    const { w } = mountForm(formData)
    await emitModel(w, 'FlotoDropdownPicker', 7, { index: 1 })
    await emitModel(w, 'FlotoDropdownPicker', 'closed_date', { index: 2 })
    await emitModel(w, 'FlotoEstimatedTimePicker', 4)
    await emitModel(w, 'FlotoDropdownPicker', 'weekly', { index: 0 })
    await emitModel(w, 'MSwitch', true)
    expect(formData).toMatchObject({
      frequency: 'weekly',
      statusId: 7,
      dateField: 'closed_date',
      durationBefore: 4,
      status: true,
    })
  })

  it('locks the eligibility date when status is Any (-1)', () => {
    const { w } = mountForm({ statusId: -1 })
    const disabled = w.findAllComponents({ name: 'FlotoDropdownPicker' })[2].attributes('disabled')
    expect(disabled).toBe('true')
  })

  it('keeps the eligibility date open for a concrete status', () => {
    const { w } = mountForm({ statusId: 5 })
    expect(w.findAllComponents({ name: 'FlotoDropdownPicker' })[2].attributes('disabled')).toBe(
      'false'
    )
  })

  it('locks the date for project status "any" but not for other modules', () => {
    const project = mountForm({ statusId: 'any', attributes: {} }, { moduleName: 'project' })
    expect(
      project.w.findAllComponents({ name: 'FlotoDropdownPicker' })[2].attributes('disabled')
    ).toBe('true')
    const request = mountForm({ statusId: 'any' })
    expect(
      request.w.findAllComponents({ name: 'FlotoDropdownPicker' })[2].attributes('disabled')
    ).toBe('false')
  })

  it('resets the date field to created_date when status becomes Any', async () => {
    const formData = reactive({ statusId: 3, dateField: 'closed_date' })
    const { resetForm } = mountForm(formData)
    expect(resetForm).not.toHaveBeenCalled()
    formData.statusId = -1
    await nextTick()
    expect(resetForm).toHaveBeenCalledWith({
      statusId: -1,
      dateField: 'created_date',
    })
  })

  it('resets immediately for a project already on "any"', () => {
    const { resetForm } = mountForm(
      { statusId: 'any', dateField: 'closed_date', attributes: {} },
      { moduleName: 'project' }
    )
    expect(resetForm).toHaveBeenCalledTimes(1)
  })

  it('does not reset for a project status other than any', () => {
    const { resetForm } = mountForm({ statusId: 'open', attributes: {} }, { moduleName: 'project' })
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('offers the associated task switch only for projects', async () => {
    const formData = { statusId: 1, attributes: { archiveTask: false } }
    const project = mountForm(formData, { moduleName: 'project' })
    const switches = project.w.findAllComponents({ name: 'MSwitch' })
    expect(switches).toHaveLength(2)
    switches[1].vm.$emit('update:modelValue', true)
    expect(formData.attributes.archiveTask).toBe(true)
    expect(mountForm({ statusId: 1 }).w.findAllComponents({ name: 'MSwitch' })).toHaveLength(1)
  })

  it('ignores unit changes that have no previous unit', async () => {
    const formData = reactive({ durationBeforeUnit: undefined, durationBefore: 5 })
    mountForm(formData)
    formData.durationBeforeUnit = 'days'
    await nextTick()
    expect(formData.durationBefore).toBe(5)
  })
})

describe('AutoPurgeForm', () => {
  const mountForm = (formData) => track(mountWithPlugins(AutoPurgeForm, { props: { formData } }))

  it.each([
    ['once', 'OnceInput'],
    ['daily', 'DailyInput'],
    ['weekly', 'WeeklyInput'],
    ['monthly', 'MonthlyInput'],
  ])('shows the %s schedule input only for that frequency', (freq, comp) => {
    const w = mountForm({ frequency: freq })
    expect(w.findComponent({ name: comp }).exists()).toBe(true)
    expect(w.findAllComponents({ name: 'OnceInput' }).length <= 1).toBe(true)
  })

  it('writes dropdown, switch and picker changes into the form model', async () => {
    const formData = { frequency: 'daily' }
    const w = mountForm(formData)
    await emitModel(w, 'FlotoDropdownPicker', 'monthly')
    await emitModel(w, 'FlotoEstimatedTimePicker', 12)
    await emitModel(w, 'MSwitch', true)
    expect(formData).toMatchObject({ frequency: 'monthly', durationBefore: 12, status: true })
  })

  it.each([
    ['email_incoming_admin_audit', 'duration_before'],
    ['email_outgoing_admin_audit', 'duration_before'],
    ['request', 'archived_since'],
    [undefined, 'archived_since'],
  ])('labels the duration for model %s as %s', (model, label) => {
    const w = mountForm({ model })
    expect(w.vm.$.setupState.archivedSinceLabel).toBe(label)
  })

  it('caps the duration per unit and keeps the nonzero rule', () => {
    expect(
      mountForm({ durationBeforeUnit: 'years' }).vm.$.setupState.archiveSinceValidations
    ).toEqual({ nonzero: true, min_value: 1, max_value: 10 })
  })

  it('converts the value when the unit changes', async () => {
    const formData = reactive({ durationBeforeUnit: 'months', durationBefore: 24 })
    mountForm(formData)
    formData.durationBeforeUnit = 'years'
    await nextTick()
    expect(formData.durationBefore).toBe(2)
  })

  it('leaves the value alone when the unit is set for the first time', async () => {
    const formData = reactive({ durationBefore: 5 })
    mountForm(formData)
    formData.durationBeforeUnit = 'days'
    await nextTick()
    expect(formData.durationBefore).toBe(5)
  })
})

const labels = (w) => w.findAll('.stub-FlotoFormItemReadOnly').map((e) => e.attributes('label'))

describe('AutoArchiveItem', () => {
  const mountItem = (requestArchive, props = {}) =>
    track(
      mountWithPlugins(AutoArchiveItem, {
        props: { requestArchive, moduleName: 'request', ...props },
      })
    )

  it('shows placeholders for an empty archive', () => {
    const w = mountItem({})
    expect(w.text()).toContain('disabled')
    expect(w.text().match(/---/g).length).toBeGreaterThanOrEqual(6)
  })

  it('shows every populated value', () => {
    const w = mountItem({
      status: true,
      lastFiredTime: 1,
      nextFireTime: 2,
      executionCompleteTime: 3,
      frequency: 'daily',
      dateField: 'closed_date',
      durationBefore: 6,
      durationBeforeUnit: 'months',
    })
    const text = w.text()
    expect(text).toContain('enabled')
    expect(text).toContain('dt(1)')
    expect(text).toContain('dt(2)')
    expect(text).toContain('dt(3)')
    expect(text).toContain('daily')
    expect(text).toContain('closed_date')
    expect(text).toMatch(/6\s+\(months\)/)
  })

  it('shows the associated task archive only for projects', () => {
    const project = mountItem({ attributes: { archiveTask: true } }, { moduleName: 'project' })
    expect(labels(project)).toContain('associated_task_archive')
    expect(project.text().endsWith('enabled')).toBe(true)
    const noTask = mountItem({}, { moduleName: 'project' })
    expect(labels(noTask)).toContain('associated_task_archive')
    expect(noTask.text().endsWith('disabled')).toBe(true)
    expect(labels(mountItem({ attributes: { archiveTask: true } }))).not.toContain(
      'associated_task_archive'
    )
  })

  it('can drop the highlighted background', () => {
    expect(mountItem({}).classes()).toContain('bg-gradient')
    expect(mountItem({}, { markBgColor: false }).classes()).not.toContain('bg-gradient')
  })
})

describe('AutoPurgeItem', () => {
  const mountItem = (requestPurge, props = {}) =>
    track(mountWithPlugins(AutoPurgeItem, { props: { requestPurge, ...props } }))

  it('shows placeholders and disabled for an empty purge', () => {
    const w = mountItem({})
    expect(w.text()).toContain('disabled')
    expect(labels(w)).toContain('archived_since')
    expect(w.text().match(/---/g).length).toBeGreaterThanOrEqual(5)
  })

  it('shows the populated values and the audit label', () => {
    const w = mountItem({
      status: true,
      model: 'email_incoming_admin_audit',
      lastFiredTime: 1,
      nextFireTime: 2,
      executionCompleteTime: 3,
      frequency: 'weekly',
      durationBefore: 3,
      durationBeforeUnit: 'days',
    })
    const text = w.text()
    expect(labels(w)).toContain('duration_before')
    expect(labels(w)).not.toContain('archived_since')
    expect(text).toContain('dt(1)')
    expect(text).toContain('dt(2)')
    expect(text).toContain('dt(3)')
    expect(text).toContain('weekly')
    expect(text).toMatch(/3\s+\(days\)/)
  })

  it('can drop the highlighted background', () => {
    expect(mountItem({}).classes()).toContain('bg-gradient')
    expect(mountItem({}, { markBgColor: false }).classes()).not.toContain('bg-gradient')
  })
})

describe('AssetChangeLogForm', () => {
  const mountForm = (formData, supportData = {}) =>
    track(
      mountWithPlugins(AssetChangeLogForm, {
        props: { formData, supportData },
        global: {
          stubs: { QualificationList: { name: 'QualificationList', template: '<div />' } },
        },
      })
    )

  it('hides time and conditions while archiving is off', () => {
    const w = mountForm({ archiveAssetChangeLog: false })
    expect(w.findComponent({ name: 'FlotoEstimatedTimePicker' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'QualificationList' }).exists()).toBe(false)
  })

  it('writes the switch, time and unit back to the form model', async () => {
    const formData = { archiveAssetChangeLog: true, archiveAssetChangeLogTimeUnit: 'days' }
    const w = mountForm(formData)
    await emitModel(w, 'FlotoEstimatedTimePicker', 30)
    await emitModel(w, 'FlotoEstimatedTimePicker', 'months', { event: 'update:timeUnit' })
    await emitModel(w, 'MSwitch', false)
    expect(formData).toMatchObject({
      archiveAssetChangeLogTime: 30,
      archiveAssetChangeLogTimeUnit: 'months',
      archiveAssetChangeLog: false,
    })
  })

  it('passes qualification options from support data, or none', () => {
    const quals = [{ key: 'a' }]
    const withData = mountForm({ archiveAssetChangeLog: true }, { qualifications: quals })
    expect(withData.vm.$.setupState.qualificationOptions).toEqual(quals)
    expect(mountForm({}, {}).vm.$.setupState.qualificationOptions).toEqual([])
  })

  it.each([
    ['days', { nonzero: true, min_value: 1, max_value: 720 }],
    ['months', { nonzero: true, min_value: 1, max_value: 24 }],
    ['years', { nonzero: true }],
  ])('validates a %s time with %j', (unit, rules) => {
    const w = mountForm({ archiveAssetChangeLogTimeUnit: unit })
    expect(w.vm.$.setupState.notifyBeforeHoursValidations).toEqual(rules)
  })
})

describe('AssetChangeLogItem', () => {
  const mountItem = (changeLogArchive, props = {}) =>
    track(mountWithPlugins(AssetChangeLogItem, { props: { changeLogArchive, ...props } }))

  it('shows enabled with the retention time and unit', () => {
    const w = mountItem({
      archiveAssetChangeLog: true,
      archiveAssetChangeLogTime: 30,
      archiveAssetChangeLogTimeUnit: 'days',
    })
    expect(w.text()).toContain('enabled')
    expect(w.text()).toMatch(/30\s+days/)
  })

  it('shows disabled and a placeholder when empty', () => {
    const w = mountItem({})
    expect(w.text()).toContain('disabled')
    expect(w.text()).toContain('---')
  })

  it('can drop the highlighted background', () => {
    expect(mountItem({}).classes()).toContain('bg-gradient')
    expect(mountItem({}, { markBgColor: false }).classes()).not.toContain('bg-gradient')
  })
})

describe('AssetChangeLogArchive', () => {
  const form = defineComponent({
    name: 'AssetChangeLogForm',
    props: ['formData', 'supportData'],
    setup: () => () => h('div', { class: 'form' }),
  })
  const item = defineComponent({
    name: 'AssetChangeLogItem',
    props: ['changeLogArchive'],
    setup: () => () => h('div', { class: 'item' }),
  })
  const saved = { archiveAssetChangeLog: true, archiveAssetChangeLogTime: 30 }

  const mountIt = async () => {
    const w = track(
      mountWithPlugins(AssetChangeLogArchive, {
        global: {
          stubs: {
            AssetChangeLogForm: form,
            AssetChangeLogItem: item,
            FlotoDrawerForm: slotStub('FlotoDrawerForm', {
              slotProps: { actions: { submit: () => {}, hide: () => {} } },
            }),
            MTooltip: slotStub('MTooltip'),
          },
        },
      })
    )
    await flushPromises()
    return w
  }

  beforeEach(() => {
    vi.useFakeTimers()
    api.support = vi.fn().mockResolvedValue({ qualifications: [1] })
    api.get = vi.fn().mockResolvedValue({ ...saved })
    api.update = vi.fn()
  })

  it('loads the hardware support data before the archive settings', async () => {
    const w = await mountIt()
    expect(api.support).toHaveBeenCalledWith('asset_hardware')
    expect(w.findComponent(form).props('supportData')).toEqual({ qualifications: [1] })
    expect(w.findComponent(item).props('changeLogArchive')).toEqual(saved)
    expect(w.findComponent(form).props('formData')).toEqual(saved)
    expect(w.find('[data-slot="header"]').text()).toBe('edit_change_log')
  })

  it('opens the drawer after 400ms of the edit click', async () => {
    const w = await mountIt()
    w.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    vi.advanceTimersByTime(399)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(1)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('cancel closes the drawer and restores the saved values', async () => {
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    w.vm.$.setupState.formData = { edited: true }
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await nextTick()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual(saved)
  })

  it('submit saves, closes the drawer and shows the new settings', async () => {
    const next = { archiveAssetChangeLog: false }
    api.update.mockResolvedValue(next)
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(api.update).toHaveBeenCalledWith(saved)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.findComponent(item).props('changeLogArchive')).toEqual(next)
  })

  it('keeps the drawer open when saving fails', async () => {
    api.update.mockRejectedValue(new Error('x'))
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    const p = w.vm.$.setupState.handleSubmit().catch((e) => e)
    await flushPromises()
    expect(await p).toBeInstanceOf(Error)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    expect(w.vm.$.setupState.processing).toBe(false)
  })
})
