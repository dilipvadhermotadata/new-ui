import api from '@api'

import { getRootTranslator } from '@utils/get-module-translator'

import { transformUserSecurity, transformUserSecurityForServer } from '@data/user-security'

const __rootT = getRootTranslator()

export function getUserSecurityApi() {
  return api.get(`/usersecurity`).then(transformUserSecurity)
}

export function updateUserSecurityApi(data) {
  return api
    .patch(`/usersecurity`, transformUserSecurityForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootT('user_security'),
      }),
    })
    .then(transformUserSecurity)
}
