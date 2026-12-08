import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { mockGetPackages, mockUpdatePackages, mockPush, mockReplace, mockRoute, mockGetModuleRoute } =
  vi.hoisted(() => ({
    mockGetPackages: vi.fn(),
    mockUpdatePackages: vi.fn(),
    mockPush: vi.fn(),
    mockReplace: vi.fn(),
    mockRoute: { params: { id: 42 }, query: {} },
    mockGetModuleRoute: vi.fn((module, route) => ({
      name: route ? `${module}.${route}` : module,
    })),
  }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useRoute: () => mockRoute,
}))

vi.mock('../../packages-api', () => ({
  getPackagesApi: (...args) => mockGetPackages(...args),
  updatePackagesApi: (...args) => mockUpdatePackages(...args),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

vi.mock('../../components/form-components/packages-form.vue', () => ({
  default: {
    name: 'PackagesForm',
    props: ['defaultValue', 'disabled'],
    emits: ['submit'],
    template: '<div class="packages-form-stub" />',
  },
}))

import EditPackages from '../edit.vue'

describe('packages/views/edit.vue (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.params = { id: 42 }
    mockRoute.query = {}
    mockGetPackages.mockResolvedValue({ id: 42, displayName: 'Loaded' })
    mockUpdatePackages.mockResolvedValue({ id: 42 })
  })

  it('renders without errors', () => {
    const wrapper = mount(EditPackages)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name EditPackages', () => {
    const wrapper = mount(EditPackages)
    expect(wrapper.vm.$options.name).toBe('EditPackages')
  })

  it('calls getPackagesApi with route param id on mount', () => {
    mount(EditPackages)
    expect(mockGetPackages).toHaveBeenCalledWith(42)
  })

  it('populates defaultData and clears loading on success', async () => {
    const wrapper = mount(EditPackages)
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
    expect(wrapper.vm.$.setupState.defaultData.displayName).toBe('Loaded')
  })

  it('redirects to 404 on getPackagesApi failure', async () => {
    mockGetPackages.mockRejectedValueOnce(new Error('not found'))
    mount(EditPackages)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('disabled computed is false when prop and query are absent', () => {
    const wrapper = mount(EditPackages)
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })

  it('disabled computed is true when disabled prop is true', () => {
    const wrapper = mount(EditPackages, { props: { disabled: true } })
    expect(wrapper.vm.$.setupState.disabled).toBe(true)
  })

  it('disabled computed is true when query.disabled is set', () => {
    mockRoute.query = { disabled: 'true' }
    const wrapper = mount(EditPackages)
    expect(wrapper.vm.$.setupState.disabled).toBe(true)
  })

  it('submitForm delegates to form ref submit', () => {
    const wrapper = mount(EditPackages)
    const submit = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit }
    wrapper.vm.$.setupState.submitForm()
    expect(submit).toHaveBeenCalled()
  })

  it('handleFormSubmitted calls updatePackagesApi with payload', async () => {
    const wrapper = mount(EditPackages)
    await wrapper.vm.$.setupState.handleFormSubmitted({ id: 42, displayName: 'X' })
    expect(mockUpdatePackages).toHaveBeenCalledWith(
      expect.objectContaining({ id: 42, displayName: 'X' })
    )
  })

  it('navigates to packages list on update success', async () => {
    const wrapper = mount(EditPackages)
    await wrapper.vm.$.setupState.handleFormSubmitted({ id: 42 })
    await flushPromises()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('packages')
    expect(mockPush).toHaveBeenCalledWith({ name: 'packages' })
  })

  it('processing flag toggles around update API call', async () => {
    let resolvePromise
    mockUpdatePackages.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve
      })
    )
    const wrapper = mount(EditPackages)
    const promise = wrapper.vm.$.setupState.handleFormSubmitted({ id: 42 })
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    resolvePromise({ id: 42 })
    await promise
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('processing flag clears even when update rejects', async () => {
    mockUpdatePackages.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mount(EditPackages)
    await wrapper.vm.$.setupState.handleFormSubmitted({ id: 42 }).catch(() => {})
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('disabled prop default is false', () => {
    const wrapper = mount(EditPackages)
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('passes disabled and defaultData to PackagesForm', async () => {
    const wrapper = mount(EditPackages, { props: { disabled: true } })
    await flushPromises()
    const form = wrapper.findComponent({ name: 'PackagesForm' })
    expect(form.props('disabled')).toBe(true)
    expect(form.props('defaultValue').displayName).toBe('Loaded')
  })
})
