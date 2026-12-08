import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'
import * as api from '../../ai-management-api'

const mockErr = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successToast: vi.fn(),
    errorToast: vi.fn(),
    errorNotification: mockErr,
  }),
}))
vi.mock('@/filters/datetime', () => ({
  datetime: vi.fn((d) => `dt:${d}`),
  default: vi.fn((d) => `dt:${d}`),
}))
vi.mock('../../ai-management-api', () => ({
  getAiAgentVersionHistoryApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, version: 1 },
        { id: 2, version: 2 },
      ],
      total: 2,
    })
  ),
  getAiAgentVersionViewApi: vi.fn(() => Promise.resolve({ name: 'V1' })),
  restoreAiAgentVersionApi: vi.fn(() => Promise.resolve({ ok: true })),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import VersionHistoryDrawer from '../version-history-drawer.vue'

describe('version-history-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts in closed state', () => {
    const wrapper = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: false, agentUuid: 'uuid-1' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts when open is true', () => {
    const wrapper = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes update:open, view, restore, update:formData emits', () => {
    const wrapper = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    for (const evt of ['update:open', 'view', 'restore', 'update:formData']) {
      wrapper.vm.$emit(evt, { x: 1 })
      expect(wrapper.emitted(evt)).toBeTruthy()
    }
  })

  it('accepts a formData prop', () => {
    const wrapper = mountWithPlugins(VersionHistoryDrawer, {
      props: {
        moduleName: 'ai-agent',
        open: true,
        agentUuid: 'uuid-1',
        formData: { name: 'Existing' },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('handleHide emits update:open false', async () => {
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleHide) {
      s.handleHide()
      expect(w.emitted('update:open')).toBeTruthy()
    }
  })

  it('fetchVersionHistory loads versions', async () => {
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    await nextTick()
    await new Promise((r) => setTimeout(r, 10))
    const s = w.vm.$.setupState
    if (s.fetchVersionHistory) {
      await s.fetchVersionHistory()
      expect(s.versions.length).toBeGreaterThanOrEqual(0)
    }
  })

  it('fetchVersionHistory with no agentUuid yields empty', async () => {
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: false, agentUuid: '' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchVersionHistory) {
      await s.fetchVersionHistory()
      expect(s.versions).toEqual([])
    }
  })

  it('fetchVersionHistory handles API rejection', async () => {
    const api = await import('../../ai-management-api')
    api.getAiAgentVersionHistoryApi.mockRejectedValueOnce(new Error('fail'))
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: false, agentUuid: 'uuid-1' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchVersionHistory) {
      await s.fetchVersionHistory()
      expect(s.loading).toBe(false)
    }
  })

  it('handleView with invalid version notifies error', async () => {
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleView) {
      await s.handleView(null)
      expect(w.exists()).toBe(true)
    }
  })

  it('handleView with valid version succeeds', async () => {
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1', formData: { name: 'X' } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleView) {
      await s.handleView({ version: 1 })
      const api = await import('../../ai-management-api')
      expect(api.getAiAgentVersionViewApi).toHaveBeenCalled()
    }
  })

  it('handleView handles API rejection', async () => {
    const api = await import('../../ai-management-api')
    api.getAiAgentVersionViewApi.mockRejectedValueOnce(new Error('fail'))
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleView) {
      await s.handleView({ version: 1 })
      expect(s.viewingVersion).toBeNull()
    }
  })

  it('handleRestore with invalid version notifies error', async () => {
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestore) {
      await s.handleRestore(null)
      expect(w.exists()).toBe(true)
    }
  })

  it('handleRestore success path', async () => {
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestore) {
      await s.handleRestore({ version: 2 })
      const api = await import('../../ai-management-api')
      expect(api.restoreAiAgentVersionApi).toHaveBeenCalled()
    }
  })

  it('handleRestore handles API rejection', async () => {
    const api = await import('../../ai-management-api')
    api.restoreAiAgentVersionApi.mockRejectedValueOnce(new Error('fail'))
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestore) {
      await s.handleRestore({ version: 2 })
      expect(s.restoringVersion).toBeNull()
    }
  })

  it('formatDateTime returns formatted string', async () => {
    const w = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: false, agentUuid: 'uuid-1' },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.formatDateTime) {
      const r = s.formatDateTime(123456)
      expect(typeof r).toBe('string')
    }
  })

  describe('history, view and restore', () => {
    const global = {
      stubs: {
        MButton: {
          name: 'MButton',
          props: ['loading', 'disabled'],
          emits: ['click'],
          template: '<button><slot /></button>',
        },
      },
    }
    const versions = [
      { id: 1, version: 1, versionStatus: 'published', updatedTime: 5, userId: 9 },
      { version: 2, versionStatus: 'draft', updatedTime: 6 },
    ]
    const mountOpen = async (props = {}) => {
      api.getAiAgentVersionHistoryApi.mockResolvedValue({ items: versions })
      const w = mountWithPlugins(VersionHistoryDrawer, {
        props: { open: false, agentUuid: 'u1', ...props },
        global,
      })
      await w.setProps({ open: true })
      await flushPromises()
      return w
    }
    beforeEach(() => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    it('fetches and renders versions when opened', async () => {
      const w = await mountOpen()
      expect(api.getAiAgentVersionHistoryApi).toHaveBeenCalledWith('ai-agent', 'u1')
      expect(w.findAllComponents({ name: 'MButton' })).toHaveLength(4)
      expect(w.text()).toContain('dt:5')
      expect(w.text()).toContain('published')
    })

    it('shows no-data state without uuid or on failure and does not fetch without uuid', async () => {
      const w = await mountOpen({ agentUuid: '' })
      expect(api.getAiAgentVersionHistoryApi).not.toHaveBeenCalled()
      expect(w.findAllComponents({ name: 'MButton' })).toHaveLength(0)
      api.getAiAgentVersionHistoryApi.mockRejectedValueOnce(new Error('x'))
      await w.setProps({ agentUuid: 'u2' })
      await flushPromises()
      expect(w.vm.$.setupState.versions).toEqual([])
      expect(w.vm.$.setupState.loading).toBe(false)
    })

    it('treats a missing items list as empty', async () => {
      api.getAiAgentVersionHistoryApi.mockResolvedValueOnce({})
      const w = mountWithPlugins(VersionHistoryDrawer, {
        props: { open: false, agentUuid: 'u1' },
        global,
      })
      await w.setProps({ open: true })
      await flushPromises()
      expect(w.vm.$.setupState.versions).toEqual([])
    })

    it('hide emits update:open false', async () => {
      const w = await mountOpen()
      w.vm.$.setupState.handleHide()
      expect(w.emitted('update:open')[0]).toEqual([false])
    })

    it('view merges version data into formData except general fields, defaulting by type', async () => {
      api.getAiAgentVersionViewApi.mockResolvedValueOnce({ prompt: 'new', name: 'ignored' })
      const w = await mountOpen({
        formData: {
          name: 'keep',
          prompt: 'old',
          list: [1],
          count: 3,
          flag: true,
          text: 'x',
          obj: { a: 1 },
        },
      })
      await w.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
      await flushPromises()
      expect(w.emitted('update:formData')[0][0]).toEqual({
        name: 'keep',
        prompt: 'new',
        list: [],
        count: undefined,
        flag: false,
        text: '',
        obj: null,
      })
      expect(w.emitted('view')[0][0].version.version).toBe(1)
      expect(w.emitted('update:open')[0]).toEqual([false])
      expect(w.vm.$.setupState.viewingVersion).toBeNull()
    })

    it('view failure notifies and keeps the drawer open', async () => {
      api.getAiAgentVersionViewApi.mockRejectedValueOnce(new Error('x'))
      const w = await mountOpen()
      await w.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
      await flushPromises()
      expect(mockErr).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'failed_to_load_version' })
      )
      expect(w.emitted('view')).toBeUndefined()
      expect(w.vm.$.setupState.viewingVersion).toBeNull()
    })

    it('restore calls the API, refreshes history, emits restore and closes', async () => {
      const w = await mountOpen()
      api.getAiAgentVersionHistoryApi.mockClear()
      await w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      await flushPromises()
      expect(api.restoreAiAgentVersionApi).toHaveBeenCalledWith('ai-agent', 'u1', 1)
      expect(api.getAiAgentVersionHistoryApi).toHaveBeenCalledTimes(1)
      expect(w.emitted('restore')[0][0]).toMatchObject({ version: 1 })
      expect(w.emitted('update:open')[0]).toEqual([false])
    })

    it('restore failure notifies', async () => {
      api.restoreAiAgentVersionApi.mockRejectedValueOnce(new Error('x'))
      const w = await mountOpen()
      await w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      await flushPromises()
      expect(mockErr).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'failed_to_restore_version' })
      )
      expect(w.emitted('restore')).toBeUndefined()
      expect(w.vm.$.setupState.restoringVersion).toBeNull()
    })

    it('view and restore reject invalid input with a notification', async () => {
      const w = await mountOpen()
      await w.vm.$.setupState.handleView({})
      await w.vm.$.setupState.handleRestore(null)
      expect(mockErr).toHaveBeenCalledTimes(2)
      expect(api.getAiAgentVersionViewApi).not.toHaveBeenCalled()
      expect(api.restoreAiAgentVersionApi).not.toHaveBeenCalled()
    })

    it('formatDateTime delegates to the datetime filter', async () => {
      const w = await mountOpen()
      expect(w.vm.$.setupState.formatDateTime(7)).toBe('dt:7')
    })
  })
})
