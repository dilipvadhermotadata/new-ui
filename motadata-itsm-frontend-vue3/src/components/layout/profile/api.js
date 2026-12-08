import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { encodePublicId } from '@utils/public-id-codec'
import { portalPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const transformDelegateApproval = (data) => {
  if (data.enabled) {
    return {
      id: data.id,
      enabled: data.enabled,
      userId: data.userId,
      startTime: data.startTime,
      endTime: data.endTime,
      comment: data.comment,
      createdBy: data.createdById,
    }
  } else {
    return {}
  }
}

const transformDelegateApprovalForServer = (data) => {
  if (data.enabled) {
    return {
      enabled: data.enabled,
      userId: data.userId,
      startTime: data.startTime,
      endTime: data.endTime,
      comment: data.comment,
    }
  }
  return {
    enabled: data.enabled,
  }
}

export function getDelegateApprovalApi(refId) {
  return api
    .get(`${portalPrefix()}/user/${encodePublicId(refId)}/delegateapproval`)
    .then(transformDelegateApproval)
}

export function updateDelegateApprovalApi(refId, data) {
  return api
    .patch(
      `${portalPrefix()}/user/${encodePublicId(refId)}/delegateapproval`,
      transformDelegateApprovalForServer(data),
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc(`${__rootTc('delegate_approval')}`),
        }),
      }
    )
    .then(transformDelegateApproval)
}
