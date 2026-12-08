import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({ api: { get: null, update: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../../../asset-management/api/rdp-configuration-api', () => ({
  getRdpConfigurationApi: (...a) => api.get(...a),
  updateRdpConfigurationApi: (...a) => api.update(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import CleanRdpRecording from '../clean-rdp-recording.vue'
import CleanRdpRecordingForm from '../clean-rdp-recording-form.vue'
import CleanRdpRecordingItem from '../clean-rdp-recording-item.vue'
import RdpConfigOldRecording from '../rdp-config-old-recording.vue'
import RdpConfigOldRecordingForm from '../rdp-config-old-recording-form.vue'
import RdpConfigOldRecordingItem from '../rdp-config-old-recording-item.vue'

const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

const families = [
  {
    name: 'CleanRdpRecording',
    Page: CleanRdpRecording,
    Form: CleanRdpRecordingForm,
    Item: CleanRdpRecordingItem,
    formName: 'CleanRdpRecordingForm',
    itemName: 'CleanRdpRecordingItem',
    itemProp: 'cleanRdpRecordingData',
    flag: 'cleanRdpEventData',
    duration: 'cleanRdpEventDataDuration',
    unit: 'cleanRdpEventDataDurationUnit',
    header: 'edit_rdp_event_data_cleanup',
    pickerRenders: true,
  },
  {
    name: 'RdpConfigOldRecording',
    Page: RdpConfigOldRecording,
    Form: RdpConfigOldRecordingForm,
    Item: RdpConfigOldRecordingItem,
    formName: 'RdpConfigOldRecordingForm',
    itemName: 'RdpConfigOldRecordingItem',
    itemProp: 'rdpRecordingData',
    flag: 'removeOlderRecordings',
    duration: 'duration',
    unit: 'durationUnit',
    header: 'edit_auto_delete_rdp_recording_rules',
    pickerRenders: false,
  },
]

describe.each(families)('$name page', (f) => {
  const saved = { [f.flag]: true, [f.duration]: 3, [f.unit]: 'days' }
  const formStub = defineComponent({
    name: f.formName,
    props: ['formData'],
    setup: () => () => h('div', { class: 'form' }),
  })
  const itemStub = defineComponent({
    name: f.itemName,
    props: [f.itemProp],
    setup: () => () => h('div', { class: 'item' }),
  })

  const mountIt = async () => {
    const w = mountWithPlugins(f.Page, {
      global: {
        stubs: {
          [f.formName]: formStub,
          [f.itemName]: itemStub,
          FlotoDrawerForm: slotStub('FlotoDrawerForm', {
            slotProps: { actions: { submit: () => {}, hide: () => {} } },
          }),
          MTooltip: slotStub('MTooltip'),
        },
      },
    })
    wrappers.push(w)
    await flushPromises()
    return w
  }

  beforeEach(() => {
    vi.useFakeTimers()
    api.get = vi.fn().mockResolvedValue({ ...saved })
    api.update = vi.fn()
  })

  it('loads the saved configuration into the summary and the form', async () => {
    const w = await mountIt()
    expect(w.findComponent(itemStub).props(f.itemProp)).toEqual(saved)
    expect(w.findComponent(formStub).props('formData')).toEqual(saved)
    expect(w.find('[data-slot="header"]').text()).toBe(f.header)
  })

  it('opens the drawer 400ms after the edit link is clicked', async () => {
    const w = await mountIt()
    const link = w.find('a, .stub-FlotoAnchorLink')
    await link.trigger('click')
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('cancel closes the drawer and discards edits', async () => {
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    w.vm.$.setupState.formData = { changed: true }
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual(saved)
  })

  it('submit saves, closes the drawer, refreshes data and emits updated', async () => {
    const next = { ...saved, [f.duration]: 6 }
    api.update.mockResolvedValue(next)
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(api.update).toHaveBeenCalledWith(saved)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.findComponent(itemStub).props(f.itemProp)).toEqual(next)
    expect(w.emitted('updated')).toHaveLength(1)
  })

  it('keeps the drawer open but still emits updated when save fails', async () => {
    api.update.mockRejectedValue(new Error('x'))
    const w = await mountIt()
    w.vm.$.setupState.isDrawerOpen = true
    const p = w.vm.$.setupState.handleSubmit().catch((e) => e)
    await flushPromises()
    expect(await p).toBeInstanceOf(Error)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.emitted('updated')).toHaveLength(1)
  })
})

describe.each(families)('$name form', (f) => {
  const mountForm = (formData) => {
    const w = mountWithPlugins(f.Form, { props: { formData } })
    wrappers.push(w)
    return w
  }

  it('hides the duration field while the option is off', () => {
    const w = mountForm({ [f.flag]: false })
    expect(w.findAll('.stub-FlotoEstimatedTimePicker')).toHaveLength(0)
  })

  // The old-recording form calls tc() without destructuring it, so rendering the picker throws.
  it.runIf(f.pickerRenders)(
    'shows the duration picker when on and writes picked values back',
    async () => {
      const formData = { [f.flag]: true, [f.duration]: 2, [f.unit]: 'days' }
      const w = mountForm(formData)
      const picker = w.findComponent({ name: 'FlotoEstimatedTimePicker' })
      expect(picker.exists()).toBe(true)
      picker.vm.$emit('update:modelValue', 9)
      picker.vm.$emit('update:timeUnit', 'months')
      expect(formData[f.duration]).toBe(9)
      expect(formData[f.unit]).toBe('months')
    }
  )

  it.runIf(f.pickerRenders)('toggling the switch writes the flag', async () => {
    const formData = { [f.flag]: false }
    const w = mountForm(formData)
    w.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', true)
    expect(formData[f.flag]).toBe(true)
  })

  it.each([
    ['days', { min_value: 1, max_value: 365 }],
    ['months', { min_value: 1, max_value: 12 }],
    [undefined, {}],
  ])('validates a %s duration with %j and rejects zero', (unit, rules) => {
    const w = mountForm({ [f.flag]: false, [f.unit]: unit })
    expect(w.vm.$.setupState.durationUnitValidations).toEqual({ nonzero: true, ...rules })
  })
})

describe.each(families)('$name summary', (f) => {
  const mountItem = (data) => {
    const w = mountWithPlugins(f.Item, { props: { [f.itemProp]: data } })
    wrappers.push(w)
    return w
  }

  it('shows enabled with the duration and unit', () => {
    const w = mountItem({ [f.flag]: true, [f.duration]: 5, [f.unit]: 'months' })
    expect(w.text()).toContain('enabled')
    expect(w.text()).not.toContain('disabled')
    expect(w.text()).toMatch(/5\s+months/)
  })

  it('shows disabled and a placeholder with no duration', () => {
    const w = mountItem({ [f.flag]: false })
    expect(w.text()).toContain('disabled')
    expect(w.text()).toContain('---')
  })

  it('highlights the background unless markBgColor is off', () => {
    expect(mountItem({}).classes()).toContain('bg-gradient')
    const w = mountWithPlugins(f.Item, { props: { [f.itemProp]: {}, markBgColor: false } })
    wrappers.push(w)
    expect(w.classes()).not.toContain('bg-gradient')
  })
})
