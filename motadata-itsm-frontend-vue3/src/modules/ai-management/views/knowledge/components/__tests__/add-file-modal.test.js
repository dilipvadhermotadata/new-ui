import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const mockBulkCreate = vi.fn()
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  bulkCreateAiKnowledgeSourceApi: (...args) => mockBulkCreate(...args),
}))

vi.mock('../ChunkConfigAccordion.vue', () => ({ default: { template: '<div />' } }))

import AddFileModal from '../add-file-modal.vue'

const stubs = {
  MModal: { template: '<div><slot name="title" /><slot /><slot name="footer" :cancel="() => {}" /></div>' },
  FlotoForm: { template: '<form><slot /><slot name="submit" /></form>' },
  FlotoAttachment: { template: '<div />' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { template: '<i />' },
}

describe('AddFileModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockBulkCreate.mockResolvedValue({})
  })

  const mount = (props = {}) =>
    shallowMount(AddFileModal, { props: { visible: true, collectionId: '5', ...props }, global: { stubs } })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('visible getter returns prop', () => {
    const w = mount({ visible: true })
    expect(w.vm.$.setupState.visible).toBe(true)
  })

  it('visible setter emits update:visible', () => {
    const w = mount()
    w.vm.$.setupState.visible = false
    expect(w.emitted('update:visible')).toBeTruthy()
  })

  it('addFiles returns early when no files', async () => {
    const w = mount()
    await w.vm.$.setupState.addFiles()
    expect(mockBulkCreate).not.toHaveBeenCalled()
  })

  it('addFiles calls api and emits refresh & add', async () => {
    const w = mount()
    w.vm.$.setupState.files = [{ refFileName: 'r1', realName: 'r1.pdf', name: 'name.pdf' }]
    await w.vm.$.setupState.addFiles()
    await flushPromises()
    expect(mockBulkCreate).toHaveBeenCalled()
    expect(w.emitted('refresh')).toEqual([['floto_file']])
    expect(w.emitted('add')).toBeTruthy()
  })

  it('addFiles handles api error', async () => {
    mockBulkCreate.mockRejectedValueOnce(new Error('boom'))
    const w = mount()
    w.vm.$.setupState.files = [{ refFileName: 'r', name: 'n.pdf' }]
    await w.vm.$.setupState.addFiles()
    await flushPromises()
    expect(w.vm.$.setupState.addingFiles).toBe(false)
  })

  it('watcher resets state when visible -> false', async () => {
    const w = shallowMount(AddFileModal, {
      props: { visible: true, collectionId: '5' },
      global: { stubs },
    })
    w.vm.$.setupState.files = [{ refFileName: 'r' }]
    w.vm.$.setupState.maxChunkLength = 500
    await w.setProps({ visible: false })
    await flushPromises()
    expect(w.vm.$.setupState.files).toEqual([])
    expect(w.vm.$.setupState.maxChunkLength).toBe(1028)
  })

  it('exposes open/close', () => {
    const w = mount()
    expect(typeof w.vm.open).toBe('function')
    expect(typeof w.vm.close).toBe('function')
    w.vm.open()
    w.vm.close()
  })
})
