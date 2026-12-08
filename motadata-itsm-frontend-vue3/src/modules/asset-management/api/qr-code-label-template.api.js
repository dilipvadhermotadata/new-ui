import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import {
  transformQRCodeLabelTemplate,
  transformQRCodeLabelTemplateForServer,
} from '@/data/qr-code-label-template.js'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// qr-code-label-template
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
    quals.push(
      buildRelationalQualificationStructure(
        'enabled',
        'equal',
        qualificationFactors.enabled,
        'boolean',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getQRCodeLabelTemplatesApi(filter, moduleName, limit, offset) {
  return api
    .post(
      `${moduleName}/qrcode/template/search/byqual`,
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
        items: (data.objectList || []).map(transformQRCodeLabelTemplate),
        total: data.totalCount,
      }
    })
}

export function createQRCodeLabelTemplateApi(moduleName, data) {
  return api
    .post(`${moduleName}/qrcode/template`, transformQRCodeLabelTemplateForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('label_template'),
      }),
    })
    .then(transformQRCodeLabelTemplate)
}

export function updateQRCodeLabelTemplateApi(moduleName, data) {
  return api
    .patch(
      `${moduleName}/qrcode/template/${data.id}`,
      transformQRCodeLabelTemplateForServer(data),
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('label_template'),
        }),
      }
    )
    .then(transformQRCodeLabelTemplate)
}

export function deleteQRCodeLabelTemplateApi(moduleName, id) {
  return api.delete(`${moduleName}/qrcode/template/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('label_template'),
    }),
  })
}
