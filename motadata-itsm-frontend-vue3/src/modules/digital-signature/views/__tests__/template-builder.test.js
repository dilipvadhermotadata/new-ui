/**
 * Test type: Integration (view) — template-builder.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { nextTick } from 'vue'

const apiMocks = vi.hoisted(() => ({
  getTemplateByIdApi: vi.fn(),
  saveTemplateApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateTemplateApi: vi.fn().mockResolvedValue({ id: 1 }),
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => apiMocks)

const parseFullPreviewMock = vi.hoisted(() => vi.fn(() => null))
vi.mock('@/data/digital-signature.js', () => ({
  parseFullPreviewHtml: parseFullPreviewMock,
}))

vi.mock('../../components/wizard/digital-signature-wizard.vue', () => ({
  default: {
    name: 'DigitalSignatureWizard',
    props: ['editItem', 'module'],
    emits: ['cancel', 'save'],
    template: '<div class="stub-DigitalSignatureWizard" />',
  },
}))

import TemplateBuilder from '../template-builder.vue'

async function build({ params = {}, state = {} } = {}) {
  setActivePinia(createPinia())
  Object.defineProperty(window.history, 'state', {
    value: state,
    writable: true,
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/builder/:id?',
        name: 'digital-signature-template-builder',
        component: TemplateBuilder,
      },
      {
        path: '/admin/digital-signature',
        name: 'digital-signature-provider',
        component: { template: '<div />' },
      },
    ],
  })
  const path = params.id ? `/builder/${params.id}` : '/builder'
  await router.push(path)
  await router.isReady()
  return { router, wrapper: mount(TemplateBuilder, { global: { plugins: [router] } }) }
}

describe('template-builder (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts even with no id and no cloning data', async () => {
    const { wrapper } = await build()
    await nextTick()
    expect(wrapper.findComponent({ name: 'DigitalSignatureWizard' }).exists()).toBe(true)
  })

  it('fetches a template by id when route.params.id is set, and normalizes signers', async () => {
    apiMocks.getTemplateByIdApi.mockResolvedValueOnce({
      id: 7,
      name: 'T',
      signers: [{ id: 'a' }, { id: '' }, { id: 'a' }], // dup + empty
      document: { content: '<p>X</p>', fields: [] },
    })
    const { wrapper } = await build({ params: { id: '7' } })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    expect(apiMocks.getTemplateByIdApi).toHaveBeenCalledWith('7')
    const t = wrapper.vm.templateData
    expect(t.signers).toHaveLength(3)
    // Empty/duplicate ids must be unique-stamped
    const ids = t.signers.map((s) => s.id)
    expect(new Set(ids).size).toBe(3)
  })

  it('seeds default signer when API returns a template with no signers', async () => {
    apiMocks.getTemplateByIdApi.mockResolvedValueOnce({
      id: 1,
      name: 'T',
      signers: [],
      document: { content: '', fields: [] },
    })
    const { wrapper } = await build({ params: { id: '1' } })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.templateData.signers).toHaveLength(1)
    expect(wrapper.vm.templateData.signers[0].type).toBe('ExternalUserSignerConfig')
  })

  it('falls back to default content when API content is blank', async () => {
    apiMocks.getTemplateByIdApi.mockResolvedValueOnce({
      id: 1,
      name: 'T',
      signers: [{ id: 'a' }],
      document: { content: '', fields: [] },
    })
    const { wrapper } = await build({ params: { id: '1' } })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.templateData.document.content).toContain('Document content')
  })

  it('uses parseFullPreviewHtml output when present', async () => {
    parseFullPreviewMock.mockReturnValueOnce({
      bodyContent: '<p>BODY</p>',
      fields: [{ id: 'f1', x: 0, y: 0 }],
    })
    apiMocks.getTemplateByIdApi.mockResolvedValueOnce({
      id: 1,
      name: 'T',
      signers: [{ id: 'a' }],
      document: { content: '<div class="pdf-content-wrapper">stuff</div>', fields: [] },
    })
    const { wrapper } = await build({ params: { id: '1' } })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.templateData.document.content).toBe('<p>BODY</p>')
    expect(wrapper.vm.templateData.document.fields).toEqual([
      { id: 'f1', x: 0, y: 0 },
    ])
  })

  it('cancel emit pushes router to digital-signature-provider with tab=template', async () => {
    const { router, wrapper } = await build()
    const pushSpy = vi.spyOn(router, 'push')
    await nextTick()
    wrapper
      .findComponent({ name: 'DigitalSignatureWizard' })
      .vm.$emit('cancel')
    await nextTick()
    expect(pushSpy).toHaveBeenCalledWith({
      name: 'digital-signature-provider',
      query: { tab: 'template' },
    })
  })

  it('save emits saveTemplateApi when no template id (create flow)', async () => {
    const { router, wrapper } = await build()
    const pushSpy = vi.spyOn(router, 'push')
    await nextTick()
    wrapper
      .findComponent({ name: 'DigitalSignatureWizard' })
      .vm.$emit('save', { details: { module: 'change' }, signers: [] })
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    expect(apiMocks.saveTemplateApi).toHaveBeenCalled()
    expect(pushSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'digital-signature-provider' })
    )
  })

  it('save calls updateTemplateApi when template id is in route', async () => {
    apiMocks.getTemplateByIdApi.mockResolvedValueOnce({
      id: 9,
      name: 'T',
      signers: [{ id: 'a' }],
      document: { content: 'x', fields: [] },
    })
    const { wrapper } = await build({ params: { id: '9' } })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    wrapper
      .findComponent({ name: 'DigitalSignatureWizard' })
      .vm.$emit('save', { details: { module: 'request' }, signers: [] })
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    expect(apiMocks.updateTemplateApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 9 })
    )
  })

  it('cloning flow stamps the template with Copy of <name> and clears id', async () => {
    apiMocks.getTemplateByIdApi.mockResolvedValueOnce({
      id: 5,
      name: 'Original',
      signers: [{ id: 'a' }],
      document: { content: '<p>x</p>', fields: [] },
    })
    const { wrapper } = await build({ state: { cloningId: 5 } })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    expect(apiMocks.getTemplateByIdApi).toHaveBeenCalledWith(5)
    expect(wrapper.vm.templateData.id).toBeUndefined()
    expect(wrapper.vm.templateData.name).toBe('copy_of_name')
  })
})
