import {
  getCurrentInstance,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
} from 'vue'

import Constants from '@/constants'
import emitter from '@utils/emitter'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { useAiPanelMode } from '@/components/ai-chatbot/composables/useAiPanelMode'
import { useAiGovernanceComputed } from '@/state/ai-governance/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useOpenPanels } from '@/composables/useOpenPanels'
import { useScopedShortcuts } from './shortcuts.js'

// Cross-component actions travel as `detail_shortcut:*` commands. The owning
// component subscribes ONLY while the feature is usable, so "has a listener"
// cannot drift from the feature's own licence/permission conditions.
const hasListener = (command) => Boolean(emitter.all?.get(command)?.length)

// Reply / note / watch / archive exist only here, so the legacy detail-page
// keys are gated on the module rather than on a scope name.
export const TICKET_MODULES = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
]

// Read by both the shortcut handler and the help popover, so the two agree.
export const activeDetailModule = ref(null)

export const isTicketDetailActive = () => TICKET_MODULES.includes(activeDetailModule.value)

// Handlers for the `detail` key map in shortcuts.js, registered per host so
// only the record actually on screen answers in split view.
export function useDetailShortcuts({ scope, moduleName, getRecordId, getRecordUrl }) {
  const instance = getCurrentInstance()

  const claimModule = () => (activeDetailModule.value = moduleName ?? null)
  const releaseModule = () => {
    if (activeDetailModule.value === moduleName) activeDetailModule.value = null
  }
  onMounted(claimModule)
  onActivated(claimModule)
  onDeactivated(releaseModule)
  onBeforeUnmount(releaseModule)
  const panels = useOpenPanels()

  const aiPanel = useAiPanelMode()
  const { availableModules } = useLicenseComputed()
  const { canShowAskAi } = useAiGovernanceComputed()
  const { loggedIn, isPortalLogin } = useAuthComputed()

  // Same gate as the header's Ask AI button: licence, then governance.
  const canAskAi = () => {
    if (!loggedIn.value) return false
    if (!availableModules.value?.includes(Constants.AI_STUDIO)) return false
    return Boolean(canShowAskAi.value?.(isPortalLogin.value))
  }

  const contentTabs = () => [...(instance?.proxy?.$el?.querySelectorAll?.('[role="tab"]') || [])]

  const cycleContentTab = (dir) => {
    const tabs = contentTabs()
    if (!tabs.length) return
    const idx = tabs.findIndex((el) => el.getAttribute('aria-selected') === 'true')
    tabs[(idx + dir + tabs.length) % tabs.length]?.click()
  }

  const openPanelList = () => panels.openPanels.value

  const currentPanelIndex = () => {
    return panels.openPanels.value.findIndex(
      (p) => panels.panelKey(p.id, p.moduleName) === panels.activeTabId.value
    )
  }

  const cycleRecord = (dir) => {
    const list = openPanelList()
    if (list.length < 2) return
    const idx = currentPanelIndex()
    const next = list[(idx + dir + list.length) % list.length]
    if (next) panels.setActiveTab(next.id, next.moduleName)
  }

  const closeCurrentTab = () => {
    const current = openPanelList()[currentPanelIndex()]
    if (current) panels.closePanel(current.id, current.moduleName)
  }

  const hasPanels = () => openPanelList().length > 0
  const hasSiblingPanel = () => openPanelList().length > 1

  useScopedShortcuts(
    'detail',
    {
      close_current_tab: { run: closeCurrentTab, available: hasPanels },
      close_all_tabs: { run: () => panels.closeAll(), available: hasPanels },
      next_prev_record: { run: (i) => cycleRecord(i ? -1 : 1), available: hasSiblingPanel },
      next_prev_content_tab: {
        run: (i) => cycleContentTab(i ? -1 : 1),
        available: () => contentTabs().length > 1,
      },
      // AiChatProvider is a sibling of the router view in App.vue, so inject()
      // never resolves here — this is the API the header's button uses.
      open_close_ai: { run: () => aiPanel.toggleOpen(), available: canAskAi },
      toggle_ai_summary: {
        run: () => emitter.emit('detail_shortcut:toggle_ai_summary'),
        available: () => hasListener('detail_shortcut:toggle_ai_summary'),
      },
      copy_id: {
        run: () => copyToClipboard(String(getRecordId())),
        available: () => Boolean(getRecordId?.()),
      },
      // Split view and the portal keep the URL on the list, so it is only the fallback.
      copy_link: () => copyToClipboard(getRecordUrl?.() || window.location.href),
      // action-menu.vue already listens for this to open its dropdown.
      open_actions_menu: {
        run: () => emitter.emit('dropdown-open', {}),
        available: () => hasListener('dropdown-open'),
      },
    },
    { scope }
  )
}
