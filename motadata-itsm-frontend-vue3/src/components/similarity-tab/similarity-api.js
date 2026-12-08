import api from '@/api'
import { transformTicketForList } from '@/data/ticket'

export function getSimilaritiesApi(
  sourceModuleName,
  sourceId,
  targetModuleName,
  qualifications,
  limit,
  offset,
  additionalUrlParams = {}
) {
  return api
    .post(
      `/${sourceModuleName}/${targetModuleName}/similarity/${sourceId}`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...additionalUrlParams,
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList || [],
        total: data.totalCount,
      }
    })
}

export function getSimilarTicketOnCreateApi(
  moduleName,
  data,
  limit,
  offset,
  additionalUrlParams = {}
) {
  return api
    .post(`/${moduleName}/similarity`, data, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
        ...additionalUrlParams,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTicketForList),
        total: data.totalCount,
      }
    })
}
