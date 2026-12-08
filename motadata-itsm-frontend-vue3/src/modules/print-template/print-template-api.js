import api from '@/api'

import { transformPrintTemplate, transformPrintTemplateForServer } from '@/data/print-template'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
  OperandTypeMap,
} from '@/data/qualification'
import { getRootPluaralTranslator, getRootTranslator } from '@/utils/get-module-translator'
import { portalPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const TYPE_SEARCH_VARIABLES = ['assetTypeId', 'ciTypeId']

// The search bar's Asset Type / CI Type params are shared with other modules, but print
// templates keep both in the single assetCiTypeId column.
function toAssetCiTypeQual(qual) {
  const left = qual && qual.leftOperand
  if (
    !left ||
    left.type !== OperandTypeMap.variable ||
    !TYPE_SEARCH_VARIABLES.includes(left.value)
  ) {
    return qual
  }
  return { ...qual, leftOperand: { type: OperandTypeMap.db, key: 'assetCiTypeId' } }
}

export function getPrintTemplatesApi(
  moduleName,
  filter,
  searchCriteria,
  limit,
  offset,
  sortedColumn,
  additionalParams
) {
  let qualDetails = ((searchCriteria || {}).quals || []).map(toAssetCiTypeQual)
  if ('name' in filter) {
    qualDetails.push(
      buildRelationalQualificationStructure('name', 'contains', filter.name, 'string', 'db')
    )
  }
  if ('assetTypeId' in filter || 'ciTypeId' in filter) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'assetCiTypeId',
        'equal',
        'ciTypeId' in filter ? filter.ciTypeId : filter.assetTypeId,
        'integer',
        'db'
      )
    )
  }
  if ('enabled' in filter) {
    qualDetails.push(
      buildRelationalQualificationStructure('enabled', 'equal', true, 'boolean', 'db')
    )
  }
  if ('visibility' in filter) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'templateVisibility',
        'equal',
        filter.visibility,
        'enum',
        'db'
      )
    )
  }
  return api
    .post(
      `${portalPrefix()}/${moduleName}/print/template/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          ...additionalParams,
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
        items: (data.objectList || []).map(transformPrintTemplate),
        total: data.totalCount,
      }
    })
}

export function createPrintTemplateApi(moduleName, template, additionalParams) {
  return api
    .post(`/${moduleName}/print/template`, transformPrintTemplateForServer(template), {
      params: {
        ...additionalParams,
      },
      message: __rootT('created_successfully', {
        resource: `${__rootTc('print_template')}`,
      }),
    })
    .then(transformPrintTemplate)
}

export function getPrintTemplateApi(id) {
  return api.get(`/print/template/${id}`).then(transformPrintTemplate)
}

export function deletePrintTemplateApi(id) {
  return api.delete(`/print/template/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: `${__rootTc('print_template')}`,
    }),
  })
}

export function updatePrintTemplateApi(template) {
  return api
    .patch(`/print/template/${template.id}`, transformPrintTemplateForServer(template), {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('print_template')}`,
      }),
    })
    .then(transformPrintTemplate)
}

export function toggleEnableApi(data) {
  return api
    .patch(`/print/template/${data.id}`, data, {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('print_template')}`,
      }),
    })
    .then(transformPrintTemplate)
}

export function getServiceCatalogPrintTemplateApi(moduleName, id) {
  return api.get(`/download/print/template/${moduleName}/${id}`)
}
