import Constants from '@constants'
import { generateId } from '@utils/id'

export function transformConfigurableKeywords(keyword, data) {
  return {
    guid: generateId(),
    keyword,
    fields: data,
  }
}

export function transformConfigurableKeywordsForServer(keywordsList) {
  if (!keywordsList.length) {
    return {}
  }
  const obj = {}
  keywordsList.forEach((i) => {
    obj[i.keyword] = i.fields || []
  })
  return obj
}

export function transformPrintTemplate(template) {
  return {
    id: template.id,
    name: template.name,
    content: template.printFormat || '',
    primary: template.isDefault,
    enabled: template.enabled,
    moduleName: template.model,
    description: template.description,
    canDelete: template.deleteableOob,
    canEdit: template.updatebleOob,
    parentId: template.refId,
    refModel: template.refModel,
    // The server keeps one assetCiTypeId; it is a CI type on CMDB templates, an asset type elsewhere.
    ...(template.refModel === Constants.CMDB
      ? { ciTypeId: template.assetCiTypeId }
      : { assetTypeId: template.assetCiTypeId }),
    movementType: template.movementType,
    visibility: template.templateVisibility,
    configurableKeywordList: Object.keys(template.configurableKeyword || {}).map((key) => {
      return transformConfigurableKeywords(key, (template.configurableKeyword || {})[key])
    }),
  }
}

export function transformPrintTemplateForServer(template) {
  return {
    name: template.name,
    printFormat: template.content || '',
    isDefault: template.primary,
    enabled: template.enabled,
    description: template.description,
    ...(template.assetTypeId || template.ciTypeId
      ? { assetCiTypeId: template.ciTypeId || template.assetTypeId }
      : {}),
    ...(template.movementType ? { movementType: template.movementType } : {}),
    ...(template.visibility ? { templateVisibility: template.visibility } : {}),
    configurableKeyword: transformConfigurableKeywordsForServer(
      template.configurableKeywordList || {}
    ),
  }
}
