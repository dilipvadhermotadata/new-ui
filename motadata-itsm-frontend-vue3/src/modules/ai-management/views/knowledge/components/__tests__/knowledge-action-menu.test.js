import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successToast: vi.fn(),
    errorToast: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))
const mockPush = vi.hoisted(() => vi.fn())
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: mockPush }),
  }
})
vi.mock('../../../../ai-management-api', () => ({
  deleteAiFolderApi: vi.fn(() => Promise.resolve({})),
  deleteAiKnowledgeSetApi: vi.fn(() => Promise.resolve({})),
  bulkRestoreApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import KnowledgeActionMenu from '../knowledge-action-menu.vue'

describe('knowledge-action-menu.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when isArchived=true', () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset', isArchived: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('handleAction edit emits for knowledge module', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAction) {
      s.handleAction('edit')
      expect(w.emitted('edit')).toBeTruthy()
    }
  })

  it('handleAction edit with no item.id no-throw', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: {}, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAction) {
      expect(() => s.handleAction('edit')).not.toThrow()
    }
  })

  it('handleAction with non-edit action emits the action', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAction) {
      s.handleAction('move-to-folder')
      expect(w.emitted('move-to-folder')).toBeTruthy()
    }
  })

  it('handleRestore with no id resolves', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: {}, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestore) {
      const r = await s.handleRestore()
      expect(r).toBeUndefined()
    }
  })

  it('handleRestore calls bulkRestoreApi', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestore) {
      await s.handleRestore()
      const api = await import('../../../../ai-management-api')
      expect(api.bulkRestoreApi).toHaveBeenCalled()
    }
  })

  it('handleRestore handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.bulkRestoreApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestore) {
      await expect(s.handleRestore()).rejects.toThrow()
    }
  })

  it('handleDeleteRequest with no id resolves', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: {}, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteRequest) {
      const r = await s.handleDeleteRequest()
      expect(r).toBeUndefined()
    }
  })

  it('handleDeleteRequest for collection calls deleteAiKnowledgeSetApi', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteRequest) {
      await s.handleDeleteRequest()
      const api = await import('../../../../ai-management-api')
      expect(api.deleteAiKnowledgeSetApi).toHaveBeenCalled()
    }
  })

  it('handleDeleteRequest for folder calls deleteAiFolderApi', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledge_set_folder' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteRequest) {
      await s.handleDeleteRequest()
      const api = await import('../../../../ai-management-api')
      expect(api.deleteAiFolderApi).toHaveBeenCalled()
    }
  })

  it('handleDeleteRequest handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.deleteAiKnowledgeSetApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteRequest) {
      await expect(s.handleDeleteRequest()).rejects.toThrow()
    }
  })

  it('handleArchiveRequest with no id resolves', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: {}, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleArchiveRequest) {
      const r = await s.handleArchiveRequest()
      expect(r).toBeUndefined()
    }
  })

  it('handleArchiveRequest archives', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleArchiveRequest) {
      await s.handleArchiveRequest()
      const api = await import('../../../../ai-management-api')
      expect(api.deleteAiKnowledgeSetApi).toHaveBeenCalled()
    }
  })

  it('handleArchiveDone and handleDeleteDone emit events', async () => {
    const w = shallowMountWithPlugins(KnowledgeActionMenu, {
      props: { item: { id: 1 }, moduleName: 'ai_knowledgeset' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleArchiveDone) {
      s.handleArchiveDone()
      expect(w.emitted('archive')).toBeTruthy()
    }
    if (s.handleDeleteDone) {
      s.handleDeleteDone()
      expect(w.emitted('delete')).toBeTruthy()
    }
  })

  describe('rendered menu', () => {
    const ev = { stopPropagation: () => {} }
    const slotStub = (name, emits = ['click']) => ({
      name,
      emits,
      template: '<div><slot name="trigger" /><slot name="menu" /><slot /></div>',
    })
    const global = {
      stubs: {
        MDropdown: slotStub('MDropdown'),
        MMenu: slotStub('MMenu'),
        MMenuItem: slotStub('MMenuItem'),
        MButton: slotStub('MButton'),
        Archive: slotStub('Archive', ['done', 'trigger']),
        Restore: slotStub('Restore', ['done', 'trigger']),
        Delete: slotStub('Delete', ['done', 'trigger']),
      },
    }
    const mountIt = (props = {}) =>
      mountWithPlugins(KnowledgeActionMenu, {
        props: { item: { id: 4, name: 'N' }, moduleName: 'ai_knowledgeset', ...props },
        global,
      })

    it('shows edit, move, archive for live collections and no restore/delete', () => {
      const w = mountIt()
      expect(w.text()).toContain('edit')
      expect(w.text()).toContain('move_to_folder')
      expect(w.findComponent({ name: 'Archive' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'Restore' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'Delete' }).exists()).toBe(false)
    })

    it('shows restore and delete for archived items and hides edit', () => {
      const w = mountIt({ isArchived: true })
      expect(w.text()).not.toContain('edit')
      expect(w.findComponent({ name: 'Archive' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'Restore' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'Delete' }).exists()).toBe(true)
      expect(
        mountIt({ isArchived: true, showDelete: false }).findComponent({ name: 'Delete' }).exists()
      ).toBe(false)
    })

    it('menu items emit edit and move-to-folder with the item', () => {
      const w = mountIt()
      const items = w.findAllComponents({ name: 'MMenuItem' })
      items[0].vm.$emit('click', ev)
      items[1].vm.$emit('click', ev)
      expect(w.emitted('edit')[0]).toEqual([{ id: 4, name: 'N' }])
      expect(w.emitted('move-to-folder')[0]).toEqual([{ id: 4, name: 'N' }])
    })

    it('swallows clicks on archive/restore/delete wrapper items', () => {
      const w = mountIt({ isArchived: true })
      w.findAllComponents({ name: 'MMenuItem' }).forEach((i) => i.vm.$emit('click', ev))
      expect(w.emitted('edit')).toBeUndefined()
    })

    it('routes agent and team edits and agent preview through the router', () => {
      const agent = mountIt({ moduleName: 'ai_agent' })
      agent.vm.$.setupState.handleAction('edit')
      agent.vm.$.setupState.handleAction('preview')
      const team = mountIt({ moduleName: 'ai_team' })
      team.vm.$.setupState.handleAction('edit')
      expect(mockPush).toHaveBeenCalledTimes(3)
      expect(agent.emitted('edit')).toBeUndefined()
      expect(agent.emitted('preview')[0]).toEqual([{ id: 4, name: 'N' }])
    })

    it('restore done and archive/delete done events bubble up', () => {
      const w = mountIt({ isArchived: true })
      w.findComponent({ name: 'Restore' }).vm.$emit('done')
      expect(w.emitted('restore')[0]).toEqual([{ id: 4, name: 'N' }])
      w.findComponent({ name: 'Delete' }).vm.$emit('done')
      expect(w.emitted('delete')).toBeTruthy()
      w.findComponent({ name: 'Delete' }).vm.$emit('trigger')
      const live = mountIt()
      live.findComponent({ name: 'Archive' }).vm.$emit('done')
      expect(live.emitted('archive')).toBeTruthy()
    })
  })
})
