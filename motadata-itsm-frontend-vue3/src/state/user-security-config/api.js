import api from '@api'
import { transformUserSecurity } from '@data/user-security'
import { isLoggedIn } from '@utils/auth'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

export function getUserSecurityApi() {
  return api
    .get(`${portalPublicOrAdminPrefix(!isLoggedIn())}/usersecurity`)
    .then(transformUserSecurity)
}
