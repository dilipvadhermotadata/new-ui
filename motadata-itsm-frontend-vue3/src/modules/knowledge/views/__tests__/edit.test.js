import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const pushFn = vi.fn()
const replaceFn = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 5 } }),
  useRouter: () => ({ push: pushFn, replace: replaceFn }),
}))

vi.mock('../../knowledge-api', () => ({
  getKnowledgeApi: vi.fn().mockResolvedValue({ id: 5, subject: 'X' }),
  updateKnowledgeApi: vi.fn().mockResolvedValue({ id: 5 }),
}))

vi.mock('../../components/knowledge-form.vue', () => ({
  default: {
    name: 'KnowledgeForm',
    props: ['processing', 'defaultValue'],
    emits: ['submit'],
    template: '<div class="knowledge-form-stub" />',
  },
}))

import Edit from '../edit.vue'
import { getKnowledgeApi, updateKnowledgeApi } from '../../knowledge-api'

beforeEach(() => {
  vi.clearAllMocks()
  delete globalThis.$currentModule
  delete window.$currentModule
  getKnowledgeApi.mockResolvedValue({ id: 5, subject: 'X' })
  updateKnowledgeApi.mockResolvedValue({ id: 5 })
})

describe('knowledge edit view', () => {
  it('fetches the kb on mount and clears loading on success', async () => {
    const wrapper = mount(Edit)
    expect(wrapper.vm.loading).toBe(true)
    await flushPromises()
    expect(getKnowledgeApi).toHaveBeenCalledWith(5)
    expect(wrapper.vm.loading).toBe(false)
    expect(wrapper.vm.defaultKb).toEqual({ id: 5, subject: 'X' })
  })

  it('redirects to 404 when the fetch fails', async () => {
    getKnowledgeApi.mockRejectedValueOnce(new Error('not found'))
    mount(Edit)
    await flushPromises()
    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })

  it('handleSubmit forces status=draft and calls updateKnowledgeApi', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    wrapper.vm.handleSubmit({ id: 5, subject: 'New' })
    await flushPromises()
    expect(updateKnowledgeApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 5, status: 'draft' })
    )
  })

  it('navigates to the read route via the default name when no $currentModule is set', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    wrapper.vm.handleSubmit({ id: 5 })
    await flushPromises()
    expect(pushFn).toHaveBeenCalledWith({
      name: 'knowledge.read',
      params: { id: 5 },
    })
  })

  it('navigates via $currentModule.getRoute when present', async () => {
    window.$currentModule = {
      getRoute: vi.fn(() => ({ name: 'knowledge.read', params: { id: 5 } })),
    }
    const wrapper = mount(Edit)
    await flushPromises()
    wrapper.vm.handleSubmit({ id: 5 })
    await flushPromises()
    expect(window.$currentModule.getRoute).toHaveBeenCalledWith('read', { params: { id: 5 } })
  })

  it('clears processing flag after success', async () => {
    const wrapper = mount(Edit)
    await flushPromises()
    wrapper.vm.handleSubmit({ id: 5 })
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('clears processing flag after failure', async () => {
    const noop = () => {}
    globalThis.process?.on?.('unhandledRejection', noop)
    updateKnowledgeApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mount(Edit)
    await flushPromises()
    try { await wrapper.vm.handleSubmit({ id: 5 }) } catch { /* expected */ }
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    globalThis.process?.off?.('unhandledRejection', noop)
  })
})
