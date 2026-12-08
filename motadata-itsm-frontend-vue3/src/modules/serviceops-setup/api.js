import api from '@api'
import { getRootTranslator } from '@utils/get-module-translator'
import {
  transformProductWizard,
  transformProductWizardForServer,
  transformTechnicianInvite,
  transformTechnicianInviteForServer,
} from '@/data/serviceops-setup'

/**
 * Get product wizard setup guide details from tourguide
 * This fetches the existing wizard state if available
 */

export function getProductWizardApi() {
  return api
    .get('/tenant-setup/product-wizard', {
      notify: false,
    })
    .then((data) => transformProductWizard(data.data))
    .catch(() => transformProductWizard())
}

/**
 * Update product wizard setup guide details
 * @param {Object} wizardData - The wizard state JSON structure
 */
const __rootT = getRootTranslator()

export function updateProductWizardApi(wizardData) {
  return api.post(
    '/tenant-setup/product-wizard',
    { data: transformProductWizardForServer(wizardData) },
    {
      notify: false,
      message: __rootT('setup_progress_saved_successfully'),
    }
  )
}

/**
 * Send technician invite
 * @param {Object} inviteData
 */
export function sendTechnicianInviteApi(inviteData) {
  return api
    .post('/tenant-setup/technician-invite/send', transformTechnicianInviteForServer(inviteData), {
      notify: true,
      message: __rootT('invitation_sent_successfully'),
    })
    .then((data) => transformTechnicianInvite(data))
}

/**
 * Cancel technician invite
 * @param {Object} payload
 */
export function cancelTechnicianInviteApi(payload) {
  return api.post(
    '/tenant-setup/technician-invite/cancel',
    transformTechnicianInviteForServer(payload),
    {
      notify: false,
      message: __rootT('invitation_cancelled_successfully'),
    }
  )
}
