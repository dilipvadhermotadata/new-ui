import api from '@api'
import Constants from '@constants'
import { transformAssetCustomRules } from '@modules/custom-rules/custom-rules-api'
import { portalPrefix, portalUrl } from '@utils/portal-path'

export const transformRequiredNoteRules = (rule) => {
  const ruleInfo = {}

  if (rule.rulePropInfo) {
    for (const item of rule.rulePropInfo) {
      ruleInfo[item.propKey] = item.refIds
    }
  }

  return {
    id: rule.id,
    parentId: rule.refId,
    items: (rule.propKeysForNotes || []).concat(rule.customfieldForNotes || []),
    ruleInfo,
  }
}
export const transformDialogRules = (rule) => {
  const ruleInfo = {}

  // Populate ruleInfo using a simple loop
  if (rule.rulePropInfo) {
    for (const item of rule.rulePropInfo) {
      ruleInfo[item.propKey] = item.refIds
    }
  }

  return {
    id: rule.id,
    parentId: rule.refId,
    items: (rule.propKeysForDialog || []).concat(rule.customfieldForDialog || []),
    ruleInfo,
  }
}

export const transformWorklogRules = (rule) => {
  return {
    id: rule.id,
    item: rule.managedKey || '',
  }
}

export function requiredNoteRulesApi(moduleName, _, parentId) {
  const resolvedModule = moduleName === Constants.CMDB ? Constants.CI : moduleName
  return api
    .get(`${portalPrefix()}/${resolvedModule}/requirednoterule`, {
      params: {
        refId: parentId,
      },
    })
    .then(transformRequiredNoteRules)
}

export function dialogRulesApi(moduleName, _, parentId) {
  const resolvedModule = moduleName === Constants.CMDB ? Constants.CI : moduleName
  return api
    .get(
      portalUrl(`/${resolvedModule}/showdialogrule`, `/cportal/showdialogrule/${resolvedModule}`),
      {
        params: {
          refId: parentId,
        },
      }
    )
    .then(transformDialogRules)
}
export function worklogRulesApi(moduleName) {
  const resolvedModule = moduleName === Constants.CMDB ? Constants.CI : moduleName
  return api
    .get(portalUrl(`/${resolvedModule}/worklogrule`, `/cportal/worklogrule/${resolvedModule}`))
    .then(transformWorklogRules)
}

export function assetCustomRulesApi() {
  return api.get(`${portalPrefix()}/asset/customrule`).then((data) => {
    return transformAssetCustomRules(data)
  })
}
