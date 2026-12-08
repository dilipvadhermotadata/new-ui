import api from '@/api'
import Constants from '@/constants'
import {
  buildFlatQualificationStructure,
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
} from '@/data/qualification'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import { transformRecursive } from '@/data/recursive'
import { generateId } from '@/utils/id'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function transformAvailablePermissions(permissions) {
  const transformedPermissions = {}
  Object.keys(permissions).forEach((moduleName) => {
    transformedPermissions[moduleName] = transformRecursive(
      permissions[moduleName],
      (permission) => ({
        name: permission.name,
        permissionKey: permission.permission,
        expanded: true,
      }),
      'childPermissions'
    )
  })
  return transformedPermissions
}

const transformgetEmailSettingsApiConfig = (headerFooter) => {
  return {
    id: headerFooter.id,
    header: headerFooter.header,
    footer: headerFooter.footer,
  }
}

const transformNotificationForList = (notification) => {
  return {
    id: notification.id,
    ...(notification.refId ? { parentId: notification.refId } : {}),
    moduleName: notification.refModel,
    name: notification.name,
    content: notification.emailTemplateContent,
    subject: notification.subject,
    enabled: !notification.disabled,
    recepientEmails: notification.recepientEmails,
    technicianIds: notification.technicianIds,
    notifyDays: notification.notifyDays,
    emails: notification.emails || [],
    alwaysEnable: notification.alwaysEnable,
    supportCCEmails: notification.supportCCEmails,
    notifyCCUsers: notification.notifyCCUsers,
    requestWorkflowId: notification.requestWorkflowId,
    additionalModuleName: notification.refModel,
    teamsContent: notification.teamsContent,
    whatsAppContent: notification.whatsAppContent,
    googleChatContent: notification.googleChatContent,
    configurableKeywordListEmail: Object.keys(notification.configurableKeywordForEmail || {}).map(
      (key) => {
        return transformConfigurableKeywords(
          key,
          (notification.configurableKeywordForEmail || {})[key]
        )
      }
    ),
    configurableKeywordListTeams: Object.keys(notification.configurableKeywordForTeams || {}).map(
      (key) => {
        return transformConfigurableKeywords(
          key,
          (notification.configurableKeywordForTeams || {})[key]
        )
      }
    ),
    configurableKeywordListGoogleChat: Object.keys(
      notification.configurableKeywordForGoogleChat || {}
    ).map((key) => {
      return transformConfigurableKeywords(
        key,
        (notification.configurableKeywordForGoogleChat || {})[key]
      )
    }),
  }
}

const transformNotification = (notification) => {
  return {
    id: notification.id,
    moduleName: notification.refModel,
    content: notification.emailTemplateContent,
    teamsContent: notification.teamsContent,
    whatsAppContent: notification.whatsAppContent,
    googleChatContent: notification.googleChatContent,
    subject: notification.subject,
    enabled: !notification.disabled,
    name: notification.name,
    recepientEmails: notification.recepientEmails,
    technicianIds: notification.technicianIds,
    notifyDays: notification.notifyDays,
    ...('notifyReminderDays' in notification
      ? { notifyReminderDays: notification.notifyReminderDays }
      : {}),
     ...('whatsAppTemplateName' in notification
     ? { whatsAppTemplateName: notification.whatsAppTemplateName }
     : {}),
    emails: notification.emails || [],
    alwaysEnable: notification.alwaysEnable,
    supportCCEmails: notification.supportCCEmails,
    notifyCCUsers: notification.notifyCCUsers,
    additionalModuleName: notification.refModel,
    whatsAppEnable: notification.whatsAppEnable,
    teamsEnable: notification.teamsEnable,
    emailEnable: notification.emailEnable,
    googleChatEnable: notification.googleChatEnable,
    configurableKeywordListEmail: Object.keys(notification.configurableKeywordForEmail || {}).map(
      (key) => {
        return transformConfigurableKeywords(
          key,
          (notification.configurableKeywordForEmail || {})[key]
        )
      }
    ),
    configurableKeywordListTeams: Object.keys(notification.configurableKeywordForTeams || {}).map(
      (key) => {
        return transformConfigurableKeywords(
          key,
          (notification.configurableKeywordForTeams || {})[key]
        )
      }
    ),
    configurableKeywordListGoogleChat: Object.keys(
      notification.configurableKeywordForGoogleChat || {}
    ).map((key) => {
      return transformConfigurableKeywords(
        key,
        (notification.configurableKeywordForGoogleChat || {})[key]
      )
    }),
  }
}

