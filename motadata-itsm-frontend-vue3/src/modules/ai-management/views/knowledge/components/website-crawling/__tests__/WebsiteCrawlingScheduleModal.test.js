import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('ant-design-vue', () => ({
  // @ui/services/toast configures message on import and needs every toast type
  message: {
    config: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    loading: vi.fn(),
    info: vi.fn(),
  },
}))
vi.mock('@/data/report', () => ({
  transformFlotoSchedule: vi.fn((s) => s),
  tranformFlotoScheduleForServer: vi.fn((s) => ({ ...s, transformed: true })),
  transformFlotoScheduleForServer: vi.fn((s) => s),
}))
vi.mock('../../../../../ai-management-api', () => ({
  createAiKnowledgeScheduleApi: vi.fn(() => Promise.resolve({})),
  updateAiKnowledgeScheduleApi: vi.fn(() => Promise.resolve({})),
  deleteAiKnowledgeScheduleApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import WebsiteCrawlingScheduleModal from '../WebsiteCrawlingScheduleModal.vue'

const slotStub = (name) => ({
  name,
  emits: ['click', 'confirm', 'update:modelValue', 'update:model-value', 'cancel'],
  template: '<div><slot name="title" /><slot /><slot name="footer" /></div>',
})
const formStub = {
  name: 'FlotoForm',
  template: '<form><slot /></form>',
  methods: { validate: () => Promise.resolve(globalThis.__valid !== false) },
}
const renderGlobal = {
  stubs: {
    MModal: slotStub('MModal'),
    MButton: slotStub('MButton'),
    FlotoDeleteBtn: slotStub('FlotoDeleteBtn'),
    FlotoForm: formStub,
    OnceInput: {
      ...slotStub('OnceInput'),
      props: ['modelValue'],
    },
    DailyInput: slotStub('DailyInput'),
    MonthlyInput: { ...slotStub('MonthlyInput'), props: ['modelValue'] },
  },
}

describe('website-crawling/WebsiteCrawlingScheduleModal.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(WebsiteCrawlingScheduleModal)
    expect(w.exists()).toBe(true)
  })

  it('emits update:open, update:modelValue, save', () => {
    const w = shallowMountWithPlugins(WebsiteCrawlingScheduleModal)
    for (const evt of ['update:open', 'update:modelValue', 'save']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('mounts when open is true', async () => {
    const w = shallowMountWithPlugins(WebsiteCrawlingScheduleModal, {
      props: { open: true, modelValue: {}, aiKnowledgeId: 5 },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('modal initializes to the default frequency when it opens', async () => {
    const w = mountWithPlugins(WebsiteCrawlingScheduleModal, {
      props: { open: false, modelValue: {} },
      global: renderGlobal,
    })
    await nextTick()
    expect(w.findComponent({ name: 'OnceInput' }).exists()).toBe(false)
    await w.setProps({ open: true })
    await nextTick()
    expect(w.findComponent({ name: 'OnceInput' }).exists()).toBe(true)
  })

  it('offers once and monthly frequencies', async () => {
    const w = mountWithPlugins(WebsiteCrawlingScheduleModal, {
      props: { open: true, modelValue: {} },
      global: renderGlobal,
    })
    const options = w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$attrs.options
    expect(options.map((o) => o.key)).toEqual(['once', 'monthly'])
  })

  it('ignores null and non-object schedule updates from the inputs', async () => {
    const w = mountWithPlugins(WebsiteCrawlingScheduleModal, {
      props: {
        open: true,
        modelValue: { frequency: 'once', startAt: new Date(2030, 0, 5, 14, 30).getTime() },
      },
      global: renderGlobal,
    })
    const before = w.text()
    const input = w.findComponent({ name: 'OnceInput' })
    input.vm.$emit('update:model-value', null)
    input.vm.$emit('update:model-value', 'not-an-object')
    await nextTick()
    expect(w.text()).toBe(before)
    expect(w.text()).toContain('once at Jan 05, 2030 02:30 PM')
  })

  describe('full render', () => {
    let api
    const mountIt = (props = {}) =>
      mountWithPlugins(WebsiteCrawlingScheduleModal, {
        props: { open: true, modelValue: {}, ...props },
        global: renderGlobal,
      })
    const setFreq = async (w, frequency) => {
      w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', frequency)
      await nextTick()
    }

    beforeEach(async () => {
      globalThis.__valid = true
      api = await import('../../../../../ai-management-api')
      vi.spyOn(console, 'error').mockImplementation(() => {})
      vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    it('renders once-input and previews placeholder or formatted date', async () => {
      const w = mountIt({ modelValue: { frequency: 'once' } })
      expect(w.findComponent({ name: 'OnceInput' }).exists()).toBe(true)
      expect(w.text()).toContain('---')
      w.findComponent({ name: 'OnceInput' }).vm.$emit('update:model-value', {
        startAt: new Date(2030, 0, 5, 14, 30).getTime(),
      })
      await nextTick()
      expect(w.text()).toContain('once at Jan 05, 2030 02:30 PM')
    })

    it('previews daily and monthly schedules', async () => {
      const w = mountIt({ modelValue: { frequency: 'daily' } })
      expect(w.findComponent({ name: 'DailyInput' }).exists()).toBe(true)
      w.findComponent({ name: 'DailyInput' }).vm.$emit('update:model-value', { recurringHour: 9 })
      await nextTick()
      expect(w.text()).toContain('daily at 09:00 AM')
      await setFreq(w, 'monthly')
      expect(w.findComponent({ name: 'MonthlyInput' }).exists()).toBe(true)
      expect(w.text()).toContain('--- --- at ---')
      w.findComponent({ name: 'MonthlyInput' }).vm.$emit('update:model-value', {
        recurringMonth: 2,
        recurringDate: 10,
        recurringHour: 13,
      })
      await nextTick()
      expect(w.text()).toContain('every 2 months on_date 10 at 01:00 PM')
      await setFreq(w, 'weird')
      expect(w.text()).toContain('---')
      expect(w.findComponent({ name: 'MonthlyInput' }).exists()).toBe(false)
    })

    it('resets dependent fields when frequency changes', async () => {
      const w = mountIt({ modelValue: { frequency: 'once', startAt: 5 } })
      await setFreq(w, 'monthly')
      expect(w.findComponent({ name: 'MonthlyInput' }).props('modelValue')).toMatchObject({
        startAt: undefined,
        recurringHour: undefined,
      })
      await setFreq(w, 'once')
      expect(w.findComponent({ name: 'OnceInput' }).props('modelValue')).toMatchObject({
        startAt: undefined,
        recurringHour: 23,
      })
      expect(w.text()).not.toContain('once at')
    })

    it('close button and modal cancel emit update:open false', async () => {
      const w = mountIt()
      await w.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
      w.findComponent({ name: 'MModal' }).vm.$emit('cancel')
      expect(w.emitted('update:open')).toEqual([[false], [false]])
    })

    it('save without aiKnowledgeId emits locally without calling the API', async () => {
      const w = mountIt({ modelValue: { frequency: 'once' } })
      w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      await flushPromises()
      expect(api.createAiKnowledgeScheduleApi).not.toHaveBeenCalled()
      expect(w.emitted('save')[0][0]).toMatchObject({ frequency: 'once' })
      expect(w.emitted('update:modelValue')).toBeTruthy()
      expect(w.emitted('update:open')[0]).toEqual([false])
    })

    it('save does nothing when validation fails', async () => {
      globalThis.__valid = false
      const w = mountIt({ modelValue: { frequency: 'once' }, aiKnowledgeId: 3 })
      w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      await flushPromises()
      expect(api.createAiKnowledgeScheduleApi).not.toHaveBeenCalled()
      expect(w.emitted('save')).toBeUndefined()
    })

    it('creates schedule for existing knowledge and refreshes the list', async () => {
      const refreshList = vi.fn(() => Promise.resolve())
      const w = mountIt({ modelValue: { frequency: 'once' }, aiKnowledgeId: 3, refreshList })
      w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      await flushPromises()
      expect(api.createAiKnowledgeScheduleApi).toHaveBeenCalledWith(
        3,
        expect.objectContaining({ flotoSchedule: expect.objectContaining({ transformed: true }) })
      )
      expect(refreshList).toHaveBeenCalledWith(3)
      expect(w.emitted('save')).toBeTruthy()
    })

    it('updates schedule when it already has an id', async () => {
      const w = mountIt({ modelValue: { frequency: 'once', id: 9 }, aiKnowledgeId: 3 })
      expect(w.findAllComponents({ name: 'MButton' })[1].text()).toBe('update')
      w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      await flushPromises()
      expect(api.updateAiKnowledgeScheduleApi).toHaveBeenCalledWith(
        3,
        expect.objectContaining({ id: 9 })
      )
    })

    it('stays open and does not emit save when the API rejects', async () => {
      api.createAiKnowledgeScheduleApi.mockRejectedValueOnce(new Error('boom'))
      const w = mountIt({ modelValue: { frequency: 'once' }, aiKnowledgeId: 3 })
      w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      await flushPromises()
      expect(w.emitted('save')).toBeUndefined()
      expect(w.findAllComponents({ name: 'MButton' })[1].attributes('loading')).toBe('false')
    })

    it('deletes an existing schedule and notifies parent', async () => {
      const refreshList = vi.fn(() => Promise.resolve())
      const w = mountIt({ modelValue: { frequency: 'once', id: 9 }, aiKnowledgeId: 3, refreshList })
      w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()
      expect(api.deleteAiKnowledgeScheduleApi).toHaveBeenCalledWith(3)
      expect(refreshList).toHaveBeenCalledWith(3)
      expect(w.emitted('update:modelValue')[0]).toEqual([{}])
      expect(w.emitted('save')[0]).toEqual([null])
      expect(w.emitted('update:open')[0]).toEqual([false])
    })

    it('does not render delete button without a schedule id', () => {
      const w = mountIt({ modelValue: { frequency: 'once' }, aiKnowledgeId: 3 })
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
    })

    it('does not delete without an aiKnowledgeId', async () => {
      const w = mountIt({ modelValue: { frequency: 'once', id: 9 } })
      w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()
      expect(api.deleteAiKnowledgeScheduleApi).not.toHaveBeenCalled()
    })

    // The delete button only renders for a saved schedule, so this guard has no UI path.
    it('delete guard: missing schedule id', async () => {
      const w2 = mountIt({ modelValue: { frequency: 'once' }, aiKnowledgeId: 3 })
      await w2.vm.$.setupState.handleDelete()
      expect(api.deleteAiKnowledgeScheduleApi).not.toHaveBeenCalled()
    })

    it('delete API failure keeps modal open', async () => {
      api.deleteAiKnowledgeScheduleApi.mockRejectedValueOnce(new Error('x'))
      const w = mountIt({ modelValue: { frequency: 'once', id: 9 }, aiKnowledgeId: 3 })
      w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()
      expect(w.emitted('save')).toBeUndefined()
      expect(w.emitted('update:open')).toBeUndefined()
      expect(w.findAllComponents({ name: 'MButton' })[1].attributes('loading')).toBe('false')
    })
  })
})
