import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformPayment, transformPaymentForServer } from '@data/payment'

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

export function getPaymentApi(poId, filter, limit, offset) {
  return api
    .post(
      `/purchase/${poId}/payment/search/byqual`,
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
        items: (data.objectList || []).map(transformPayment),
        total: data.totalCount,
      }
    })
}

export function createPaymentApi(poId, data) {
  return api
    .post(`/purchase/${poId}/payment`, transformPaymentForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('payment'),
      }),
    })
    .then(transformPayment)
}

export function updatePaymentApi(data) {
  return api
    .patch(`/purchase/payment/${data.id}`, transformPaymentForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('payment'),
      }),
    })
    .then(transformPayment)
}

export function deletePaymentApi(id) {
  return api.delete(`/purchase/payment/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('payment'),
    }),
  })
}