const transformNotificationForServer = (notification) => {
  return {
    id: notification.id,
    emailTemplateContent: notification.content,
    teamsContent: notification.teamsContent,
    whatsAppContent: notification.whatsAppContent,
    googleChatContent: notification.googleChatContent,
    emails: notification.emails || [],
    subject: notification.subject,
    disabled: !notification.enabled,
    name: notification.name,
    recepientEmails: notification.recepientEmails,
    technicianIds: notification.technicianIds,
    notifyDays: notification.notifyDays,
    ...('notifyReminderDays' in notification
      ? { notifyReminderDays: notification.notifyReminderDays }
      : {}),
    ...('whatsAppTemplateName' in notification
     ? { whatsAppTemplateName: notification.whatsAppTemplateName }
     : {}),
    supportCCEmails: notification.supportCCEmails,
    notifyCCUsers: notification.notifyCCUsers,
    whatsAppEnable: notification.whatsAppEnable,
    teamsEnable: notification.teamsEnable,
    emailEnable: notification.emailEnable,
    googleChatEnable: notification.googleChatEnable,
    configurableKeywordForEmail: transformConfigurableKeywordsForServer(
      notification.configurableKeywordListEmail || {}
    ),
    configurableKeywordForTeams: transformConfigurableKeywordsForServer(
      notification.configurableKeywordListTeams || {}
    ),
    configurableKeywordForGoogleChat: transformConfigurableKeywordsForServer(
      notification.configurableKeywordListGoogleChat || {}
    ),
  }
}

function transformConfigurableKeywords(keyword, data) {
  return {
    guid: generateId(),
    keyword,
    fields: data,
  }
}

function transformConfigurableKeywordsForServer(keywordsList) {
  if (!keywordsList.length) {
    return {}
  }
  const obj = {}
  keywordsList.forEach((i) => {
    obj[i.keyword] = i.fields || []
  })
  return obj
}

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(buildNameFilterQuery(qualificationFactors.name))
  }
  if (qualificationFactors.excludedIds && qualificationFactors.excludedIds.length) {
    quals.push(
      buildRelationalQualificationStructure(
        'id',
        'not_in',
        qualificationFactors.excludedIds,
        'long',
        'db'
      )
    )
  }
  if (qualificationFactors.filterType) {
    quals.push(
      buildRelationalQualificationStructure(
        'disabled',
        'equal',
        qualificationFactors.filterType !== 'enabled',
        'boolean',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getNotificationsApi(qualificationFactors, limit, offset, additionalParams = {}) {
  const moduleName =
    qualificationFactors.moduleName === Constants.ASSET_UPDATE
      ? Constants.ASSET
      : qualificationFactors.moduleName
  return api
    .post(
      `${moduleName}${
        qualificationFactors.parentId ? `/${qualificationFactors.parentId}` : ''
      }/emailNotification/search/byqual`,
      { qualDetails: buildQualifications(qualificationFactors) },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...additionalParams,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformNotificationForList),
        total: data.totalCount,
      }
    })
}

export function createServiceCatalogEmailNotificationApi(data) {
  return api.post(`servicecatelog/emailNotification`, data, {
    message: __rootT('added_successfully', {
      resource: __rootTc('email_notification'),
    }),
  })
}

export function updateNotificationApi(notification) {
  return api.patch(
    `${notification.moduleName}/emailNotification/${notification.id}`,
    transformNotificationForServer(notification),
    {
      message: __rootT('updated_successfully', {
        resource: __rootTc('email_notification', 1),
      }),
    }
  )
}

export function getNotificationApi(moduleName, id) {
  const currentModuleName = moduleName === Constants.ASSET_UPDATE ? Constants.ASSET : moduleName
  return api
    .get(`${currentModuleName}/emailNotification/${id}`)
    .then((data) => transformNotification(data))
}

export function toggleEnableApi(moduleName, id, data) {
  return api
    .patch(`${moduleName}/emailNotification/${id}`, data, {
      message: __rootT(
        data.disabled ? 'event_notification_disabled' : 'event_notification_enabled'
      ),
    })
    .then((data) => transformNotificationForList(data))
}

export function deleteNotificationApi(moduleName, id) {
  return api.delete(`${moduleName}/workflow/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('email_notification'),
    }),
  })
}

export function getHardwareChangeConfigurationApi() {
  return api.get('/asset/notification')
}

export function getHardwareChangeSupportedDataApi() {
  return api.get('/asset/notification/supporteddata').then(transformAvailablePermissions)
}

export function updateHardwareChangeConfigurationApi(data, id) {
  return api.patch(`/asset/notification/${id}`, data, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('configuration'),
    }),
  })
}

// USB Detection Configuration

export function getUSBDetectionConfigurationApi() {
  return api.get('/asset/usbeventnotification')
}

export function getUSBDetectionSupportedDataApi() {
  return api.get('/asset/usbeventnotification/supporteddata')
}

export function updateUSBDetectionConfigurationApi(data) {
  return api.patch(`/asset/usbeventnotification`, data, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('configuration'),
    }),
  })
}

// Email Header - Footer

export function getEmailSettingsApi() {
  return api.get('/eventnotification/notificationsetting').then(transformgetEmailSettingsApiConfig)
}

export function updategetEmailSettingsApiApi(data) {
  return api
    .patch(`/eventnotification/notificationsetting`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('email_setting'),
      }),
    })
    .then(transformgetEmailSettingsApiConfig)
}

export function getServiceCatalogEmailNotificationApi(moduleName, id, pageSize, offset) {
  return api
    .post(
      `servicecatalog/${id}/emailNotification`,
      {},
      {
        params: {
          ref_model: moduleName,
          size: pageSize || 1000,
          offset: offset || 0,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformNotificationForList),
        total: data.totalCount,
      }
    })
}
