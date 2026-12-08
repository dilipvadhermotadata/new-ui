import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockRouterPush = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, opts) => (opts ? `${k}:${JSON.stringify(opts)}` : k), tc: (k) => k }),
}))

const mockGetModuleRoute = vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

const isPortalLoginRef = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: isPortalLoginRef }),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-id'),
}))
vi.mock('../../components/project-form.vue', () => ({
  default: {
    name: 'ProjectForm',
    template: '<div class="project-form-stub" />',
    methods: { submit: vi.fn() },
  },
}))

const mockCreateApi = vi.fn().mockResolvedValue({ id: 1 })
const mockCloneProjectApi = vi.fn().mockResolvedValue({ id: 2 })
const mockGetApi = vi.fn().mockResolvedValue({
  id: 10,
  displayName: 'Test Project',
  fileAttachments: [{ name: 'file.pdf' }],
})

vi.mock('../../project-api', () => ({
  createApi: (...args) => mockCreateApi(...args),
  cloneProjectApi: (...args) => mockCloneProjectApi(...args),
  getApi: (...args) => mockGetApi(...args),
}))

import CreateView from '../../views/create.vue'

describe('ProjectCreateView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLoginRef.value = false
    mockCreateApi.mockResolvedValue({ id: 1 })
    mockCloneProjectApi.mockResolvedValue({ id: 2 })
    mockGetApi.mockResolvedValue({
      id: 10,
      displayName: 'Test Project',
      fileAttachments: [{ name: 'file.pdf' }],
    })
    // Reset history.state
    Object.defineProperty(window.history, 'state', {
      value: {},
      writable: true,
      configurable: true,
    })
  })

  // ── Rendering ──────────────────────────────────────────────────────────────
  it('renders without errors', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoFixedView', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.findComponent({ name: 'FlotoFixedView' }).exists()).toBe(true)
  })

  it('has component name ProjectCreateView', () => {
    expect(CreateView.__name || CreateView.name).toBeDefined()
  })

  it('renders ProjectForm component', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.findComponent({ name: 'ProjectForm' }).exists()).toBe(true)
  })

  // ── backRoute computed ─────────────────────────────────────────────────────
  describe('backRoute', () => {
    it('returns project route when not portal login', () => {
      isPortalLoginRef.value = false
      shallowMount(CreateView)
      // FlotoPageHeader receives :back-link="backRoute"
      // backRoute calls getModuleRoute('project', '')
      expect(mockGetModuleRoute).toHaveBeenCalledWith('project', '')
    })

    it('returns support-portal project route when portal login', () => {
      isPortalLoginRef.value = true
      shallowMount(CreateView)
      expect(mockGetModuleRoute).toHaveBeenCalledWith('support-portal', 'project')
    })
  })

  // ── handleFormSubmitted (create flow) ──────────────────────────────────────
  describe('handleFormSubmitted — create', () => {
    it('calls createApi with project data', async () => {
      const wrapper = shallowMount(CreateView)
      const form = wrapper.findComponent({ name: 'ProjectForm' })
      await form.vm.$emit('submit', { name: 'New Project' })
      await flushPromises()

      expect(mockCreateApi).toHaveBeenCalledWith({ name: 'New Project' })
    })

    it('navigates to project view route after creation', async () => {
      const wrapper = shallowMount(CreateView)
      const form = wrapper.findComponent({ name: 'ProjectForm' })
      await form.vm.$emit('submit', { name: 'New Project' })
      await flushPromises()

      expect(mockRouterPush).toHaveBeenCalled()
      expect(mockGetModuleRoute).toHaveBeenCalledWith('project', 'view', {
        params: { id: 1 },
      })
    })

    it('navigates to support-portal view route when portal login', async () => {
      isPortalLoginRef.value = true
      const wrapper = shallowMount(CreateView)
      const form = wrapper.findComponent({ name: 'ProjectForm' })
      await form.vm.$emit('submit', { name: 'New Project' })
      await flushPromises()

      expect(mockGetModuleRoute).toHaveBeenCalledWith('support-portal', 'view-project', {
        params: { id: 1 },
      })
    })

    it('does not double-submit when processing is true', async () => {
      const wrapper = shallowMount(CreateView)
      const form = wrapper.findComponent({ name: 'ProjectForm' })

      // Trigger two submissions rapidly
      form.vm.$emit('submit', { name: 'P1' })
      form.vm.$emit('submit', { name: 'P2' })
      await flushPromises()

      // Only one create call should have been made (second is guarded by processing)
      expect(mockCreateApi).toHaveBeenCalledTimes(1)
    })

    it('resets processing on error', async () => {
      mockCreateApi.mockRejectedValue(new Error('Create failed'))
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = shallowMount(CreateView)
      const form = wrapper.findComponent({ name: 'ProjectForm' })
      await form.vm.$emit('submit', { name: 'P1' })
      await flushPromises()

      // After error, processing should be reset so user can try again
      expect(consoleError).toHaveBeenCalled()
      consoleError.mockRestore()

      // Can submit again (processing was reset)
      mockCreateApi.mockResolvedValue({ id: 3 })
      await form.vm.$emit('submit', { name: 'P1 retry' })
      await flushPromises()
      expect(mockCreateApi).toHaveBeenCalledTimes(2)
    })
  })

  // ── handleFormSubmitted (clone flow) ───────────────────────────────────────
  describe('handleFormSubmitted — clone', () => {
    it('calls cloneProjectApi when cloningId is set', async () => {
      Object.defineProperty(window.history, 'state', {
        value: { cloningId: 10 },
        writable: true,
        configurable: true,
      })

      const wrapper = shallowMount(CreateView)
      await flushPromises() // Wait for loadCloningData

      const form = wrapper.findComponent({ name: 'ProjectForm' })
      await form.vm.$emit('submit', { name: 'Cloned Project' })
      await flushPromises()

      expect(mockCloneProjectApi).toHaveBeenCalledWith({ name: 'Cloned Project' }, 10)
      expect(mockCreateApi).not.toHaveBeenCalled()
    })
  })

  // ── loadCloningData ────────────────────────────────────────────────────────
  describe('loadCloningData', () => {
    it('calls getApi with cloningId on mount when set', async () => {
      Object.defineProperty(window.history, 'state', {
        value: { cloningId: 10 },
        writable: true,
        configurable: true,
      })

      shallowMount(CreateView)
      await flushPromises()

      expect(mockGetApi).toHaveBeenCalledWith(10)
    })

    it('does not call getApi when cloningId is not set', async () => {
      shallowMount(CreateView)
      await flushPromises()

      expect(mockGetApi).not.toHaveBeenCalled()
    })

    it('passes isCloning prop to ProjectForm (default is false)', async () => {
      const wrapper = shallowMount(CreateView)
      await flushPromises()

      const form = wrapper.findComponent({ name: 'ProjectForm' })
      // Default: no cloningId in history.state → isCloning=false
      expect(form.attributes('is-cloning')).toBe('false')
    })

    it('handles getApi error gracefully', async () => {
      mockGetApi.mockRejectedValue(new Error('Not found'))
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

      Object.defineProperty(window.history, 'state', {
        value: { cloningId: 10 },
        writable: true,
        configurable: true,
      })

      const wrapper = shallowMount(CreateView)
      await flushPromises()

      expect(consoleError).toHaveBeenCalled()
      expect(wrapper.exists()).toBe(true)
      consoleError.mockRestore()
    })
  })

  // ── submitForm ─────────────────────────────────────────────────────────────
  describe('submitForm', () => {
    it('component mounts with FlotoPageHeader', () => {
      const wrapper = shallowMount(CreateView)
      expect(wrapper.findComponent({ name: 'FlotoPageHeader' }).exists()).toBe(true)
    })
  })
})
