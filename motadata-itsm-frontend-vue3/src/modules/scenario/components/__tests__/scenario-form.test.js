import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' } }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

const mockEnsurePickerData = vi.fn()
const mockEnsurePickerDataForActions = vi.fn()

vi.mock('@/components/workflow/composables/useWorkflowPickerDataLoader', () => ({
  useWorkflowPickerDataLoader: () => ({
    ensurePickerData: mockEnsurePickerData,
    ensurePickerDataForActions: mockEnsurePickerDataForActions,
  }),
}))

vi.mock('@/components/action/action-list.vue', () => ({
  default: {
    name: 'ActionList',
    template: '<div class="stub-ActionList" />',
    props: ['modelValue', 'moduleName', 'actionOptions', 'parentId', 'useCcEmail'],
    emits: ['update:modelValue'],
  },
}))

vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div class="stub-QualificationList" />',
    props: ['moduleName', 'parentId', 'modelValue', 'operators', 'qualificationOptions'],
    emits: ['update:modelValue'],
  },
}))

import ScenarioForm from '../scenario-form.vue'

const makeDefaultValue = (overrides = {}) => ({
  id: undefined,
  name: '',
  description: '',
  moduleName: 'request',
  qualifications: { groups: [], operators: [] },
  actions: [],
  ...overrides,
})

const makeSupportData = (overrides = {}) => ({
  qualifications: [],
  actions: [],
  ...overrides,
})

const makeBackRoute = () => ({ name: 'admin.scenario' })

describe('components/scenario-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const qualificationListStub = {
    name: 'QualificationList',
    template: '<div class="stub-QualificationList" />',
    props: ['moduleName', 'parentId', 'modelValue', 'operators', 'qualificationOptions'],
    emits: ['update:modelValue'],
  }

  const mount = (defaultValue = makeDefaultValue(), supportData = makeSupportData()) =>
    shallowMount(ScenarioForm, {
      props: {
        defaultValue,
        supportData,
        processing: false,
        backRoute: makeBackRoute(),
      },
      global: { stubs: { QualificationList: qualificationListStub } },
    })

  // ── Rendering ──────────────────────────────────────────────
  it('renders without crashing', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  // ── Props ──────────────────────────────────────────────────
  it('exposes processing prop', () => {
    const wrapper = shallowMount(ScenarioForm, {
      props: {
        defaultValue: makeDefaultValue(),
        supportData: makeSupportData(),
        processing: true,
        backRoute: makeBackRoute(),
      },
      global: { stubs: { QualificationList: qualificationListStub } },
    })
    expect(wrapper.props('processing')).toBe(true)
  })

  // ── qualificationOptions ───────────────────────────────────
  it('qualificationOptions returns supportData.qualifications', () => {
    const quals = [{ id: 'status', label: 'Status' }]
    const wrapper = mount(makeDefaultValue(), makeSupportData({ qualifications: quals }))
    expect(wrapper.vm.$.setupState.qualificationOptions).toEqual(quals)
  })

  it('qualificationOptions returns empty array when supportData has none', () => {
    const wrapper = mount(makeDefaultValue(), makeSupportData({ qualifications: undefined }))
    expect(wrapper.vm.$.setupState.qualificationOptions).toEqual([])
  })

  it('passes the catalog item id to the conditions', () => {
    const wrapper = mount(makeDefaultValue({ parentId: 3 }))
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('parentId')).toBe(3)
  })

  // ── actionOptions ──────────────────────────────────────────
  it('actionOptions returns supportData.actions', () => {
    const actions = [{ id: 'assign', label: 'Assign' }]
    const wrapper = mount(makeDefaultValue(), makeSupportData({ actions }))
    expect(wrapper.vm.$.setupState.actionOptions).toEqual(actions)
  })

  it('actionOptions returns empty array when supportData has none', () => {
    const wrapper = mount(makeDefaultValue(), makeSupportData({ actions: undefined }))
    expect(wrapper.vm.$.setupState.actionOptions).toEqual([])
  })

  // ── showModuleSelection ────────────────────────────────────
  it('showModuleSelection is true for non-service-catalog modules', () => {
    const wrapper = mount(makeDefaultValue({ moduleName: 'request' }))
    expect(wrapper.vm.$.setupState.showModuleSelection).toBe(true)
  })

  it('showModuleSelection is false for service_catalog module', () => {
    const wrapper = mount(makeDefaultValue({ moduleName: 'service_catalog' }))
    expect(wrapper.vm.$.setupState.showModuleSelection).toBe(false)
  })

  // ── ensurePickerData on setup ──────────────────────────────
  it('calls ensurePickerData with technician and technicianGroup on setup', () => {
    mount(makeDefaultValue({ moduleName: 'request' }))
    expect(mockEnsurePickerData).toHaveBeenCalledWith(['technician', 'technicianGroup'], 'request')
  })

  // ── handleSubmit ───────────────────────────────────────────
  it('handleSubmit emits save with scenario data', () => {
    const wrapper = mount(makeDefaultValue({ name: 'My Scenario' }))
    const collectQualifications = vi.fn().mockReturnValue({ groups: [], operators: [] })
    wrapper.vm.$.setupState.qualificationList = { collectQualifications }
    wrapper.vm.$.setupState.handleSubmit()
    const emitted = wrapper.emitted('save')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toMatchObject({ name: 'My Scenario' })
  })
})

// Bug 50369: this page's condition pickers mount at document.body, and Ant never
// repositions a body-mounted overlay when an inner scroll region scrolls.
describe('scroll viewport popup tracking (Bug 50369)', () => {
  it('keeps v-floto-popup-scroll on the scroll view', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/modules/scenario/components/scenario-form.vue'),
      'utf-8'
    )
    expect(source).toMatch(/<FlotoScrollView[^>]*v-floto-popup-scroll/)
  })
})
