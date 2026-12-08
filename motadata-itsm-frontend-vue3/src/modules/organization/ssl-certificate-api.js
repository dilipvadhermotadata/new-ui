import api from '@api'
import { getEncryptedPassword } from '@/utils/password'
import { transformAdminAudit } from '@data/admin-audit'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformSslCertificateResponse,
  transformValidationResponse,
  transformApplyStatusResponse,
  transformSslCertificate,
  transformExpiryAlertsForServer,
} from '@data/ssl-certificate'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const SERVICE_GROUP = 'application_service'

export function getSslCertificateApi() {
  return api
    .get(`/ssl/certificate`, { params: { serviceGroup: SERVICE_GROUP }, notify: false })
    .then(transformSslCertificateResponse)
}

export function validateSslCertificateApi({ importFile, keyFile, intermediateFiles, password }) {
  const formData = new FormData()
  formData.append('importFile', importFile, importFile.name)
  if (keyFile) {
    formData.append('keyFile', keyFile, keyFile.name)
  }
  ;(intermediateFiles || []).forEach((file) =>
    formData.append('intermediateFiles', file, file.name)
  )
  if (password) {
    formData.append('password', getEncryptedPassword(password))
  }
  // `applyTo` is a single service group, not a list of service types — the server expands the
  // group into its services and returns them as `targets`.
  formData.append('applyTo', SERVICE_GROUP)
  // No `notify: false` here — an invalid certificate is a 200 with `valid:false` (handled
  // by the caller via the returned object), so a promise rejection only happens on a real
  // transport/server failure, which should surface the default error toast.
  return api
    .post(`/ssl/certificate/validate`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: [(data) => data],
    })
    .then(transformValidationResponse)
}

// Expired/reused token rejects with a real error (not `valid:false`) — callers must
// catch and route back to the upload step per the contract. Left un-suppressed so the
// default error toast (with the server's userMessage) surfaces to the admin.
export function applySslCertificateApi(validationToken) {
  return api.post(`/ssl/certificate/apply`, { validationToken }).then(transformApplyStatusResponse)
}

// Unknown/expired applyUuid resolves the request body to `null` (evicted after 60min) —
// pass it through untouched so pollers can detect and stop.
export function getSslCertificateApplyStatusApi(applyUuid) {
  return api
    .get(`/ssl/certificate/apply/${applyUuid}/status`, { notify: false })
    .then((data) => (data ? transformApplyStatusResponse(data) : null))
}

export function retrySslCertificateApi(serviceType) {
  return api
    .post(`/ssl/certificate/retry`, {}, { params: { serviceType } })
    .then(transformApplyStatusResponse)
}

export function updateSslCertificateAlertsApi(id, data) {
  return api
    .patch(`/ssl/certificate/${id}`, transformExpiryAlertsForServer(data), {
      message: __rootT('updated_successfully', { resource: __rootTc('expiry_alerts') }),
    })
    .then(transformSslCertificate)
}

// Reuses the generic admin-audit query (POST /configurationactivity) with a refModel filter of
// SSL_CERTIFICATE, instead of a dedicated /ssl/audit endpoint. Full range (0 -> now) since the drawer
// shows the whole SSL audit history.
export function getSslAuditApi(limit, offset) {
  return api
    .post(
      `/configurationactivity`,
      { refModel: ['ssl_certificate'], startDate: 0, endDate: Date.now() },
      { params: { size: limit || 20, offset: offset || 0 }, notify: false }
    )
    .then((data) => ({
      items: (data.objectList || []).map(transformAdminAudit),
      total: data.totalCount,
    }))
}
