import { useConfirm } from './confirm'
import { useNotifications } from './notification'
import { useToasts } from './toast'

// Export services for global registration
export default {
  $confirm: useConfirm(),
  $toast: useToasts(),
  $notification: useNotifications(),
}

// Export individual functions for direct import
export const { successToast, errorToast, warningToast, loadingToast, infoToast } = useToasts()
export const { successNotification, errorNotification, warningNotification, infoNotification } = useNotifications()
export const confirm = useConfirm()