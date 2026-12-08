import api from '@/api'
import {
  getRootTranslator,
  getRootPluaralTranslator,
  getModuleTranslator,
} from '@/utils/get-module-translator'
import {
  transformProvider,
  transformProviderForServer,
  transformTemplate,
  transformTemplateById,
  transformTemplatePreview,
  transformTemplateForServer,
  transformSendSignatureRequestForServer,
  transformSignatureRequest,
  transformSigner,
} from '@/data/digital-signature'
import Constants from '@/constants'
import { portalPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()
const __moduleTc = getModuleTranslator(Constants.DIGITAL_SIGNATURE)
const MODULE_NAME = Constants.DIGITAL_SIGNATURE

export function searchProvidersApi(qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `/${MODULE_NAME}/providers/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformProvider),
        total: data.totalCount || 0,
      }
    })
    .catch((error) => {
      console.error(((error.response || {}).data || {}).userMessage)
      return {
        items: [],
        total: 0,
      }
    })
}

export function saveProviderApi(data) {
  return api
    .post(`/${MODULE_NAME}/providers`, transformProviderForServer(data), {
      message: __rootT('created_successfully', {
        resource: __moduleTc('provider', 1),
      }),
    })
    .then(transformProvider)
}

export function updateProviderApi(data) {
  return api
    .patch(`/${MODULE_NAME}/providers/${data.id}`, transformProviderForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __moduleTc('provider', 1),
      }),
    })
    .then(transformProvider)
}

export function deleteProviderApi(id) {
  return api.delete(`/${MODULE_NAME}/providers/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __moduleTc('provider', 1),
    }),
  })
}

export function testProviderConnectionApi(data) {
  return api.post(`/${MODULE_NAME}/providers/testconnection`, transformProviderForServer(data), {
    notify: false,
  })
}

export function searchTemplatesApi(qualifications, limit, offset, sortedColumn) {
  const model = qualifications?.module
  return api
    .post(
      `/${MODULE_NAME}/templates/${model}/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTemplate),
        total: data.totalCount || 0,
      }
    })
}

export function saveTemplateApi(data) {
  return api
    .post(`/${MODULE_NAME}/templates`, transformTemplateForServer(data), {
      message: __rootT('created_successfully', {
        resource: __moduleTc('template', 1),
      }),
    })
    .then(transformTemplate)
}

export function updateTemplateApi(data) {
  return api
    .patch(`/${MODULE_NAME}/templates/${data.id}`, transformTemplateForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __moduleTc('template', 1),
      }),
    })
    .then(transformTemplate)
}

export function deleteTemplateApi(id) {
  return api.delete(`/${MODULE_NAME}/templates/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __moduleTc('template', 1),
    }),
  })
}

export function getTemplateByIdApi(id) {
  return api.get(`/${MODULE_NAME}/templates/${id}`).then(transformTemplateById)
}

export function getTemplatePreviewApi(module, refId, templateId) {
  const moduleSegment = String(module || 'request').toLowerCase()
  return api
    .get(`/${MODULE_NAME}/${moduleSegment}/${refId}/preview/${templateId}`)
    .then((data) => transformTemplatePreview(data))
}

export function sendSignatureRequestApi(module, refId, data) {
  const body = transformSendSignatureRequestForServer({ ...data, refId })
  if (!body) return Promise.reject(new Error('Invalid send signature request data'))
  return api.post(`/${MODULE_NAME}/${module}/${refId}/send`, body, {
    message: __rootT('sent_successfully', {
      resource: __rootT('request_signature', 1),
    }),
  })
}

/**
 * POST search byqual for digital signatures of a resource (request/change/etc.).
 * Use this in the signature tab for paginated list.
 */
export function searchResourceDigitalSignaturesApi(module, refId, qualifications, limit, offset) {
  // Service catalog requests use the `request` module segment in the signature list path
  const moduleSegment = module === Constants.SERVICE_CATALOG ? Constants.REQUEST : module
  return api
    .post(
      `${portalPrefix()}/${moduleSegment}/${refId}/${MODULE_NAME}/approval/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 25 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      const list = data.objectList || data.items || []
      const total = data.totalCount ?? data.total ?? list.length
      return {
        items: list.map(transformSignatureRequest),
        total,
      }
    })
}

/**
 * POST search byqual for signers of a digital signature approval (envelope).
 * Call this when the user opens an accordion in the signature tab to load inner signer list.
 */
export function searchApprovalSignersByQualApi(approvalId, qualifications, limit, offset) {
  return api
    .post(
      `${portalPrefix()}/${MODULE_NAME}/approval/${approvalId}/signers/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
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
      const list = data.objectList || data.items || []
      const total = data.totalCount ?? data.total ?? list.length
      return {
        items: list.map(transformSigner),
        total,
      }
    })
}

export function removeSignerFromEnvelopeApi(approvalId, signerId) {
  return api.delete(
    `/${MODULE_NAME}/approval/${approvalId}/signers/${signerId}/remove-from-envelope`,
    {
      message: __rootT('deleted_successfully', {
        resource: __rootT('signer', 1),
      }),
    }
  )
}

export function remindSignerApi(approvalId, signerId) {
  return api.post(
    `/${MODULE_NAME}/approval/${approvalId}/signers/${signerId}/remind`,
    {},
    {
      message: __rootT('sent_successfully', {
        resource: __rootT('reminder'),
      }),
    }
  )
}

export function downloadSignerApi(approvalId) {
  return api
    .get(`${portalPrefix()}/${MODULE_NAME}/approval/${approvalId}/download`, {
      responseType: 'blob',
      isResponseHeader: true,
      message: __rootT('downloaded_successfully', {
        resource: __rootTc('document', 1),
      }),
    })
    .then((response) => {
      const blob = new Blob([response.data], {
        type: (response.headers && response.headers['content-type']) || 'application/pdf',
      })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = response.fileName || `document_${approvalId}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    })
}
