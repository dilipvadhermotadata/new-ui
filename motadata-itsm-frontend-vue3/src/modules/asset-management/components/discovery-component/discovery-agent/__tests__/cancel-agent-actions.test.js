import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CancelAgentActions from '../cancel-agent-actions.vue'

const defaultResource = {
  id: 1,
  name: 'Action-001',
  remoteDeployStage: 'ready_to_deploy',
}

describe('CancelAgentActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a FlotoAnchorLink', () => {
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
      },
    })
    expect(wrapper.html()).toContain('stub-FlotoAnchorLink')
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
      },
    })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('showModal is initially false', () => {
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
      },
    })
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('processing is initially false', () => {
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
      },
    })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('triggerAction emits trigger and sets showModal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
      },
    })
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(state.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction calls updateApi with cancelled stage', async () => {
    const updateApi = vi.fn(() => Promise.resolve({ id: 1 }))
    const refreshList = vi.fn()
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
        updateApi,
        refreshList,
      },
    })
    const state = wrapper.vm.$.setupState
    await state.handleConfirmAction()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ remoteDeployStage: 'cancelled' })
    )
  })

  it('handleConfirmAction calls refreshList after API resolves', async () => {
    const updateApi = vi.fn(() => Promise.resolve({ id: 1 }))
    const refreshList = vi.fn()
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
        updateApi,
        refreshList,
      },
    })
    await wrapper.vm.$.setupState.handleConfirmAction()
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleConfirmAction resets processing to false after API call', async () => {
    const updateApi = vi.fn(() => Promise.resolve({ id: 1 }))
    const wrapper = shallowMountWithPlugins(CancelAgentActions, {
      props: {
        resource: defaultResource,
        moduleName: 'agent_actions',
        updateApi,
      },
    })
    const state = wrapper.vm.$.setupState
    await state.handleConfirmAction()
    expect(state.processing).toBe(false)
  })
})
