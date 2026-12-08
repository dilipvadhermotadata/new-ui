/**
 * Test type: Component
 * Covers: edit.vue — fetch on setup with route.params.id (success populates,
 * failure routes to 404), isDisabled gating from query OR prop, update flow
 * via update API + router push back to list.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

const getApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 9, name: 'tpl' }))
const updateApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 9 }))

vi.mock('../../registry-template-api', () => ({
  getRegistryTemplateApi: getApiMock,
  updateRegistryTemplateApi: updateApiMock,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (module, name) => ({
      name: `${module}${name ? `.${name}` : ''}`,
    }),
  }),
}))

const formSubmitMock = vi.fn()

vi.mock('../../components/form-components/registry-template-form.vue', () => ({
  default: {
    name: 'RegistryTemplateForm',
    props: ['defaultValue', 'disabled'],
    emits: ['submit'],
    setup(_props, { expose }) {
      expose({ submit: formSubmitMock })
    },
    template: '<div class="stub-form" :data-disabled="disabled" />',
  },
}))

import Edit from '../../views/edit.vue'

const pageHeaderStub = {
  name: 'FlotoPageHeader',
  props: ['title', 'backLink'],
  template: '<div class="stub-page-header" :data-title="title"><slot /><slot name="after-title" /></div>',
}

const buildRouter = (initial = '/edit/9') =>
  createRouter({
    history: createMemoryHistory(initial),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { name: 'registry-template', path: '/list', component: { template: '<div />' } },
      { name: '404', path: '/404', component: { template: '<div />' } },
      {
        name: 'registry-template.edit',
        path: '/edit/:id',
        component: { template: '<div />' },
      },
    ],
  })

const mountEdit = async ({ id = '9', query = {}, props = {} } = {}) => {
  const router = buildRouter()
  router.push({ name: 'registry-template.edit', params: { id }, query })
  await router.isReady()
  const pushSpy = vi.spyOn(router, 'push').mockResolvedValue()
  const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()
  const wrapper = mount(Edit, {
    props,
    global: {
      plugins: [router],
      stubs: { FlotoPageHeader: pageHeaderStub },
    },
  })
  return { wrapper, router, pushSpy, replaceSpy }
}

describe('EditRegistryTemplate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getApiMock.mockReset().mockResolvedValue({ id: 9, name: 'tpl' })
    updateApiMock.mockReset().mockResolvedValue({ id: 9 })
    formSubmitMock.mockReset()
  })

  it('fetches the template by route param id on setup', async () => {
    await mountEdit({ id: '9' })
    expect(getApiMock).toHaveBeenCalledWith('9')
  })

  it('populates defaultValue once fetch resolves', async () => {
    getApiMock.mockResolvedValueOnce({ id: 9, name: 'fetched-name' })
    const { wrapper } = await mountEdit()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'RegistryTemplateForm' }).props('defaultValue'))
      .toMatchObject({ id: 9, name: 'fetched-name' })
  })

  it('redirects to 404 when fetch rejects', async () => {
    getApiMock.mockRejectedValueOnce(new Error('not found'))
    const { replaceSpy } = await mountEdit()
    await new Promise((r) => setTimeout(r, 0))
    expect(replaceSpy).toHaveBeenCalledWith({ name: '404' })
  })

  it('isDisabled is true when query.disabled is set', async () => {
    const { wrapper } = await mountEdit({ query: { disabled: 'true' } })
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'RegistryTemplateForm' }).props('disabled')).toBeTruthy()
  })

  it('isDisabled is true when props.disabled is set', async () => {
    const { wrapper } = await mountEdit({ props: { disabled: true } })
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'RegistryTemplateForm' }).props('disabled')).toBeTruthy()
  })

  it('renders the editable header (with Update button) when not disabled', async () => {
    const { wrapper } = await mountEdit()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
    expect(header.props('title')).toBe('edit_registry_template')
    expect(header.props('backLink')).toEqual({ name: 'registry-template' })
  })

  it('renders the read-only header when disabled (no back-link, detail title)', async () => {
    const { wrapper } = await mountEdit({ props: { disabled: true } })
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
    expect(header.props('title')).toBe('registry_template_detail')
    expect(header.props('backLink')).toBe('')
  })

  it('clicking Update delegates to the form ref submit', async () => {
    const { wrapper } = await mountEdit()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    const updateButton = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('type') === 'submit')
    await updateButton.trigger('click')
    expect(formSubmitMock).toHaveBeenCalledTimes(1)
  })

  it('handleFormSubmitted calls updateRegistryTemplateApi and navigates back', async () => {
    const { wrapper, pushSpy } = await mountEdit()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()

    const form = wrapper.findComponent({ name: 'RegistryTemplateForm' })
    await form.vm.$emit('submit', { id: 9, name: 'updated' })
    await new Promise((r) => setTimeout(r, 0))

    expect(updateApiMock).toHaveBeenCalledWith({ id: 9, name: 'updated' })
    expect(pushSpy).toHaveBeenCalledWith({ name: 'registry-template' })
  })

  it('disables the Update button when defaultData has canEdit=false', async () => {
    getApiMock.mockResolvedValueOnce({ id: 9, name: 'tpl', canEdit: false })
    const { wrapper } = await mountEdit()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    const updateButton = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('type') === 'submit')
    expect(updateButton.attributes('disabled')).toBeDefined()
  })
})
