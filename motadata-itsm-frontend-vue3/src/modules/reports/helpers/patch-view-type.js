import { getRootPluaralTranslator } from '@utils/get-module-translator'
import constants from '@constants'
const __rootTc = getRootPluaralTranslator()

export const patchViewTypeOptions = () => {
  return [
    { text: __rootTc('patch', 2), key: constants.PATCH_VIEW },
    { text: __rootTc('endpoints'), key: constants.ENDPOINT_VIEW },
    { text: __rootTc('deployment'), key: constants.PATCH_REMOTE_DEPLOYMENT },
  ]
}
