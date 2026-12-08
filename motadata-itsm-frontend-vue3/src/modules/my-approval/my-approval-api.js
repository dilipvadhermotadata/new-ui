import api from '@api'
import Constants from '@constants'
import { transformTicketForDetail } from '@data/ticket'
import { transformAssetForDetail } from '@data/asset'
import { transformMyApproval, transformApprover } from '@data/approval'
import { transformKnowledge } from '@data/knowledge'
import { transformPurchaseForDetail } from '@data/purchase'
export function getMyApprovalsApi(isPublic, qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `${isPublic ? '/cportal' : ''}/myapproval/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformMyApproval),
        total: data.totalCount,
      }
    })
}
export function getApproverApi(id, isPublic = false, additionalUrlParams = {}) {
  return api
    .get(`${isPublic ? '/cportal' : ''}/approver/${id}`, {
      params: {
        ...additionalUrlParams,
      },
    })
    .then(transformApprover)
}

export function getApprovalResourceDetailApi(moduleName, id, isPublic) {
  const apiSignature = isPublic
    ? `/cportal/approval/${moduleName}/${id}`
    : `/${moduleName}/ref/approval/${id}`
  return api.get(apiSignature).then((data) => {
    if (
      [
        Constants.ASSET,
        Constants.ASSET_HARDWARE,
        Constants.ASSET_NON_IT,
        Constants.ASSET_CONSUMABLE,
        Constants.ASSET_FIELD_TRANSITION_HISTORY,
        Constants.CI_FIELD_TRANSITION_HISTORY,
        Constants.CMDB,
      ].indexOf(moduleName) >= 0
    ) {
      return transformAssetForDetail(data)
    } else if ([Constants.KNOWLEDGE].indexOf(moduleName) >= 0) {
      return transformKnowledge(data)
    } else if ([Constants.PURCHASE].indexOf(moduleName) >= 0) {
      return transformPurchaseForDetail(data)
    } else {
      return transformTicketForDetail(data)
    }
  })
}

export function getRequestChangeApprovalDetailApi(moduleName, id, isPublic) {
  const apiSignature = isPublic
    ? `/cportal/approval/${moduleName}/${id}`
    : `/${moduleName}/ref/approval/${id}`
  return api.get(apiSignature).then((data) => {
    return transformTicketForDetail(data)
  })
}

// Same URLs as the records' own details screens (ticket-api / asset-api getApi).
const recordDetailUrl = (moduleName, id, isPublic) => {
  if (moduleName === Constants.CMDB) {
    return `/cmdb/ci/${moduleName}/${id}`
  }
  if (
    [Constants.ASSET_HARDWARE, Constants.ASSET_NON_IT, Constants.ASSET_CONSUMABLE].includes(
      moduleName
    )
  ) {
    return `/asset/${moduleName}/${id}`
  }
  return `${isPublic ? '/cportal' : ''}/${moduleName}/${id}`
}

// The approval endpoints above skip scope checks; the record's own endpoint tells whether
// the approver may open it.
export function checkRecordAccessApi(moduleName, id, isPublic) {
  return api
    .get(recordDetailUrl(moduleName, id, isPublic), { notify: false, loader: false })
    .then(() => true)
    .catch(() => false)
}

export function getApprovalById(id) {
  return api.get(`/public/myapproval/${id}`)
}
