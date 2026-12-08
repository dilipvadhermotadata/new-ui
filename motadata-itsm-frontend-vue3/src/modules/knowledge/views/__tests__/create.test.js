import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const pushFn = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {} }),
  useRouter: () => ({ push: pushFn }),
}))

vi.mock('../../knowledge-api', () => ({
  createKnowledgeApi: vi.fn().mockResolvedValue({ id: 42 }),
}))

vi.mock('../../components/knowledge-form.vue', () => ({
  default: {
    name: 'KnowledgeForm',
    props: ['processing', 'defaultValue'],
    emits: ['submit'],
    template: '<div class="knowledge-form-stub" />',
  },
}))

import Create from '../create.vue'
import { createKnowledgeApi } from '../../knowledge-api'

beforeEach(() => {
  vi.clearAllMocks()
  createKnowledgeApi.mockResolvedValue({ id: 42 })
  // reset window.history.state
  window.history.replaceState({}, '', '/knowledge/create')
})

describe('knowledge create view', () => {
  it('renders the KnowledgeForm', () => {
    const wrapper = mount(Create)
    expect(wrapper.find('.knowledge-form-stub').exists()).toBe(true)
  })

  it('defaultKb defaults to status=draft when no history state is set', () => {
    const wrapper = mount(Create)
    expect(wrapper.vm.defaultKb).toEqual({ status: 'draft', folderId: undefined })
  })

  it('defaultKb merges selectedFolder.id from history state', () => {
    window.history.replaceState({ selectedFolder: { id: 9 } }, '', '/knowledge/create')
    const wrapper = mount(Create)
    expect(wrapper.vm.defaultKb.folderId).toBe(9)
  })

  it('defaultKb merges subject / fileAttachments / content when present', () => {
    window.history.replaceState(
      { subject: 'S', fileAttachments: ['a'], content: 'C' },
      '',
      '/knowledge/create'
    )
    const wrapper = mount(Create)
    expect(wrapper.vm.defaultKb).toMatchObject({
      status: 'draft',
      subject: 'S',
      fileAttachments: ['a'],
      content: 'C',
    })
  })

  it('handleSubmit calls createKnowledgeApi and navigates to read on success', async () => {
    const wrapper = mount(Create)
    wrapper.vm.handleSubmit({ subject: 'X' })
    await flushPromises()
    expect(createKnowledgeApi).toHaveBeenCalledWith({ subject: 'X' })
    expect(pushFn).toHaveBeenCalledWith({
      name: 'knowledge.read',
      params: { id: 42 },
    })
  })

  it('handleSubmit clears processing flag after success', async () => {
    const wrapper = mount(Create)
    wrapper.vm.handleSubmit({})
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit clears processing flag after failure', async () => {
    const noop = () => {}
    globalThis.process?.on?.('unhandledRejection', noop)
    createKnowledgeApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mount(Create)
    try { await wrapper.vm.handleSubmit({}) } catch { /* expected */ }
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    globalThis.process?.off?.('unhandledRejection', noop)
  })
})
