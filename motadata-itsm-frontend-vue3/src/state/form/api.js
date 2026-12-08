import {
  getFormApi as baseFormApi,
  getApprovalFormApi as baseApprovalFormApi,
} from '@modules/form/form-api'
import { flattenFields } from '@data/form'

function withFlatFields(form) {
  return { ...form, fields: flattenFields(form.fields) }
}

export function getFormApi(moduleName, isPublic, params) {
  return baseFormApi(moduleName, undefined, params, isPublic).then(withFlatFields)
}

export function getApprovalFormApi(moduleName, approvalRefModel, approvalRefId) {
  return baseApprovalFormApi(moduleName, approvalRefModel, approvalRefId).then(withFlatFields)
}
