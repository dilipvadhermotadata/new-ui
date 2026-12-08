import { vi, describe, it, expect, beforeEach } from 'vitest'

// Hoisted mocks
const { mockMethods, mockData, mockGetFormApi, mockUseFormMethods } = vi.hoisted(() => ({
  mockMethods: {
    setCurrentModule: vi.fn(),
    setParentResourceId: vi.fn(),
    setFormElements: vi.fn(),
    setLoading: vi.fn(),
    setInitialized: vi.fn(),
    setUsedSystemControls: vi.fn(),
    init: vi.fn(() => Promise.resolve()),
  },
  mockData: { loading: false, currentFormElements: [] },
  mockGetFormApi: vi.fn(() => Promise.resolve({ id: 1, fields: [], systemFields: [] })),
  mockUseFormMethods: {
    fetchForm: vi.fn(),
  },
}))

const mockRoute = {
  params: { moduleName: 'request' },
  query: {},
}

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {}, fullPath: '/' } },
  }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_MOVEMENT: 'asset_movement',
    USER: 'user',
    FEEDBACK: 'feedback',
    PRODUCT: 'product',
    VENDOR: 'vendor',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    TASK: 'task',
    SOFTWARE_LICENSE: 'software_license',
    USER_SURVEY: 'user_survey',
  },
}))

vi.mock('../../state', () => ({
  data: mockData,
  methods: mockMethods,
}))

vi.mock('../../form-api', () => ({
  getFormApi: mockGetFormApi,
}))

vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => mockUseFormMethods,
}))

// Mock web workers (referenced transitively through sub-components)
vi.mock('@/workers/index.js', () => ({
  default: {},
  hierarchyWorker: { buildHierarchy: vi.fn() },
}))

// Stub child components to avoid deep transitive imports
vi.mock('../../components/controls.vue', () => ({
  default: { name: 'Controls', template: '<div class="stub-controls" />' },
}))

