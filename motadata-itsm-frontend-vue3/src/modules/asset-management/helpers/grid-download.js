import { getEncryptedPassword } from '@/utils/password'
import { buildFlatQualificationStructure } from '@/data/qualification'

/**
 * Resolve the attachment password for a grid download.
 * Password protection only applies to non-CSV formats; the export dialog hides
 * the toggle for CSV so `data.enabled` is false there and we send an empty string.
 *
 * @param {Object} data - export dialog payload ({ enabled, protectedPassword })
 * @param {String} preferencePassword - system preference attachment password (raw)
 * @returns {String} encrypted password, or '' when protection is disabled
 */
export function resolveAttachmentPassword(data, preferencePassword) {
  const availablePassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(preferencePassword)
  return data.enabled ? availablePassword : ''
}

/**
 * Prefix the `key` of a property operand (PropertyOperandRest) with the given
 * module prefix. Value operands and numeric keys (custom-field ids) are left
 * untouched, and an already-prefixed key is not prefixed twice.
 */
function prefixOperandKey(operand, prefix) {
  if (
    operand &&
    operand.type === 'PropertyOperandRest' &&
    typeof operand.key === 'string' &&
    !operand.key.startsWith(prefix)
  ) {
    return { ...operand, key: `${prefix}${operand.key}` }
  }
  return operand
}

/**
 * Recursively prefix every property-operand key inside a qualification so the
 * download filter targets the same prefixed propKeys as the columns
 * (e.g. `ipAddress` -> `poller.ipAddress`). Handles relational/unary quals as
 * well as nested binary quals (leftQual/rightQual).
 */
function prefixQualPropertyKeys(qual, prefix) {
  if (!qual || typeof qual !== 'object') return qual
  const next = { ...qual }
  if (next.leftOperand) next.leftOperand = prefixOperandKey(next.leftOperand, prefix)
  if (next.rightOperand) next.rightOperand = prefixOperandKey(next.rightOperand, prefix)
  if (next.leftQual) next.leftQual = prefixQualPropertyKeys(next.leftQual, prefix)
  if (next.rightQual) next.rightQual = prefixQualPropertyKeys(next.rightQual, prefix)
  return next
}

/**
 * Build the `ExportGridDataRest` payload for the async download endpoint
 * (POST /analytics/download/{model}/list). The grid Download dialog has no
 * column picker, so callers pass the fixed, spec-defined visible columns; these
 * are mapped to the `{ propKey, orderNumber }` shape. The active filter
 * qualification and resolved (optional) attachment password are attached too.
 *
 * @param {Object} args
 * @param {String} args.model - export model string (e.g. 'agent', 'poller')
 * @param {Object} args.data - download dialog payload ({ exportFormat, enabled, protectedPassword })
 * @param {Array}  args.columns - fixed propKeys for the visible columns, in display order
 * @param {Array}  args.quals - active filter qualifications (flat qual list)
 * @param {String} args.exportDisplayName - base name for the generated file
 * @param {String} args.preferencePassword - system preference attachment password (raw)
 * @param {String} args.propKeyPrefix - prefix prepended to each column propKey (e.g. 'agent.', 'poller.')
 * @param {Array}  args.unprefixedColumns - column keys that must NOT receive propKeyPrefix
 *   (already-qualified propKeys such as 'agentAssetName', 'agentCiName')
 * @param {Object} args.reportDetailRest - optional report detail descriptor attached to the payload
 *   (e.g. { type: 'AgentReportDetailRest', agentType: 'agent', definedPropertyType: 'agent' })
 * @returns {Object} ExportGridDataRest-shaped payload
 */
export function buildGridDownloadPayload({
  model,
  data,
  columns = [],
  quals = [],
  exportDisplayName,
  preferencePassword,
  propKeyPrefix = '',
  unprefixedColumns = [],
  reportDetailRest,
}) {
  return {
    model,
    exportFormat: data.exportFormat,
    enabled: data.enabled,
    exportDisplayName,
    attachmentPassword: resolveAttachmentPassword(data, preferencePassword),
    columns: columns.map((c, i) => ({
      propKey: unprefixedColumns.includes(c) ? c : `${propKeyPrefix}${c}`,
      orderNumber: i + 1,
    })),
    qualification: quals.length
      ? buildFlatQualificationStructure(
          propKeyPrefix ? quals.map((q) => prefixQualPropertyKeys(q, propKeyPrefix)) : quals
        )
      : undefined,
    ...(reportDetailRest ? { reportDetailRest } : {}),
  }
}
