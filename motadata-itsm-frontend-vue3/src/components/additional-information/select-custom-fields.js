import constants from '@/constants'
import { getFieldByRequesterAccess } from '@modules/support-portal/helpers/field-access'

/**
 * The custom fields a module's additional-information form renders. Shared with the
 * sidebar card header, which must count the same fields the form will show.
 *
 * @param {object} args
 * @param {string} args.moduleName
 * @param {Function} args.fieldsGetter module field getter from the form store (`${module}Fields`)
 * @param {boolean} args.isPortal
 * @param {object} [args.user]
 * @param {boolean} [args.isApproval] approval screens skip the requester-group filter
 * @param {string} [args.stage] change/release stage; `allStages` ignores it
 * @param {boolean} [args.allStages] change/release: every stage's fields, not one stage's
 * @param {object} [args.resource]
 */
export function selectCustomFields({
  moduleName,
  fieldsGetter,
  isPortal,
  user,
  isApproval = false,
  stage,
  allStages = false,
  resource = {},
}) {
  if ([constants.REQUEST, constants.PROJECT, constants.TASK].includes(moduleName)) {
    const fields = fieldsGetter({ exclude: ['system', 'api'] })
    if (!isPortal) return fields
    const portalFields = fields.filter((f) => f.useOnPortal)
    return isApproval ? portalFields : getFieldByRequesterAccess(portalFields, user)
  }

  if (moduleName === constants.PURCHASE) {
    return fieldsGetter({ exclude: ['system', 'api'] }).filter(
      (f) => !f.attributes.costField || f.attributes.costField === 'false'
    )
  }

  if ([constants.CHANGE, constants.RELEASE].includes(moduleName)) {
    return allStages
      ? fieldsGetter({ exclude: ['system'] })
      : fieldsGetter({ stages: [`${stage}`], exclude: ['system'] })
  }

  if (moduleName === constants.ASSET_MOVEMENT) {
    return fieldsGetter({ exclude: [] }).filter(
      (f) => ((f.attributes || {}).movementType || []).indexOf(resource.movementType) >= 0
    )
  }

  return fieldsGetter()
}
