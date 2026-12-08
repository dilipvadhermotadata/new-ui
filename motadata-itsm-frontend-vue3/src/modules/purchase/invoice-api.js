import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformInvoice, transformInvoiceForServer } from '@data/invoice'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// product-type
const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(
      buildRelationalQualificationStructure(
        'name',
        'contains',
        qualificationFactors.name,
        'string',
        'db'
      )
    )
  }
  if (qualificationFactors.enabled) {
    quals.push(buildRelationalQualificationStructure('disabled', 'equal', false, 'boolean', 'db'))
  }
  return buildFlatQualificationStructure(quals)
}

export function getInvoicesApi(poId, filter, limit, offset) {
  return api
    .post(
      `/purchase/${poId}/invoice/search/byqual`,
      {
        qualDetails: filter.name || filter.enabled ? buildQualifications(filter) : undefined,
      },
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
        items: (data.objectList || []).map(transformInvoice),
        total: data.totalCount,
      }
    })
}

export function createInvoiceApi(poId, data) {
  return api
    .post(`/purchase/${poId}/invoice`, transformInvoiceForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('invoice'),
      }),
    })
    .then(transformInvoice)
}

export function updateInvoiceApi(data) {
  return api
    .patch(`/purchase/invoice/${data.id}`, transformInvoiceForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('invoice'),
      }),
    })
    .then(transformInvoice)
}

export function deleteInvoiceApi(id) {
  return api.delete(`/purchase/invoice/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('invoice'),
    }),
  })
}
