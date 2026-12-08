import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformMessengerFromTicket,
  transformMessengerFromTicketForServer,
} from '@data/messenger-from-ticket'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getMessengerFromTicketApi() {
  return api.get(`/messenger/request/config`).then(transformMessengerFromTicket)
}

export function updateMessengerFromTicketApi(data) {
  return api
    .patch(`/messenger/request/config`, transformMessengerFromTicketForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('messenger_app_config'),
      }),
    })
    .then(transformMessengerFromTicket)
}
