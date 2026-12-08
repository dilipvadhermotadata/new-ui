import api from '@/api'

export function getConfigurableKeywordsApi(moduleName, additionalParams = {}) {
  return api
    .get(`${moduleName}/configurable/keywords`, {
      params: { ...additionalParams },
    })
    .then((data) => {
      return data.keywords
    })
}

export function getKeywordColumnsApi(selectedKeyword) {
  const payload = {
    keyword: selectedKeyword,
  }
  return api.post('/configurable/keyword/details', payload).then((data) => {
    const transformedData = {}
    Object.keys(data).forEach((key) => {
      transformedData[key] = data[key].map(transformAvailableColumn)
    })
    return transformedData
  })
}
export function transformAvailableColumn(c) {
  return {
    text: c.displayName,
    key: c.keyword,
    fieldType: c.fieldType,
    groupBy: c.groupBy,
    groupName: c.groupName,
    model: c.model,
  }
}
