import api from '@api'
import { getRootTranslator } from '@utils/get-module-translator'
import { isPortalLogin } from '@utils/auth'

const __rootT = getRootTranslator()

export function getPendingSurveyFormApi(surveyId) {
  return api.get(`${isPortalLogin() ? '/cportal' : ''}/user_survey/${surveyId}/form`, {
    notify: false,
  })
}

export function savePendingSurveyResponseApi(surveyId, data) {
  return api.post(`${isPortalLogin() ? '/cportal' : ''}/user_survey/${surveyId}/response`, data, {
    notification: {
      error: {
        message: __rootT('error'),
      },
    },
  })
}
