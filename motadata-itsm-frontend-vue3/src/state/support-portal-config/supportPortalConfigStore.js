import { defineStore } from 'pinia'
import { getSupportPortalConfigApi } from './api'

export const useSupportPortalConfigStore = defineStore('supportPortalConfig', {
  state: () => ({
    config: {},
  }),
  getters: {
    allowRegistration: (state) => state.config.allowSelfRegistration,
    allowGuestToCreateIncident: (state) => state.config.allowGuestToReportRequest,
    allowGuestToRequestForService: (state) => state.config.allowGuestRequestersToRequestForService,
    showRelatedKnowledge: (state) => state.config.showRelatedKnowledge,
    allowToLinkAsset: (state) => state.config.allowToLinkAsset,
    autoLinkRequesterAsset: (state) => state.config.autoLinkRequesterAsset,
    autoLinkRequesterCi: (state) => state.config.autoLinkRequesterCi,
    allowToLinkOthersAsset: (state) => state.config.allowToLinkOthersAsset,
    allowToLinkOthersCi: (state) => state.config.allowToLinkOthersCi,
    allowToLinkCi: (state) => state.config.allowToLinkCi,
    allowToReopenClosedReq: (state) => state.config.allowToReopenClosedReq,
    allowToCloseReq: (state) => state.config.allowToCloseReq,
    closedGraceTimeType: (state) => state.config.closedGraceTimeType,
    closedGraceTime: (state) => state.config.closedGraceTime,
    allowToReopenResolvedReq: (state) => state.config.allowToReopenResolvedReq,
    resolvedGraceTimeType: (state) => state.config.resolvedGraceTimeType,
    resolvedGraceTime: (state) => state.config.resolvedGraceTime,
    allowReqToAccessMyAsset: (state) => state.config.allowReqToAccessMyAsset,
    allowReqToAccessMyCi: (state) => state.config.allowReqToAccessMyCi,
    allowRequesterToViewBarcodeAndQRCode: (state) =>
      state.config.allowRequesterToViewBarcodeAndQRCode,
    allowRequesterToAccessKB: (state) => state.config.allowRequesterToAccessKB,
    allowRequesterToAccessServiceRequest: (state) =>
      state.config.allowRequesterToAccessServiceRequest,
    allowRequesterToAccessMyApprovals: (state) => state.config.allowRequesterToAccessMyApprovals,
    allowRequesterToAccessSolution: (state) => state.config.allowRequesterToAccessSolution,
    allowRequesterToSubmitFeedback: (state) => state.config.allowRequesterToSubmitFeedback,
    allowRequesterToAccestTicketApprovalTab: (state) =>
      state.config.allowRequesterToAccestTicketApprovalTab,
    allowRequesterToAccestTicketSignatureTab: (state) =>
      state.config.allowRequesterToAccestTicketSignatureTab,
    selfServiceSetting: (state) => state.config.selfServiceSetting,
    allowReqToAccessMyChanges: (state) => state.config.allowReqToAccessMyChanges,
    allowRequesterToCreateRequestBehalfOfOtherRequester: (state) =>
      state.config.allowRequesterToCreateRequestBehalfOfOtherRequester,
    allowRequesterToCreateIncidents: (state) => state.config.allowRequesterToCreateIncidents,
    allowRequesterToCreateIncidentBehalfOfOtherRequester: (state) =>
      state.config.allowRequesterToCreateIncidentBehalfOfOtherRequester,
    allowRequesterToViewAuditTrail: (state) => state.config.allowRequesterToViewAuditTrail,
    mandateCommentToReopenRequest: (state) => state.config.mandateCommentToReopenRequest,
    allowRequestDueBy: (state) => state.config.allowRequestDueBy,
    requestAccessScopes: (state) => state.config.requestAccessScopes,
  },
  actions: {
    async init() {
      await this.fetch()
    },
    async fetch(opts = {}) {
      const { force, ...params } = opts
      const data = await getSupportPortalConfigApi(params)
      this.config = Object.freeze(data)
      return data
    },
    destroy() {
      this.config = {}
    },
  },
})
