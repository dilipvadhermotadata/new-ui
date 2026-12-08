import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getFieldMappingApi(source, destination, additionalUrlParams = {}) {
  return api.get(`/fieldmapping/${source}/${destination}`, {
    params: {
      ...additionalUrlParams,
    },
  })
}

export function updateFieldMappingApi(data, showMessage = true) {
  return api.patch(`/fieldmapping/${data.id}`, data, {
    notify: showMessage,
    message: __rootT('updated_successfully', {
      resource: `${__rootTc('user_field_mapping')}`,
    }),
  })
}
