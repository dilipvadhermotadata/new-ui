import GroupBy from 'lodash/groupBy'
import api from '@/api'
import { generateId } from '@/utils/id'
import {
  buildFlatQualificationStructure,
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import { TransformKeyword } from '@/state/keyword/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const transformNotificationForList = (notification) => {
  return {
    id: notification.id,
    moduleName: notification.refModel,
    name: notification.name,
    enabled: !notification.disabled,
    recepientEmails: notification.recepientEmails,
    technicianIds: notification.technicianIds,
    notifyDays: notification.notifyDays,
  }
}

const transformNotification = (notification) => {
  return {
    id: notification.id,
    moduleName: notification.refModel,
    content: notification.content,
    enabled: !notification.disabled,
    name: notification.name,
    recepientEmails: notification.recepientEmails,
    technicianIds: notification.technicianIds,
    notifyDays: notification.notifyDays,
  }
}

const transformNotificationForServer = (notification) => {
  return {
    id: notification.id,
    content: notification.content,
    disabled: !notification.enabled,
    name: notification.name,
    recepientEmails: notification.recepientEmails,
    technicianIds: notification.technicianIds,
    notifyDays: notification.notifyDays,
  }
}

const transformSmsConfig = (config) => {
  return {
    apiUrl: config.apiUrl,
    httpMethod: config.httpMethod,
    secureApi: config.secureApi,
    userName: config.userName,
    password: config.password,
    enable: !config.disable,
    requestBody: config.requestBody,
    supportedData: GroupBy(config.supportedData.map(TransformKeyword), 'group'),
    contentTypeData: config.contentTypeData.length
      ? config.contentTypeData.map((content) => {
          return { text: content, key: content }
        })
      : [],
    contentType: config.contentType,
    unicodeMessageSupported: config.unicodeMessageSupported,
    httpHeaders: (config.httpHeaders || []).map((m) => ({
      ...m,
      guid: generateId(),
    })),
    httpParameters: (config.httpParameters || []).map((m) => ({
      ...m,
      guid: generateId(),
    })),
  }
}

const transformSmsConfigForServer = (config) => {
  if (!config.enable) {
    return {
      disable: !config.enable,
    }
  }
  return {
    apiUrl: config.apiUrl,
    httpMethod: config.httpMethod,
    secureApi: config.secureApi,
    userName: config.userName,
    password: config.password,
    disable: !config.enable,
    requestBody: config.requestBody,
    contentType: config.contentType,
    unicodeMessageSupported: config.unicodeMessageSupported,
    httpHeaders: (config.httpHeaders || []).map((header) => {
      return {
        key: header.key,
        value: header.value,
      }
    }),
    httpParameters: (config.httpParameters || []).map((parameter) => {
      return {
        key: parameter.key,
        value: parameter.value,
      }
    }),
  }
}

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(buildNameFilterQuery(qualificationFactors.name))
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

export function getSmsConfigApi() {
  return api.get('/smsconfig').then(transformSmsConfig)
}

export function updateSmsConfigApi(config) {
  return api
    .patch('/smsconfig', transformSmsConfigForServer(config), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('sms_notification', 1),
      }),
    })
    .then(transformSmsConfig)
}

export function getNotificationsApi(qualificationFactors, limit, offset) {
  return api
    .post(
      `${qualificationFactors.moduleName}/smsNotification/search/byqual`,
      { qualDetails: buildQualifications(qualificationFactors) },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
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

export function updateNotificationApi(notification) {
  return api.patch(
    `${notification.moduleName}/smsNotification/${notification.id}`,
    transformNotificationForServer(notification),
    {
      message: __rootT('updated_successfully', {
        resource: __rootTc('sms_notification', 1),
      }),
    }
  )
}

export function getNotificationApi(moduleName, id) {
  return api.get(`${moduleName}/smsNotification/${id}`).then((data) => transformNotification(data))
}

export function toggleEnableApi(moduleName, id, data) {
  return api
    .patch(`${moduleName}/smsNotification/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('sms_notification', 1),
      }),
    })
    .then((data) => transformNotificationForList(data))
}
