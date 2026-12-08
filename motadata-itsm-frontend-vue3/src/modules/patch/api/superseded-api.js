import api from '@api'

export function transformSuperseded(data) {
  return {
    uuid: data.uuid,
    kbId: data.kbId,
    title: data.title,
    releaseDate: data.releaseDate,
    category: data.category,
    severity: data.severity,
    supersedesString: data.supersedesString,
    isExpanded: false,
  }
}

export function getSupersededApi(uuid) {
  return api.get(`/patch/superseded/${uuid}`).then((data) => {
    return {
      items: (data || []).map(transformSuperseded),
    }
  })
}

export function getSupersededByApi(uuid) {
  return api.get(`/patch/supersededBy/${uuid}`).then((data) => {
    return {
      items: (data || []).map(transformSuperseded),
    }
  })
}
