import api from '@/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformProductType, transformProductTypeForServer } from '@/data/product-type'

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

export function getProductTypesApi(filter, limit, offset) {
  return api
    .post(
      `/producttype/search/byqual`,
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
        items: (data.objectList || []).map(transformProductType),
        total: data.totalCount,
      }
    })
}

export function createProductTypeApi(data) {
  return api
    .post(`/producttype`, transformProductTypeForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('product_type'),
      }),
    })
    .then(transformProductType)
}

export function updateProductTypeApi(data) {
  return api
    .patch(`/producttype/${data.id}`, transformProductTypeForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('product_type'),
      }),
    })
    .then(transformProductType)
}

export function deleteProductTypeApi(id) {
  return api.delete(`/producttype/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('product_type'),
    }),
  })
}
