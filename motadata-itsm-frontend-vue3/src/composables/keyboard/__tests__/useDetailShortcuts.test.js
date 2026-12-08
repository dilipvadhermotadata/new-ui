import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'

vi.mock('../shortcuts.js', () => ({ useScopedShortcuts: vi.fn() }))
vi.mock('@utils/copy-to-clipboard', () => ({ copyToClipboard: vi.fn() }))
vi.mock('@/components/ai-chatbot/composables/useAiPanelMode', () => ({
  useAiPanelMode: () => ({ toggleOpen: vi.fn() }),
}))
vi.mock('@/state/ai-governance/helpers', () => ({
  useAiGovernanceComputed: () => ({ canShowAskAi: { value: () => false } }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ loggedIn: { value: true }, isPortalLogin: { value: false } }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: [] } }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ openPanels: { value: [] }, activeTabId: { value: null } }),
}))

import { useScopedShortcuts } from '../shortcuts.js'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { useDetailShortcuts } from '../useDetailShortcuts.js'

const mountWith = (options) =>
  mount(
    defineComponent({
      setup() {
        useDetailShortcuts({ scope: 'ticket-detail', moduleName: 'request', ...options })
        return () => h('div')
      },
    })
  )

const handlers = () => useScopedShortcuts.mock.calls.at(-1)[1]

describe('useDetailShortcuts — copy_link', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('copies the record link the host builds', () => {
    mountWith({ getRecordUrl: () => 'http://host/support-portal/change/3' })
    handlers().copy_link()
    expect(copyToClipboard).toHaveBeenCalledWith('http://host/support-portal/change/3')
  })

  it('falls back to the current URL when the host gives no link', () => {
    mountWith({})
    handlers().copy_link()
    expect(copyToClipboard).toHaveBeenCalledWith(window.location.href)
  })
})
