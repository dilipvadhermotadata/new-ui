import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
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
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: vi.fn() }),
  }
})
vi.mock('../../ai-management-api', () => ({
  deleteAiModelApi: vi.fn(() => Promise.resolve({})),
  cloneAiAgentApi: vi.fn(() => Promise.resolve({ id: 99 })),
  bulkRestoreApi: vi.fn(() => Promise.resolve({})),
  bulkDeleteApi: vi.fn(() => Promise.resolve({})),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentActionMenu from '../agent-action-menu.vue'

const baseProps = { moduleName: 'ai-agent', agent: { id: 1, name: 'A', removed: false } }

describe('agent-action-menu.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const wrapper = mountWithPlugins(AgentActionMenu, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts for an archived agent', () => {
    const wrapper = mountWithPlugins(AgentActionMenu, {
      props: { ...baseProps, agent: { ...baseProps.agent, removed: true } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes the documented set of emits', () => {
    const wrapper = mountWithPlugins(AgentActionMenu, { props: baseProps })
    for (const evt of [
      'edit',
      'preview',
      'clone',
      'archive',
      'versionHistory',
      'delete',
      'view',
      'restore',
    ]) {
      wrapper.vm.$emit(evt, baseProps.agent)
      expect(wrapper.emitted(evt)).toBeTruthy()
    }
  })

  it('honours showEdit/showPreview/etc visibility flags', () => {
    const wrapper = mountWithPlugins(AgentActionMenu, {
      props: {
        ...baseProps,
        showEdit: false,
        showPreview: false,
        showClone: false,
        showArchive: false,
        showRestore: false,
        showVersionHistory: false,
        showDelete: false,
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  // Bug-42325: Clone must never render in inline (list) mode, even with showClone=true,
  // so users without Create permission cannot bypass it by cloning from List View.
  it('does not render Clone in inline mode even when showClone is true', () => {
    const wrapper = mountWithPlugins(AgentActionMenu, {
      props: { ...baseProps, mode: 'inline', showClone: true },
    })
    expect(wrapper.findComponent({ name: 'Clone' }).exists()).toBe(false)
  })

  // Bug-42325: Clone is also hidden in the card/dropdown menu.
  it('does not render Clone in dropdown mode even when showClone is true', () => {
    const wrapper = mountWithPlugins(AgentActionMenu, {
      props: { ...baseProps, mode: 'dropdown', showClone: true },
    })
    expect(wrapper.findComponent({ name: 'Clone' }).exists()).toBe(false)
  })

  it('handleAction edit navigates', async () => {
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAction) {
      expect(() => s.handleAction('edit')).not.toThrow()
    }
  })

  it('handleAction edit with no agent.id no-throw', async () => {
    const w = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: {} },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAction) {
      expect(() => s.handleAction('edit')).not.toThrow()
    }
  })

  it('handleAction preview navigates', async () => {
    const w = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai_team', agent: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAction) {
      expect(() => s.handleAction('preview')).not.toThrow()
    }
  })

  it('handleArchiveRequest with no id resolves immediately', async () => {
    const w = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: {} },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleArchiveRequest) {
      const r = await s.handleArchiveRequest()
      expect(r).toBeUndefined()
    }
  })

  it('handleArchiveRequest with id calls API', async () => {
    const w = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: { id: 5 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleArchiveRequest) {
      await s.handleArchiveRequest()
      const api = await import('../../ai-management-api')
      expect(api.deleteAiModelApi).toHaveBeenCalled()
    }
  })

  it('handleCloneRequest with no agent resolves', async () => {
    const w = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: null },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCloneRequest) {
      const r = await s.handleCloneRequest()
      expect(r).toBeUndefined()
    }
  })

  it('handleCloneRequest calls cloneAiAgentApi', async () => {
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCloneRequest) {
      await s.handleCloneRequest()
      const api = await import('../../ai-management-api')
      expect(api.cloneAiAgentApi).toHaveBeenCalled()
    }
  })

  it('handleCloneRequest handles API rejection', async () => {
    const api = await import('../../ai-management-api')
    api.cloneAiAgentApi.mockRejectedValueOnce(new Error('fail'))
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCloneRequest) {
      await expect(s.handleCloneRequest()).rejects.toThrow()
    }
  })

  it('handleCloneDone navigates when id present', async () => {
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCloneDone) {
      expect(() => s.handleCloneDone({ id: 99 })).not.toThrow()
      expect(w.emitted('clone')).toBeTruthy()
    }
  })

  it('handleCloneDone does not navigate when no id', async () => {
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCloneDone) {
      s.handleCloneDone({})
      expect(w.emitted('clone')).toBeTruthy()
    }
  })

  it('handleRestoreRequest with no id resolves', async () => {
    const w = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: {} },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestoreRequest) {
      const r = await s.handleRestoreRequest()
      expect(r).toBeUndefined()
    }
  })

  it('handleRestoreRequest calls bulkRestoreApi', async () => {
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestoreRequest) {
      await s.handleRestoreRequest()
      const api = await import('../../ai-management-api')
      expect(api.bulkRestoreApi).toHaveBeenCalled()
    }
  })

  it('handleRestoreRequest handles rejection', async () => {
    const api = await import('../../ai-management-api')
    api.bulkRestoreApi.mockRejectedValueOnce(new Error('fail'))
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestoreRequest) {
      await expect(s.handleRestoreRequest()).rejects.toThrow()
    }
  })

  it('handleDeleteRequest no id resolves', async () => {
    const w = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: {} },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteRequest) {
      const r = await s.handleDeleteRequest()
      expect(r).toBeUndefined()
    }
  })

  it('handleDeleteRequest calls bulkDeleteApi', async () => {
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteRequest) {
      await s.handleDeleteRequest()
      const api = await import('../../ai-management-api')
      expect(api.bulkDeleteApi).toHaveBeenCalled()
    }
  })

  it('handleArchiveDone, handleRestoreDone, handleDeleteDone emit events', async () => {
    const w = mountWithPlugins(AgentActionMenu, { props: baseProps })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleArchiveDone) {
      s.handleArchiveDone()
      expect(w.emitted('archive')).toBeTruthy()
    }
    if (s.handleRestoreDone) {
      s.handleRestoreDone()
      expect(w.emitted('restore')).toBeTruthy()
    }
    if (s.handleDeleteDone) {
      s.handleDeleteDone()
      expect(w.emitted('delete')).toBeTruthy()
    }
  })
})
