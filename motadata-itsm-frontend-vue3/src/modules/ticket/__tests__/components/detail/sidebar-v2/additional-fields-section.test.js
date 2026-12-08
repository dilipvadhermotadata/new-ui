import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Hoisted shared state for the AdditionalInfo mock ────────────────────
const { hasFieldsMap, validMap, silentMap, submitCalls } = vi.hoisted(() => ({
  hasFieldsMap: {},
  validMap: {},
  silentMap: {},
  submitCalls: [],
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
  }),
}))

const { errorNotification } = vi.hoisted(() => ({ errorNotification: vi.fn() }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification }),
}))

vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    changeFields: () => [
      { id: 1, stage: 'all', title: 'Cost centre' },
      { id: 2, stage: 'planning', title: 'Rollout owner' },
      { id: 3, stage: 'review', title: 'Review notes' },
    ],
    releaseFields: () => [
      { id: 1, stage: 'all' },
      { id: 2, stage: 'build' },
    ],
  }),
}))

vi.mock('@/utils/status', () => ({
  changeStages: () => [
    { text: 'Submitted', key: 'submitted' },
    { text: 'Planning', key: 'planning' },
    { text: 'Approval', key: 'approval' },
    { text: 'Implementation', key: 'implementation' },
    { text: 'Review', key: 'review' },
  ],
  releaseStages: () => [
    { text: 'Submitted', key: 'submitted' },
    { text: 'Planning', key: 'planning' },
    { text: 'Approval', key: 'approval' },
    { text: 'Build', key: 'build' },
    { text: 'Testing', key: 'testing' },
    { text: 'Deployment', key: 'deployment' },
    { text: 'Review', key: 'review' },
  ],
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

// AdditionalInfo replaced by a controllable double: `hasFieldsMap[stage]`
// (default true) governs the Update button, and `submit()` both records the
// call and drives the same `updateFn` the real component would.
vi.mock('@/components/additional-information/additional-info.vue', () => ({
  default: {
    name: 'AdditionalInfo',
    props: [
      'layout',
      'moduleName',
      'resource',
      'disabled',
      'stage',
      'isFormRulesAvailable',
      'updateFn',
      'searchQuery',
    ],
    template: '<div class="stub-additional-info" />',
    data() {
      return { updating: false }
    },
    computed: {
      hasFields() {
        return hasFieldsMap[this.stage] ?? true
      },
      visibleFieldCount() {
        return this.hasFields ? 2 : 0
      },
      totalFieldCount() {
        return this.hasFields ? 3 : 0
      },
    },
    methods: {
      validate() {
        return Promise.resolve(validMap[this.stage] ?? true)
      },
      submit() {
        submitCalls.push(this.stage)
        // A form rule blocking the submit: validation passed but updateFn never fires.
        if (silentMap[this.stage]) return
        this.updateFn({ [`field_${this.stage}`]: this.stage })
      },
    },
  },
}))

import AdditionalFieldsSection from '@/modules/ticket/components/detail/sidebar-v2/additional-fields-section.vue'

const baseResource = { id: 1 }

function mountSection(props = {}) {
  return shallowMount(AdditionalFieldsSection, {
    props: {
      moduleName: 'change',
      resource: baseResource,
      ...props,
    },
    // shallowMount auto-stubs AdditionalInfo like every other child; that
    // would swallow the mocked hasFields/submit surface the tests below
    // depend on, so render the (mocked) real implementation instead.
    global: { stubs: { AdditionalInfo: false } },
  })
}

beforeEach(() => {
  errorNotification.mockClear()
  Object.keys(hasFieldsMap).forEach((k) => delete hasFieldsMap[k])
  Object.keys(validMap).forEach((k) => delete validMap[k])
  Object.keys(silentMap).forEach((k) => delete silentMap[k])
  submitCalls.length = 0
})

describe('AdditionalFieldsSection — wrapping', () => {
  it('wraps its content in FieldValuePreviewProvider', () => {
    const wrapper = mountSection()
    expect(wrapper.findComponent({ name: 'FieldValuePreviewProvider' }).exists()).toBe(true)
  })
})

describe('AdditionalFieldsSection — change/release stage sections', () => {
  it('renders one flat captioned section per stage carrying custom fields — no nested collapse', () => {
    const wrapper = mountSection({ moduleName: 'change' })
    const stages = wrapper.findAll('.afs-stage')
    expect(stages).toHaveLength(3)
    expect(stages.map((s) => s.find('.afs-stage-caption').text())).toEqual([
      'all',
      'Planning',
      'Review',
    ])
    expect(wrapper.findComponent({ name: 'MCollapse' }).exists()).toBe(false)
  })

  it('drops a stage whose fields the search does not match, keeping the one it does', () => {
    const wrapper = mountSection({ moduleName: 'change', searchQuery: 'rollout' })
    expect(wrapper.findAll('.afs-stage-caption').map((c) => c.text())).toEqual(['Planning'])
  })

  it('builds the release stage list off releaseFields', () => {
    const wrapper = mountSection({ moduleName: 'release' })
    // Only 'all' and 'build' fields were provided by the mock.
    expect(wrapper.findAll('.afs-stage')).toHaveLength(2)
  })

  it('only the active stage (and the always-on "all" bucket) is enabled', () => {
    const wrapper = mountSection({ moduleName: 'change', changeStage: 'planning' })
    const infos = wrapper.findAllComponents({ name: 'AdditionalInfo' })
    const byStage = Object.fromEntries(infos.map((i) => [i.props('stage'), i.props('disabled')]))
    expect(byStage.all).toBe(false)
    expect(byStage.planning).toBe(false)
    expect(byStage.review).toBe(true)
  })

  it('disables every stage, including "all", when the section itself is disabled', () => {
    const wrapper = mountSection({ moduleName: 'change', changeStage: 'planning', disabled: true })
    const infos = wrapper.findAllComponents({ name: 'AdditionalInfo' })
    infos.forEach((i) => expect(i.props('disabled')).toBe(true))
  })

  it('shows the Update button only for an enabled stage that has fields', async () => {
    hasFieldsMap.review = false
    const wrapper = mountSection({ moduleName: 'change', changeStage: 'planning' })
    // The stage refs populate via the `:ref` callback after the initial patch,
    // so the button's v-if only settles on the next tick.
    await wrapper.vm.$nextTick()
    const buttons = wrapper.findAll('.afs-submit')
    // 'all' (enabled, hasFields) + 'planning' (enabled, hasFields) = 2.
    // 'review' is disabled (not the active stage) AND reports no fields.
    expect(buttons).toHaveLength(2)
  })

  it('hides the Update button for an enabled stage that reports no fields', async () => {
    hasFieldsMap.planning = false
    const wrapper = mountSection({ moduleName: 'change', changeStage: 'planning' })
    await wrapper.vm.$nextTick()
    const buttons = wrapper.findAll('.afs-submit')
    // Only 'all' remains — 'planning' is enabled but fieldless, 'review' is disabled.
    expect(buttons).toHaveLength(1)
  })

  it("clicking a stage's Update button calls that stage ref's submit()", async () => {
    const wrapper = mountSection({ moduleName: 'change', changeStage: 'planning' })
    await wrapper.vm.$nextTick()
    // Stage order is ['all', 'planning', 'review']; only 'all' and 'planning'
    // are enabled, so their buttons render in that order — the second is
    // 'planning'.
    const buttons = wrapper.findAll('.afs-submit')
    expect(buttons).toHaveLength(2)
    await buttons[1].trigger('click')
    expect(submitCalls).toEqual(['planning'])
  })
})

describe('AdditionalFieldsSection — non change/release modules', () => {
  it('renders a single AdditionalInfo and a single Update button', async () => {
    const wrapper = mountSection({ moduleName: 'request' })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAllComponents({ name: 'AdditionalInfo' })).toHaveLength(1)
    expect(wrapper.findAll('.afs-submit')).toHaveLength(1)
    expect(wrapper.findComponent({ name: 'MCollapse' }).exists()).toBe(false)
  })

  it('hides the Update button when the panel is disabled', async () => {
    const wrapper = mountSection({ moduleName: 'request', disabled: true })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.afs-submit')).toHaveLength(0)
  })
})

describe('AdditionalFieldsSection — update propagation', () => {
  it("emits 'update:modelValue' when the single-stage Update button is clicked", async () => {
    const wrapper = mountSection({ moduleName: 'request' })
    await wrapper.vm.$nextTick()
    await wrapper.find('.afs-submit').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ field_undefined: undefined }])
  })
})

