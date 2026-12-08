import api from '@api'
import { encodePublicId } from '@utils/public-id-codec'

export function terminateSessionApi(id, ipAddress, sessionId) {
  return api.get(`/technician/terminate/session/${encodePublicId(id)}`, {
    params: {
      ipAddress,
      sessionId,
    },
  })
}