vi.mock('../../components/preview.vue', () => ({
  default: { name: 'Preview', template: '<div class="stub-preview" />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import FormBuilder from '../builder.vue'
// builder.vue lives in views/ so we import one level up from __tests__

function mountBuilder(routeParams = { moduleName: 'request' }, query = {}) {
  mockRoute.params = routeParams
  mockRoute.query = query
  return shallowMount(FormBuilder)
}

describe('FormBuilder (builder.vue)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    // Restore implementations after clearAllMocks
    mockMethods.init.mockImplementation(() => Promise.resolve())
    mockGetFormApi.mockResolvedValue({ id: 1, fields: [], systemFields: [] })
    mockRoute.params = { moduleName: 'request' }
    mockRoute.query = {}
  })

  it('mounts without errors', async () => {
    const wrapper = mountBuilder()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  // ─── initializeExcludedControls ────────────────────────────────────────────

  describe('initializeExcludedControls', () => {
    it('excludes section and upload for USER module', async () => {
      const wrapper = mountBuilder({ moduleName: 'user' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('section')
      expect(excluded).toContain('upload')
    })

    it('excludes section and upload for FEEDBACK module', async () => {
      const wrapper = mountBuilder({ moduleName: 'feedback' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('section')
      expect(excluded).toContain('upload')
    })

    // A feedback response takes a URL but never an amount (ACF_001).
    it('excludes currency but keeps url for FEEDBACK module', async () => {
      const wrapper = mountBuilder({ moduleName: 'feedback' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('currency')
      expect(excluded).not.toContain('url')
    })

    it('keeps both url and currency for a module with no ACF restriction', async () => {
      const wrapper = mountBuilder({ moduleName: 'request' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).not.toContain('url')
      expect(excluded).not.toContain('currency')
    })

    it('excludes label for CONTRACT module', async () => {
      const wrapper = mountBuilder({ moduleName: 'contract' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('label')
    })

    it('excludes section and label for PRODUCT module', async () => {
      const wrapper = mountBuilder({ moduleName: 'product' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('section')
      expect(excluded).toContain('label')
    })

    it('excludes api and dynamic for non-REQUEST modules', async () => {
      const wrapper = mountBuilder({ moduleName: 'problem' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('api')
      expect(excluded).toContain('dynamic')
    })

    it('does NOT exclude api/dynamic for REQUEST module', async () => {
      const wrapper = mountBuilder({ moduleName: 'request' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).not.toContain('api')
      expect(excluded).not.toContain('dynamic')
    })

    it('excludes price-only controls for PURCHASE+price fieldType', async () => {
      const wrapper = mountBuilder({ moduleName: 'purchase' }, { fieldType: 'price' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('text')
      expect(excluded).toContain('textarea')
      expect(excluded).toContain('section')
    })

    // A price field holds an amount, so Currency belongs in the palette alongside Number.
    it('keeps currency available for PURCHASE+price fieldType', async () => {
      const wrapper = mountBuilder({ moduleName: 'purchase' }, { fieldType: 'price' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).not.toContain('currency')
      expect(excluded).not.toContain('number')
    })

    it('excludes section for SOFTWARE_LICENSE module', async () => {
      const wrapper = mountBuilder({ moduleName: 'software_license' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('section')
    })

    it('excludes rating, boolean, slider for non-USER_SURVEY/FEEDBACK modules', async () => {
      const wrapper = mountBuilder({ moduleName: 'request' })
      await flushPromises()
      const excluded = wrapper.vm.$.setupState.excludedControls
      expect(excluded).toContain('rating')
      expect(excluded).toContain('boolean')
      expect(excluded).toContain('slider')
    })
  })

  // ─── allowSplitField ────────────────────────────────────────────────────────

  describe('allowSplitField computed', () => {
    it('returns false for PURCHASE with price fieldType', async () => {
      const wrapper = mountBuilder({ moduleName: 'purchase' }, { fieldType: 'price' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.allowSplitField).toBe(false)
    })

    it('returns false for FEEDBACK module', async () => {
      const wrapper = mountBuilder({ moduleName: 'feedback' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.allowSplitField).toBe(false)
    })

    it('returns true for REQUEST module', async () => {
      const wrapper = mountBuilder({ moduleName: 'request' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.allowSplitField).toBe(true)
    })

    it('returns true for PROBLEM module', async () => {
      const wrapper = mountBuilder({ moduleName: 'problem' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.allowSplitField).toBe(true)
    })
  })

  // ─── allowRequestFieldMapping ───────────────────────────────────────────────

  describe('allowRequestFieldMapping computed', () => {
    it('returns true only for REQUEST module', async () => {
      const wrapper = mountBuilder({ moduleName: 'request' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.allowRequestFieldMapping).toBe(true)
    })

    it('returns false for PROBLEM module', async () => {
      const wrapper = mountBuilder({ moduleName: 'problem' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.allowRequestFieldMapping).toBe(false)
    })

    it('returns false for FEEDBACK module', async () => {
      const wrapper = mountBuilder({ moduleName: 'feedback' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.allowRequestFieldMapping).toBe(false)
    })

    it('returns false for CHANGE module', async () => {
      const wrapper = mountBuilder({ moduleName: 'change' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.allowRequestFieldMapping).toBe(false)
    })
  })

  // ─── initializeForm ────────────────────────────────────────────────────────

  describe('initializeForm', () => {
    it('calls setCurrentModule with moduleName on mount', async () => {
      mountBuilder({ moduleName: 'problem' })
      await flushPromises()
      expect(mockMethods.setCurrentModule).toHaveBeenCalledWith('problem')
    })

    it('calls getFormApi with moduleName', async () => {
      mountBuilder({ moduleName: 'request' })
      await flushPromises()
      expect(mockGetFormApi).toHaveBeenCalledWith('request')
    })

    it('calls setLoading(false) after form loads', async () => {
      mountBuilder()
      await flushPromises()
      expect(mockMethods.setLoading).toHaveBeenCalledWith(false)
    })

    it('calls setInitialized(true) after form loads', async () => {
      mountBuilder()
      await flushPromises()
      expect(mockMethods.setInitialized).toHaveBeenCalledWith(true)
    })
  })
})