describe('AdditionalFieldsSection — form layout (the expand modal)', () => {
  it('drops the preview provider and the per-stage Update buttons', async () => {
    const wrapper = mountSection({ moduleName: 'change', changeStage: 'planning', layout: 'form' })
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FieldValuePreviewProvider' }).exists()).toBe(false)
    expect(wrapper.findAll('.afs-submit')).toHaveLength(0)
    expect(wrapper.findAll('.afs-stage--form')).toHaveLength(3)
  })

  it('submit() collects every editable stage into ONE save, in order, and reports it saved', async () => {
    const updateFn = vi.fn()
    const wrapper = mountSection({
      moduleName: 'change',
      changeStage: 'planning',
      layout: 'form',
      updateFn,
    })
    await wrapper.vm.$nextTick()
    const saved = await wrapper.vm.submit()
    expect(submitCalls).toEqual(['all', 'planning'])
    expect(updateFn).toHaveBeenCalledTimes(1)
    expect(updateFn).toHaveBeenCalledWith({ field_all: 'all', field_planning: 'planning' })
    expect(saved).toBe(true)
  })

  it('submit() validates every stage first and saves nothing if one fails', async () => {
    validMap.planning = false
    const updateFn = vi.fn()
    const wrapper = mountSection({
      moduleName: 'change',
      changeStage: 'planning',
      layout: 'form',
      updateFn,
    })
    await wrapper.vm.$nextTick()
    expect(await wrapper.vm.submit()).toBe(false)
    expect(submitCalls).toEqual([])
    expect(updateFn).not.toHaveBeenCalled()
    // Same toast FlotoForm raises on an invalid submit, once.
    expect(errorNotification).toHaveBeenCalledTimes(1)
    expect(errorNotification.mock.calls[0][0].key).toBe('formError')
  })

  it('submit() reports nothing saved when no stage is editable', async () => {
    const wrapper = mountSection({ moduleName: 'change', layout: 'form', disabled: true })
    await wrapper.vm.$nextTick()
    expect(await wrapper.vm.submit()).toBe(false)
    expect(submitCalls).toEqual([])
  })

  it('aggregates the field counts across stages for the modal header', async () => {
    hasFieldsMap.review = false
    const wrapper = mountSection({ moduleName: 'change', changeStage: 'planning', layout: 'form' })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.visibleFieldCount).toBe(4)
    expect(wrapper.vm.totalFieldCount).toBe(6)
    expect(wrapper.vm.hasFields).toBe(true)
  })

  it('submit() gives up after 5s when a form never emits, saving nothing', async () => {
    vi.useFakeTimers()
    try {
      silentMap.all = true
      const updateFn = vi.fn()
      const wrapper = mountSection({
        moduleName: 'change',
        changeStage: 'planning',
        layout: 'form',
        updateFn,
      })
      await wrapper.vm.$nextTick()
      const pending = wrapper.vm.submit()
      await vi.advanceTimersByTimeAsync(5000)
      expect(await pending).toBe(false)
      expect(submitCalls).toEqual(['all'])
      expect(updateFn).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('submit() skips a stage that never emits only after it times out, not before', async () => {
    vi.useFakeTimers()
    try {
      silentMap.all = true
      const wrapper = mountSection({ moduleName: 'change', layout: 'form', updateFn: vi.fn() })
      await wrapper.vm.$nextTick()
      let settled = false
      wrapper.vm.submit().then(() => (settled = true))
      await vi.advanceTimersByTimeAsync(4999)
      expect(settled).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('reports updating while any stage form is saving', async () => {
    const wrapper = mountSection({ moduleName: 'change', changeStage: 'planning', layout: 'form' })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.updating).toBe(false)
    wrapper.findAllComponents({ name: 'AdditionalInfo' })[1].vm.updating = true
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.updating).toBe(true)
  })
})
