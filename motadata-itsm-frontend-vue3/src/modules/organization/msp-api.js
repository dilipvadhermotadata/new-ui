import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function updateMspApi(data) {
  return api.patch('/mspconfiguration', data, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('msp'),
    }),
  })
}
