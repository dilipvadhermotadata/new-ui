import api from '@api'

import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformContractTypeForServer, transformContractTypeForClient } from '@data/contract'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getContractTypesApi(filter, limit, offset, sortedColumn, params = {}) {
  return api
    .post(
      `/contracttype/search/byqual`,
      {
        qualDetails: filter.name
          ? buildFlatQualificationStructure([
              buildRelationalQualificationStructure(
                'name',
                'contains',
                filter.name,
                'string',
                'db'
              ),
            ])
          : filter.ids
            ? buildFlatQualificationStructure([
                buildRelationalQualificationStructure('id', 'in', filter.ids, 'long', 'db'),
              ])
            : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          ...params,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformContractTypeForClient),
        total: data.totalCount,
      }
    })
}

export function createContractTypeApi(contract) {
  return api
    .post(`/contracttype`, transformContractTypeForServer(contract), {
      message: __rootT('created_successfully', {
        resource: `${__rootTc('contract', 1)} ${__rootTc('type')}`,
      }),
    })
    .then(transformContractTypeForClient)
}

export function deleteContractTypeApi(id) {
  return api.delete(`/contracttype/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: `${__rootTc('contract', 1)} ${__rootTc('type')}`,
    }),
  })
}

export function updateContractTypeApi(contract) {
  return api
    .patch(`/contracttype/${contract.id}`, transformContractTypeForServer(contract), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('contract', 1)} ${__rootTc('type')}`,
      }),
    })
    .then(transformContractTypeForClient)
}
