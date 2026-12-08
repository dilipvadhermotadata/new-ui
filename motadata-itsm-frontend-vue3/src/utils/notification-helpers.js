import { h, ref, resolveComponent } from 'vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import DownloadFailedNotification from '@components/downloads/download-failed-notification.vue'

/**
 * Creates a file generation notification with copy button
 * @param {Object} notificationFn - The notification function (infoNotification, successNotification, etc.)
 * @param {string} message - The notification message
 * @param {string|number} trackingId - The tracking ID to display and copy
 * @param {Object} translations - Object containing translation strings
 * @param {string} translations.referenceId - Translation for "Reference ID"
 * @param {string} translations.copy - Translation for "Copy"
 * @param {string} translations.copied - Translation for "Copied"
 * @param {string} notificationClass - Optional CSS class for notification styling
 */
export function showFileGenerationNotification(
  notificationFn,
  message,
  trackingId,
  translations,
  notificationClass = 'info-notification'
) {
  const copied = ref(false)
  const MIcon = resolveComponent('MIcon')

  const copyTrackingId = () => {
    copyToClipboard(trackingId)
    copied.value = true
  }

  return notificationFn({
    message,
    key: trackingId,
    duration: 5,
    class: notificationClass,
    description: () =>
      h(DownloadFailedNotification, {
        title: translations.referenceId,
        trackingId: trackingId,
      }),
    btn: () =>
      h(
        'button',
        {
          class:
            'flex items-center gap-2 px-4 py-2 bg-page !text-inverse rounded shadow-sm hover:shadow-md transition-shadow cursor-pointer border-0',
          style: { marginLeft: '0' },
          onClick: copyTrackingId,
        },
        [
          h(MIcon, { name: 'copy', size: 'sm' }),
          h(
            'span',
            { class: 'text-sm font-medium !text-inverse' },
            copied.value ? translations.copied : `${translations.copy} ${translations.referenceId}`
          ),
        ]
      ),
  })
}
