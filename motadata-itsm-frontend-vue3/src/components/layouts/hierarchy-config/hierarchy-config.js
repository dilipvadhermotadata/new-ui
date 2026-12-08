import { transformPrefixInfo, transformPrefixInfoForServer } from '@src/data/category.js'

export function transformHierarchyConfig(config) {
  return {
    id: config.id,
    allowedRequestLeafNode: config.allowedRequestLeafNode,
    allowedProblemLeafNode: config.allowedProblemLeafNode,
    allowedChangeLeafNode: config.allowedChangeLeafNode,
    allowedReleaseLeafNode: config.allowedReleaseLeafNode,
    allowedAssetLeafNode: config.allowedAssetLeafNode,
    reportHierarchy: config.reportHierarchy,
    categoryPrefixList: (config.categoryPrefixList || []).map((item) => {
      return {
        managedModel: item.managedModel,
        defaultCategoryPrefix: item.defaultCategoryPrefix,
        startingNumber: item.startingNumber,
        numberPadding: item.numberPadding,
        companyWisePrefix: (item.companyWisePrefix || []).map(transformPrefixInfo) || [],
        currentTicketNumber: item.currentTicketNumber || 0,
      }
    }),
    requestDefaultCategoryPrefix: config.requestDefaultCategoryPrefix,
    companyWisePrefix: (config.companyWisePrefix || []).map(transformPrefixInfo) || [],
    requestStartingNumber: config.requestStartingNumber,
    requestNumberPadding: config.requestNumberPadding,
    currentTicketNumber: config.currentTicketNumber,
    curruentRequestNumber: config.curruentRequestNumber,
    curruentProblemNumber: config.curruentProblemNumber,
    curruentChangeNumber: config.curruentChangeNumber,
    curruentReleaseNumber: config.curruentReleaseNumber,
  }
}

export function transformHierarchyConfigForServer(config) {
  return {
    allowedRequestLeafNode: config.allowedRequestLeafNode,
    allowedProblemLeafNode: config.allowedProblemLeafNode,
    allowedAssetLeafNode: config.allowedAssetLeafNode,
    allowedChangeLeafNode: config.allowedChangeLeafNode,
    allowedReleaseLeafNode: config.allowedReleaseLeafNode,
    reportHierarchy: config.reportHierarchy,
    categoryPrefixList: (config.categoryPrefixList || []).map((item) => {
      return {
        managedModel: item.managedModel,
        defaultCategoryPrefix: (item.defaultCategoryPrefix || '').toUpperCase(),
        startingNumber: item.startingNumber,
        numberPadding: item.numberPadding,
        companyWisePrefix: (item.companyWisePrefix || []).map(transformPrefixInfoForServer) || [],
        currentTicketNumber: item.currentTicketNumber || 0,
      }
    }),
    requestDefaultCategoryPrefix: (config.requestDefaultCategoryPrefix || '').toUpperCase(),
    companyWisePrefix: (config.companyWisePrefix || []).map(transformPrefixInfoForServer) || [],
    requestStartingNumber: config.requestStartingNumber,
    requestNumberPadding: config.requestNumberPadding,
    currentTicketNumber: config.currentTicketNumber,
    curruentRequestNumber: config.curruentRequestNumber,
    curruentProblemNumber: config.curruentProblemNumber,
    curruentChangeNumber: config.curruentChangeNumber,
    curruentReleaseNumber: config.curruentReleaseNumber,
  }
}
