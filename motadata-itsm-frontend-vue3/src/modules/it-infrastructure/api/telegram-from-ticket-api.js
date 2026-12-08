import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformTelegramFromTicket,
  transformTelegramFromTicketForServer,
} from '@data/telegram-from-ticket'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getTelegramFromTicketApi() {
  return api.get(`/telegram/request/config`).then(transformTelegramFromTicket)
}

export function updateTelegramFromTicketApi(data) {
  return api
    .patch(`/telegram/request/config`, transformTelegramFromTicketForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('telegram_app_config'),
      }),
    })
    .then(transformTelegramFromTicket)
}

export function getTelegramFromTicketAppInstallLinkApi() {
  return api.get(`/public/telegram/request/install`)
}
