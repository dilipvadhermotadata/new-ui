import { onActivated, onBeforeUnmount, onDeactivated, onMounted } from 'vue'

import { shortcutManager } from './shortcut-manager.js'

export function useShortcuts(name, bindings, { priority = 10, active = true } = {}) {
  onMounted(() => shortcutManager.register(name, { priority, bindings, active }))
  onBeforeUnmount(() => shortcutManager.unregister(name))
  onActivated(() => shortcutManager.setActive(name, active))
  onDeactivated(() => shortcutManager.setActive(name, false))

  return {
    activate: () => shortcutManager.setActive(name, true),
    deactivate: () => shortcutManager.setActive(name, false),
  }
}
