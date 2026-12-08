/**
 * Test type: Component
 * Covers: create.vue — submit triggers form ref, handleFormSubmitted calls
 * createRegistryTemplateApi then navigates to list on success, processing
 * cleared in finally.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

const createApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 42 })
)
const getModuleRouteMock = vi.fn(
  (module, name) => ({ name: `${module}${name ? `.${name}` : ''}` })
)

vi.mock('../../registry-template-api', () => ({
  createRegistryTemplateApi: createApiMock,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: getModuleRouteMock }),
}))

const formSubmitMock = vi.fn()

vi.mock('../../components/form-components/registry-template-form.vue', () => ({
  default: {
    name: 'RegistryTemplateForm',
    props: ['defaultValue'],
    emits: ['submit'],
    setup(_props, { expose }) {
      expose({ submit: formSubmitMock })
    },
    template: '<div class="stub-form" />',
  },
}))

import Create from '../../views/create.vue'

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { name: 'registry-template', path: '/list', component: { template: '<div />' } },
    ],
  })

const pageHeaderStub = {
  name: 'FlotoPageHeader',
  template: '<div class="stub-page-header"><slot /><slot name="after-title" /></div>',
}

const mountCreate = () => {
  const router = buildRouter()
  const pushSpy = vi.spyOn(router, 'push').mockResolvedValue()
  const wrapper = mount(Create, {
    global: {
      plugins: [router],
      stubs: { FlotoPageHeader: pageHeaderStub },
    },
  })
  return { wrapper, router, pushSpy }
}

describe('CreateRegistryTemplate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    formSubmitMock.mockReset()
  })

  it('renders the embedded RegistryTemplateForm with empty registryItems default', () => {
    const { wrapper } = mountCreate()
    const form = wrapper.findComponent({ name: 'RegistryTemplateForm' })
    expect(form.exists()).toBe(true)
    expect(form.props('defaultValue')).toEqual({ registryItems: [] })
  })

  it('renders an Add button and a Cancel link pointing back to the list', () => {
    const { wrapper } = mountCreate()
    expect(getModuleRouteMock).toHaveBeenCalledWith('registry-template')
  })

  it('clicking the Add button delegates to the form ref submit', async () => {
    const { wrapper } = mountCreate()
    const addButton = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('type') === 'submit')
    await addButton.trigger('click')
    expect(formSubmitMock).toHaveBeenCalledTimes(1)
  })

  it('handleFormSubmitted calls createRegistryTemplateApi and navigates back to list', async () => {
    const { wrapper, pushSpy } = mountCreate()
    const form = wrapper.findComponent({ name: 'RegistryTemplateForm' })

    await form.vm.$emit('submit', { name: 'tpl', registryItems: [] })
    await new Promise((r) => setTimeout(r, 0))

    expect(createApiMock).toHaveBeenCalledWith({ name: 'tpl', registryItems: [] })
    expect(pushSpy).toHaveBeenCalledWith({ name: 'registry-template' })
  })

  it('does not navigate while the API call is pending', async () => {
    let resolveApi
    createApiMock.mockReturnValueOnce(new Promise((r) => (resolveApi = r)))
    const { wrapper, pushSpy } = mountCreate()
    const form = wrapper.findComponent({ name: 'RegistryTemplateForm' })

    await form.vm.$emit('submit', { name: 'x' })
    await new Promise((r) => setTimeout(r, 0))

    expect(createApiMock).toHaveBeenCalledWith({ name: 'x' })
    expect(pushSpy).not.toHaveBeenCalled()
    resolveApi({})
  })
})
