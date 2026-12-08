import api from '@api'
import { transformPendingSurvey } from '@data/user-survey'
import { isPortalLogin } from '@utils/auth'

export function getPendingSurveysApi(limit, offset) {
  return api
    .post(
      `${isPortalLogin() ? '/cportal' : ''}/user_survey/pending/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 50 : limit,
        },
        notify: false,
      }
    )
    .then((data) => ({
      items: (data.objectList || []).map(transformPendingSurvey),
      total: data.totalCount || 0,
    }))
}
