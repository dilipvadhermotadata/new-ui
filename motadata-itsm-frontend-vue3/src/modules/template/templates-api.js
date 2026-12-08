import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import {
  transformTemplate,
  transformTemplateForServer,
  transformTemplateForList,
} from '@data/template'
import { portalPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(buildNameFilterQuery(qualificationFactors.name))
  }
  if (qualificationFactors.enabled) {
    quals.push(buildRelationalQualificationStructure('disabled', 'equal', false, 'boolean', 'db'))
  }
  return buildFlatQualificationStructure(quals)
}
export function getTemplatesApi({ moduleName, filter, transform = true }, limit, offset) {
  return api
    .post(
      `${portalPrefix()}/${moduleName}/template/search/byqual`,
      filter ? { qualDetails: buildQualifications(filter) } : {},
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
        items: (data.objectList || []).map((t) => (transform ? transformTemplateForList(t) : t)),
        total: data.totalCount,
      }
    })
}

export function createTemplateApi(moduleName, template) {
  return api.post(`/${moduleName}/template`, transformTemplateForServer(moduleName, template), {
    message: __rootT('created_successfully', {
      resource: __rootTc('template'),
    }),
  })
}

export function getTemplateApi(moduleName, id) {
  return api.get(`/${moduleName}/template/${id}`).then((data) => transformTemplate(data))
}

export function updateTemplateApi(moduleName, data) {
  return api.patch(
    `/${moduleName}/template/${data.id}`,
    transformTemplateForServer(moduleName, data),
    {
      message: __rootT('updated_successfully', {
        resource: __rootTc('template'),
      }),
    }
  )
}

export function toggleEnableApi(moduleName, id, data) {
  return api
    .patch(`${moduleName}/template/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('template'),
      }),
    })
    .then((data) => transformTemplateForList(data))
}

export function deleteTemplateApi(moduleName, id) {
  return api.delete(`/${moduleName}/template/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('template'),
    }),
  })
}
