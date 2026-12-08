import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const mockCreate = vi.fn()
const mockUpdate = vi.fn()
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  createAiKnowledgeSetApi: (...args) => mockCreate(...args),
  updateAiKnowledgeSetApi: (...args) => mockUpdate(...args),
}))

import CreateCollectionDrawer from '../create-collection-drawer.vue'

const stubs = {
  MDrawer: { template: '<div><slot name="trigger" /><slot /></div>' },
  FlotoForm: { template: '<form><slot /><slot name="submit" /></form>', methods: { validate: () => Promise.resolve(true), reset: vi.fn() } },
  FlotoFormItem: { template: '<div />' },
  MButton: { template: '<button><slot /></button>' },
}

describe('CreateCollectionDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCreate.mockResolvedValue({ id: 1 })
    mockUpdate.mockResolvedValue({ id: 2 })
  })

  const mount = (props = {}) =>
    shallowMount(CreateCollectionDrawer, {
      props: { visible: true, folderId: 100, ...props },
      global: { stubs },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('drawerVisible getter returns visible prop', () => {
    const w = mount({ visible: true })
    expect(w.vm.$.setupState.drawerVisible).toBe(true)
  })

  it('drawerVisible setter emits update:visible', () => {
    const w = mount()
    w.vm.$.setupState.drawerVisible = false
    expect(w.emitted('update:visible')).toBeTruthy()
  })

  it('handleClose resets and closes', () => {
    const w = mount()
    w.vm.$.setupState.handleClose()
    expect(w.emitted('update:visible')[0]).toEqual([false])
    expect(w.vm.$.setupState.form.id).toBeNull()
  })

  it('handleSave creates new collection when no id', async () => {
    const w = mount()
    w.vm.$.setupState.form.id = null
    w.vm.$.setupState.form.name = 'X'
    await w.vm.$.setupState.handleSave()
    expect(mockCreate).toHaveBeenCalled()
    expect(w.emitted('create')).toBeTruthy()
  })

  it('handleSave updates existing collection when id present', async () => {
    const w = mount()
    w.vm.$.setupState.form.id = 5
    w.vm.$.setupState.form.name = 'Y'
    await w.vm.$.setupState.handleSave()
    expect(mockUpdate).toHaveBeenCalledWith(5, expect.objectContaining({ id: 5 }))
    expect(w.emitted('update')).toBeTruthy()
  })

  it('handleSave catches api error', async () => {
    mockCreate.mockRejectedValueOnce(new Error('fail'))
    const w = mount()
    w.vm.$.setupState.form.name = 'X'
    await w.vm.$.setupState.handleSave()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('handleSave returns when validate throws', async () => {
    const w = mount()
    w.vm.$.setupState.formRef = { validate: () => Promise.reject(new Error('invalid')) }
    await w.vm.$.setupState.handleSave()
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('watch: opens with item populates form', async () => {
    const w = shallowMount(CreateCollectionDrawer, {
      props: { visible: false, folderId: 100, item: null },
      global: { stubs },
    })
    await w.setProps({ visible: true, item: { id: 9, name: 'N', description: 'D', enabled: false } })
    await flushPromises()
    expect(w.vm.$.setupState.form.id).toBe(9)
    expect(w.vm.$.setupState.form.name).toBe('N')
  })

  it('watch: opens without item resets form', async () => {
    const w = shallowMount(CreateCollectionDrawer, {
      props: { visible: false, folderId: 100 },
      global: { stubs },
    })
    await w.setProps({ visible: true })
    await flushPromises()
    expect(w.vm.$.setupState.form.id).toBeNull()
  })
})
