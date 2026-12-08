import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { mockCreatePackages, mockPush, mockGetModuleRoute } = vi.hoisted(() => ({
  mockCreatePackages: vi.fn(),
  mockPush: vi.fn(),
  mockGetModuleRoute: vi.fn((module, route) => ({ name: route ? `${module}.${route}` : module })),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock('../../packages-api', () => ({
  createPackagesApi: (...args) => mockCreatePackages(...args),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

vi.mock('../../components/form-components/packages-form.vue', () => ({
  default: {
    name: 'PackagesForm',
    props: ['defaultValue'],
    emits: ['submit'],
    template: '<div class="packages-form-stub" />',
    methods: {
      submit() {
        this.$emit('submit', { displayName: 'Submitted', fileType: 'msi' })
      },
    },
  },
}))

import CreatePackages from '../create.vue'

describe('packages/views/create.vue (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCreatePackages.mockResolvedValue({ id: 99 })
  })

  it('renders without errors', () => {
    const wrapper = mount(CreatePackages)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name CreatePackages', () => {
    const wrapper = mount(CreatePackages)
    expect(wrapper.vm.$options.name).toBe('CreatePackages')
  })

  it('initializes defaultData with msi/shared_directory/windows defaults', () => {
    const wrapper = mount(CreatePackages)
    const dd = wrapper.vm.$.setupState.defaultData
    expect(dd.fileType).toBe('msi')
    expect(dd.fileLocation).toBe('shared_directory')
    expect(dd.osPlatform).toBe('windows')
    expect(dd.installationAction).toEqual({
      preInstallationAction: [],
      postInstallationAction: [],
    })
    expect(dd.unInstallationAction).toEqual({})
  })

  it('processing flag defaults to false', () => {
    const wrapper = mount(CreatePackages)
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('loading flag defaults to false', () => {
    const wrapper = mount(CreatePackages)
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('submitForm calls form ref submit', () => {
    const wrapper = mount(CreatePackages)
    const submit = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit }
    wrapper.vm.$.setupState.submitForm()
    expect(submit).toHaveBeenCalled()
  })

  it('handleFormSubmitted calls createPackagesApi with payload', async () => {
    const wrapper = mount(CreatePackages)
    await wrapper.vm.$.setupState.handleFormSubmitted({ displayName: 'New' })
    expect(mockCreatePackages).toHaveBeenCalledWith(
      expect.objectContaining({ displayName: 'New' })
    )
  })

  it('navigates to packages list on success', async () => {
    const wrapper = mount(CreatePackages)
    await wrapper.vm.$.setupState.handleFormSubmitted({ displayName: 'New' })
    await flushPromises()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('packages')
    expect(mockPush).toHaveBeenCalledWith({ name: 'packages' })
  })

  it('processing flag toggles around API call', async () => {
    let resolvePromise
    mockCreatePackages.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve
      })
    )
    const wrapper = mount(CreatePackages)
    const promise = wrapper.vm.$.setupState.handleFormSubmitted({ displayName: 'New' })
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    resolvePromise({ id: 1 })
    await promise
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('processing flag clears even when API rejects', async () => {
    mockCreatePackages.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mount(CreatePackages)
    await wrapper.vm.$.setupState.handleFormSubmitted({}).catch(() => {})
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('passes defaultData to PackagesForm', () => {
    const wrapper = mount(CreatePackages)
    const form = wrapper.findComponent({ name: 'PackagesForm' })
    expect(form.props('defaultValue').fileType).toBe('msi')
  })

  it('handleFormSubmitted forwards spread of packages payload', async () => {
    const wrapper = mount(CreatePackages)
    await wrapper.vm.$.setupState.handleFormSubmitted({ displayName: 'A', extra: 'B' })
    expect(mockCreatePackages).toHaveBeenCalledWith({ displayName: 'A', extra: 'B' })
  })
})
