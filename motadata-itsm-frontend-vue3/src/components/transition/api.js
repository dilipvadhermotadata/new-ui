import api from '@/api'
import { transformTransition } from '@/data/audit'

export function getTransitionDataApi(moduleName, id, transitionType, data = {}) {
  return api
    .post(`/${moduleName}/${id}/transition/${transitionType}`, data, {
      notify: false,
    })
    .then((response) => {
      return {
        data: response.horizontalData,
        items: (response.transitionList || []).map(transformTransition),
        total: response.totalCount,
      }
    })
}
