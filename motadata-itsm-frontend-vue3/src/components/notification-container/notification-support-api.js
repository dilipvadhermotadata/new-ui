import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { transformNotification, transformNotificationForServer } from '@data/notification'
import { portalPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getNotificationsApi(pageSize, offset, read) {
  return api
    .get(`${portalPrefix()}/webnotification`, {
      params: {
        size: pageSize === undefined ? 1000 : pageSize,
        offset: offset || 0,
        drawer: true,
        read,
      },
      notify: false,
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformNotification),
        total: data.totalCount,
      }
    })
}

export function removeNotificationsApi(data) {
  return api.delete(`${portalPrefix()}/webnotification/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('notifications'),
    }),
  })
}

export function markAsReadNotificationsApi(data) {
  const updateData = transformNotificationForServer(data)
  return api
    .patch(
      `${portalPrefix()}/webnotification/${data.id}`,
      { read: updateData.read },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('notifications'),
        }),
      }
    )
    .then(transformNotification)
}

export function markAllAsReadNotificationsApi() {
  return api.post(`${portalPrefix()}/webnotification/markAllAsRead`).then(transformNotification)
}

export function getNotificationCountApi() {
  return api.get(`${portalPrefix()}/webnotification/count`)
}
export function clearAllNotificationsApi() {
  return api.delete(`${portalPrefix()}/webnotification/clear`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('notifications'),
    }),
  })
}
export function getSupportedNotificationsApi() {
  return api.get(`${portalPrefix()}/webnotification/supportedNotifications`)
}
