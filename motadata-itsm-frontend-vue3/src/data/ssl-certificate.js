// `applyTo` is deliberately absent — it is a fixed service group with no input of its own, so
// its errors fall through to `generalErrors`.
export const SSL_ERROR_FIELD_TO_UI_FIELD = {
  certificate: 'importFile',
  pfx: 'importFile',
  key: 'keyFile',
  chain: 'intermediateFiles',
  password: 'password',
}

// The server carries the enabled expiry-alert points as `enabledThresholds`, each a `{value, unit}`
// pair (unit defaults to days). The UI only offers day-based points, so it flattens to/from a plain
// list of day counts here — which points to offer stays a UI concern, no server change.
const THRESHOLD_UNIT = 'days'

function enabledThresholdsToDays(enabledThresholds) {
  return (enabledThresholds || []).map((threshold) => threshold.value)
}

function daysToEnabledThresholds(days) {
  return (days || []).map((value) => ({ value, unit: THRESHOLD_UNIT }))
}

const DAY_MS = 24 * 60 * 60 * 1000

// The server sends only `validUntil` (the single always-current source) and leaves daysRemaining/daysBand
// at 0 for an already-applied certificate, so derive them here. Bands match the backend validator:
// > 90 green, >= 30 amber, else red.
function daysRemainingFrom(validUntil) {
  return validUntil ? Math.floor((validUntil - Date.now()) / DAY_MS) : null
}

function daysBandFrom(daysRemaining) {
  if (daysRemaining == null) return null
  if (daysRemaining > 90) return 'green'
  return daysRemaining >= 30 ? 'amber' : 'red'
}

export function transformSslCertificate(raw) {
  if (!raw) {
    return null
  }
  const daysRemaining = daysRemainingFrom(raw.validUntil || 0)
  return {
    id: raw.id,
    serviceGroup: raw.serviceGroup,
    fileName: raw.fileName,
    format: raw.format,
    subjectCommonName: raw.subjectCommonName,
    subjectAlternativeNames: raw.subjectAlternativeNames || [],
    validFrom: raw.validFrom || 0,
    validUntil: raw.validUntil || 0,
    daysRemaining,
    daysBand: daysBandFrom(daysRemaining),
    issuerName: raw.issuerName,
    issuerOrganization: raw.issuerOrganization || '',
    intermediateCa: raw.intermediateCa || '',
    rootCa: raw.rootCa || '',
    fullChainProvided: !!raw.fullChainProvided,
    alertEmails: raw.alertEmails || [],
    enabledThresholdDays: enabledThresholdsToDays(raw.enabledThresholds),
  }
}

export function transformAppliedToItem(raw) {
  return {
    serviceType: raw.serviceType,
    status: raw.status,
    appliedAt: raw.appliedAt || 0,
  }
}

export function transformSslCertificateResponse(raw) {
  return {
    certificate: transformSslCertificate(raw.certificate),
    appliedTo: (raw.appliedTo || []).map(transformAppliedToItem),
  }
}

// errors[].field / warnings[].field use backend names (certificate, pfx, key, chain,
// password, applyTo) that don't match the multipart form-field names — map them here
// so each UI input can bind its own error via SSL_ERROR_FIELD_TO_UI_FIELD.
export function transformValidationResponse(raw) {
  const errors = raw.errors || []
  const warnings = raw.warnings || []
  const fieldErrors = {}
  const generalErrors = []
  errors.forEach((error) => {
    const uiField = error.field ? SSL_ERROR_FIELD_TO_UI_FIELD[error.field] : null
    if (uiField) {
      fieldErrors[uiField] = error.userMessage
    } else {
      generalErrors.push(error.userMessage)
    }
  })
  return {
    valid: !!raw.valid,
    validationToken: raw.validationToken || null,
    preview: raw.valid ? transformSslCertificate(raw.preview) : null,
    fieldErrors,
    generalErrors,
    hostnameMismatchWarning:
      warnings.find((warning) => warning.code === 'HOSTNAME_MISMATCH') || null,
    otherWarnings: warnings.filter((warning) => warning.code !== 'HOSTNAME_MISMATCH'),
    targets: raw.targets || [],
  }
}

export function transformApplyStatusResponse(raw) {
  if (!raw) {
    return null
  }
  return {
    applyUuid: raw.applyUuid,
    state: raw.state,
    services: (raw.services || []).map(transformAppliedToItem),
  }
}

export function transformExpiryAlertsForServer(data) {
  return {
    alertEmails: data.alertEmails || [],
    enabledThresholds: daysToEnabledThresholds(data.enabledThresholdDays),
  }
}
