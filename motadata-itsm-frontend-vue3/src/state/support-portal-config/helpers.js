import { storeToRefs } from 'pinia'
import { useSupportPortalConfigStore } from './supportPortalConfigStore'

export const useSupportPortalConfigComputed = () => {
  const store = useSupportPortalConfigStore()
  const {
    allowRegistration,
    allowGuestToCreateIncident,
    allowGuestToRequestForService,
    showRelatedKnowledge,
    allowToLinkAsset,
    autoLinkRequesterAsset,
    autoLinkRequesterCi,
    allowToLinkOthersAsset,
    allowToLinkOthersCi,
    allowToLinkCi,
    allowToReopenClosedReq,
    allowToCloseReq,
    closedGraceTimeType,
    closedGraceTime,
    allowToReopenResolvedReq,
    resolvedGraceTimeType,
    resolvedGraceTime,
    allowReqToAccessMyAsset,
    allowReqToAccessMyCi,
    allowRequesterToViewBarcodeAndQRCode,
    allowRequesterToAccessKB,
    allowRequesterToAccessServiceRequest,
    allowRequesterToAccessMyApprovals,
    allowRequesterToAccessSolution,
    allowReqToAccessMyChanges,
    allowRequesterToCreateRequestBehalfOfOtherRequester,
    allowRequesterToSubmitFeedback,
    allowRequesterToAccestTicketApprovalTab,
    allowRequesterToAccestTicketSignatureTab,
    selfServiceSetting,
    allowRequesterToCreateIncidents,
    allowRequesterToCreateIncidentBehalfOfOtherRequester,
    allowRequesterToViewAuditTrail,
    mandateCommentToReopenRequest,
    allowRequestDueBy,
    requestAccessScopes,
  } = storeToRefs(store)

  return {
    allowRegistration,
    allowGuestToCreateIncident,
    allowGuestToRequestForService,
    showRelatedKnowledge,
    allowToLinkAsset,
    autoLinkRequesterAsset,
    autoLinkRequesterCi,
    allowToLinkOthersAsset,
    allowToLinkOthersCi,
    allowToLinkCi,
    allowToReopenClosedReq,
    allowToCloseReq,
    closedGraceTimeType,
    closedGraceTime,
    allowToReopenResolvedReq,
    resolvedGraceTimeType,
    resolvedGraceTime,
    allowReqToAccessMyAsset,
    allowReqToAccessMyCi,
    allowRequesterToViewBarcodeAndQRCode,
    allowRequesterToAccessKB,
    allowRequesterToAccessServiceRequest,
    allowRequesterToAccessMyApprovals,
    allowRequesterToAccessSolution,
    allowReqToAccessMyChanges,
    allowRequesterToCreateRequestBehalfOfOtherRequester,
    allowRequesterToSubmitFeedback,
    allowRequesterToAccestTicketApprovalTab,
    allowRequesterToAccestTicketSignatureTab,
    selfServiceSetting,
    allowRequesterToCreateIncidents,
    allowRequesterToCreateIncidentBehalfOfOtherRequester,
    allowRequesterToViewAuditTrail,
    mandateCommentToReopenRequest,
    allowRequestDueBy,
    requestAccessScopes,
  }
}

export const useSupportPortalConfigMethods = () => {
  const store = useSupportPortalConfigStore()
  return {
    fetchConfigs: store.fetch,
    initSupportPortalConfig: store.init,
    destroySupportPortalConfig: store.destroy,
  }
}

export { useSupportPortalConfigStore }
