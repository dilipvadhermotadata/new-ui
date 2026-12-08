import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformAutoTicketCreate,
  transformAutoTicketCreateForServer,
  transformAutoTicketCreateForList,
} from '@data/auto-ticket-create'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAutoTicketCreatesApi(limit, offset) {
  return api
    .post(
      '/request/autoticketcreate/search/byqual',
      {},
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
        items: (data.objectList || []).map(transformAutoTicketCreateForList),
        total: data.totalCount,
      }
    })
}

export function createAutoTicketCreateApi(ticket) {
  return api.post('/request/autoticketcreate', transformAutoTicketCreateForServer(ticket), {
    message: __rootT('created_successfully', {
      resource: __rootTc('incident_scheduler'),
    }),
  })
}

export function getAutoTicketCreateApi(id) {
  return api.get(`/request/autoticketcreate/${id}`).then((data) => transformAutoTicketCreate(data))
}

export function updateAutoTicketCreateApi(data) {
  return api
    .patch(`/request/autoticketcreate/${data.id}`, transformAutoTicketCreateForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('incident_scheduler'),
      }),
    })
    .then(transformAutoTicketCreate)
}

export function deleteAutoTicketCreateApi(id) {
  return api.delete(`/request/autoticketcreate/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('incident_scheduler'),
    }),
  })
}

export function toggleEnableApi(id, data) {
  return api
    .patch(`/request/autoticketcreate/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('incident_scheduler'),
      }),
    })
    .then((data) => transformAutoTicketCreateForList(data))
}
