import Invert from 'lodash/invert'
import api from '@api'
import Constants from '@constants'
import { isLoggedIn } from '@utils/auth'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

const ModuleCodesMap = {
  [Constants.REQUEST]: 100,
  [Constants.SERVICE_CATALOG]: 200,
  [Constants.PROBLEM]: 300,
  [Constants.CHANGE]: 400,
  [Constants.ASSET]: 500,
  [Constants.CONTRACT]: 600,
  [Constants.RELEASE]: 700,
  [Constants.PURCHASE]: 800,
  [Constants.PROJECT]: 900,
  [Constants.PATCH]: 1000,
  [Constants.DEPLOYMENT]: 1100,
  [Constants.CMDB]: 1200,
  [Constants.VULN]: 1500,
  customDashboard: 901,
  customReport: 902,
  customSLA: 903,
  customBusinessHour: 904,
  customMultipleEmailConfig: 905,
  [Constants.CHAT]: 906,
  [Constants.CHATBOT]: 907,
  [Constants.AI_TEXT_INTELLIGENCE]: 1400,
  [Constants.AI_STUDIO]: 1401,
  [Constants.OS_DEPLOYMENT]: 1600,
}

const getAdjustedCodes = (codes, exclude = []) => {
  const excludedCodes = exclude.map((x) => ModuleCodesMap[x]).filter(Boolean)
  return codes.filter((c) => excludedCodes.indexOf(c) === -1)
}

export function getLicenseInformationApi() {
  return api
    .get(`${portalPublicOrAdminPrefix(!isLoggedIn())}/tenant/licenseCode`, {
      notify: false,
    })
    .then((data) => {
      const availableModules = []
      const InvertMap = Invert(ModuleCodesMap)
      getAdjustedCodes(data.codes, []).forEach((code) => {
        if (InvertMap[code]) {
          // @TODO temporary add product and vendor if asset module available
          if (InvertMap[code] === Constants.ASSET) {
            availableModules.push(Constants.PRODUCT, Constants.VENDOR)
          }
          if (
            [
              Constants.REQUEST,
              Constants.PROBLEM,
              Constants.CHANGE,
              Constants.RELEASE,
              Constants.PROJECT,
              Constants.SERVICE_CATALOG,
            ].indexOf(InvertMap[code]) >= 0
          ) {
            availableModules.push(Constants.TASK)
          }
          availableModules.push(InvertMap[code])
        }
      })
      return {
        availableModules,
        status: data.status,
        trial: data.licenseType === 'trial',
        allowedTechnicians: data.technicianCount,
        otherAssetCount: data.otherAssetCount,
        hwAssetCount: data.hwAssetCount,
        appVersion: data.appVersion,
        usedItAsset: data.usedItAssets,
        usedNonItAsset: data.usedNonItAssets,
        expiresAt: data.expiryDate,
        plan: data.planName,
        noOfTenant: data.noOfTenant,
        ownerName: data.ownerName,
        issueDate: data.issueDate,
        userLicenseType: data.userLicenseType,
        endpointScopeCount: data.endpointScopeCount,
        usedEndpointScope: data.usedEndpointScope,
        assignedHwAssetCount: data.assignedHwAssetCount,
        assignedOtherAssetCount: data.assignedOtherAssetCount,
        assignedEndpointScopeCount: data.assignedEndpointScopeCount,
        assignedCiCount: data.assignedCiCount,
        noOfUsedTenant: data.noOfUsedTenant,
        defaultTenant: data.defaultTenant,
        mspEnabled: data.mspEnabled,
        mspPortal: data.mspPortal,
        environmentType: data.envType,
        aiEnabled: data.aiEnabled,
        noOfConcurrentRDPSessions: data.noOfConcurrentRDPSessions,
        ciCount: data.ciCount,
        usedCi: data.usedCi,
        projectRequesterCount: data.projectRequesterCount,
        usedProjectRequesterCount: data.usedProjectRequesterCount,

        namedTechnician: data.namedTechnicianCount,
        concurrentTechnician: data.concurrentTechnicianCount,
        usedTechnician: data.usedTechnicianCount,
        usedConcurrentTechnician: data.usedConcurrentTechnicianCount,
        maxConcurrentTechnician: data.maxConcurrentTechnicianCount,
        assignedNamedTechnicianCount: data.assignedNamedTechnicianCount,
        assignedConcurrentTechnicianCount: data.assignedConcurrentTechnicianCount,
        usedVulnEndPoints: data.usedVulnEndPoints,
      }
    })
}
