import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockAllowedModules = {
  value: [
    'admin.request_management',
    'admin.problem_management',
    'admin.change_management',
    'admin.release_management',
  ],
}
const mockRouterReplace = vi.fn()
const mockFetchStatus = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: mockRouterReplace }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: mockAllowedModules,
  }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    fetch: mockFetchStatus,
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div class="stub-QualificationList" />',
    props: ['modelValue', 'moduleName', 'qualificationOptions'],
    emits: ['update:modelValue'],
  },
}))

vi.mock('@components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    template: '<div class="stub-MultipleFormItems"></div>',
    props: ['modelValue', 'defaultData', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
  },
}))

const makeDefaultValue = (overrides = {}) => ({
  moduleName: 'request',
  name: '',
  description: '',
  states: [],
  enabled: true,
  ...overrides,
})

const makeSupportData = (overrides = {}) => ({
  qualifications: [],
  actions: [],
  ...overrides,
})

const makeBackRoute = () => ({ name: 'change-model.' })

import ChangeModelForm from '../change-model-form.vue'

describe('components/change-model-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockAllowedModules.value = [
      'admin.request_management',
      'admin.problem_management',
      'admin.change_management',
      'admin.release_management',
    ]
  })

  const multipleFormItemsStub = {
    name: 'MultipleFormItems',
    template: '<div class="stub-MultipleFormItems"></div>',
    props: ['modelValue', 'defaultData', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
  }

  const mount = (defaultValue = makeDefaultValue(), supportData = makeSupportData()) =>
    shallowMount(ChangeModelForm, {
      props: {
        defaultValue,
        supportData,
        processing: false,
        backRoute: makeBackRoute(),
      },
      global: { stubs: { MultipleFormItems: multipleFormItemsStub } },
    })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoFixedView wrapper', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoFixedView').exists()).toBe(true)
  })

  it('renders FlotoForm inside', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoForm').exists()).toBe(true)
  })

  // ── Props ──────────────────────────────────────────────────
  it('exposes processing prop', () => {
    const wrapper = shallowMount(ChangeModelForm, {
      props: {
        defaultValue: makeDefaultValue(),
        supportData: makeSupportData(),
        processing: true,
        backRoute: makeBackRoute(),
      },
      global: { stubs: { MultipleFormItems: multipleFormItemsStub } },
    })
    expect(wrapper.props('processing')).toBe(true)
  })

  it('passes the catalog item id to each state condition', () => {
    const wrapper = shallowMount(ChangeModelForm, {
      props: {
        defaultValue: makeDefaultValue({ parentId: 3 }),
        supportData: makeSupportData(),
        processing: false,
        backRoute: makeBackRoute(),
      },
      global: {
        stubs: {
          MultipleFormItems: {
            template: '<div><slot :item="{ qualifications: {} }" :index="0" /></div>',
          },
        },
      },
    })
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('moduleName')).toBe('request')
    const list = wrapper.findComponent({ name: 'QualificationList' })
    expect(list.vm.$attrs['parent-id'] ?? list.vm.$attrs.parentId).toBe(3)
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

  // ── availableModules ───────────────────────────────────────
  it('populates availableModules from allowed modules on mount', () => {
    const wrapper = mount()
    expect(wrapper.vm.$.setupState.availableModules).toContain('request')
    expect(wrapper.vm.$.setupState.availableModules).toContain('problem')
  })

  it('omits unlicensed modules from availableModules', () => {
    mockAllowedModules.value = ['admin.request_management']
    const wrapper = mount()
    expect(wrapper.vm.$.setupState.availableModules).toEqual(['request'])
  })

  // ── permission gate ────────────────────────────────────────
  it('redirects to 404 when request module lacks admin.request_management', () => {
    mockAllowedModules.value = ['admin.problem_management']
    mount(makeDefaultValue({ moduleName: 'request' }))
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when change module lacks admin.change_management', () => {
    mockAllowedModules.value = ['admin.request_management']
    mount(makeDefaultValue({ moduleName: 'change' }))
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does NOT redirect when permissions are all present', () => {
    const wrapper = mount(makeDefaultValue({ moduleName: 'request' }))
    expect(mockRouterReplace).not.toHaveBeenCalledWith({ name: '404' })
  })

  // ── fetchStatus ────────────────────────────────────────────
  it('calls fetchStatus with moduleName on mount', () => {
    mount(makeDefaultValue({ moduleName: 'problem' }))
    expect(mockFetchStatus).toHaveBeenCalledWith('problem')
  })

  it('does NOT call fetchStatus when moduleName is missing', () => {
    mockAllowedModules.value = ['admin.request_management']
    mount(makeDefaultValue({ moduleName: '' }))
    expect(mockFetchStatus).not.toHaveBeenCalled()
  })

  // ── handleSubmit ───────────────────────────────────────────
  it('handleSubmit emits save with formData', () => {
    const wrapper = mount(makeDefaultValue({ name: 'My Model', moduleName: 'change' }))
    wrapper.vm.$.setupState.handleSubmit()
    const emitted = wrapper.emitted('save')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toMatchObject({ name: 'My Model', moduleName: 'change' })
  })

  // ── resetFormData ──────────────────────────────────────────
  it('resetFormData emits module-change with new moduleName', () => {
    const wrapper = mount(makeDefaultValue({ moduleName: 'request' }))
    wrapper.vm.$.setupState.formData.moduleName = 'problem'
    wrapper.vm.$.setupState.resetFormData()
    const emitted = wrapper.emitted('module-change')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toBe('problem')
  })

  it('resetFormData resets formData while preserving new moduleName', () => {
    const wrapper = mount(makeDefaultValue({ moduleName: 'request', name: 'Old Name' }))
    wrapper.vm.$.setupState.formData.moduleName = 'change'
    wrapper.vm.$.setupState.resetFormData()
    expect(wrapper.vm.$.setupState.formData.moduleName).toBe('change')
    expect(wrapper.vm.$.setupState.formData.name).toBe('Old Name')
  })

  // ── triggerSubmit ──────────────────────────────────────────
  it('triggerSubmit calls flotoFormRef.submit() when ref is set', () => {
    const wrapper = mount()
    const submitMock = vi.fn()
    wrapper.vm.$.setupState.flotoFormRef = { submit: submitMock }
    wrapper.vm.$.setupState.triggerSubmit()
    expect(submitMock).toHaveBeenCalledOnce()
  })

  it('triggerSubmit does nothing when flotoFormRef is null', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.flotoFormRef = null
    expect(() => wrapper.vm.$.setupState.triggerSubmit()).not.toThrow()
  })

  // State pickers default to mounting into the nearest `.ps`, which
  // PerfectScrollbar pins to overflow:hidden — the menu then flips above its
  // field and clamps to the container top instead of opening under it.
  it('exposes a body popup container for the state pickers', () => {
    const wrapper = mount()
    expect(wrapper.vm.$.setupState.getPopupContainer()).toBe(document.body)
  })
})

// Bug 50369: this page's condition pickers mount at document.body, and Ant never
// repositions a body-mounted overlay when an inner scroll region scrolls.
describe('scroll viewport popup tracking (Bug 50369)', () => {
  it('keeps v-floto-popup-scroll on the scroll view', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/modules/change-model/components/change-model-form.vue'),
      'utf-8'
    )
    expect(source).toMatch(/<FlotoScrollView[^>]*v-floto-popup-scroll/)
  })
})

describe('state picker popup container', () => {
  it('passes a body popup container to both From State and To State pickers', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/modules/change-model/components/change-model-form.vue'),
      'utf-8'
    )
    const overrides = source.match(/:get-popup-container="getPopupContainer"/g) || []
    expect(overrides).toHaveLength(2)
  })
})
