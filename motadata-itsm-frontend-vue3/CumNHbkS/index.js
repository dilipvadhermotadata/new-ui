import * as Components from './components'
import { useNotifications } from './services/notification'
import { useToasts } from './services/toast'
import { useConfirm } from './services/confirm'
import { MIconLibrary, MLucideLibrary } from './components/Icon'
import './style/index.less'

// Export individual functions for direct import
export const { successToast, errorToast, warningToast, loadingToast, infoToast } = useToasts()
export const { successNotification, errorNotification, warningNotification, infoNotification } = useNotifications()
export const confirm = useConfirm()

// Export MIconLibrary for icon registration
export { MIconLibrary, MLucideLibrary }

export default {
  install(app) {
    // Register all components globally
    Object.keys(Components).forEach((key) => {
      const component = Components[key]
      if (component.name) {
        app.component(component.name, component)
      }
    })

    // Provide global services using provide/inject
    app.provide('confirm', useConfirm())
    app.provide('toasts', useToasts())
    app.provide('notifications', useNotifications())
  }
}
