import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import { generateId } from '@/utils/id'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()
// const __mtc = getModuleTranslator(moduleConfig.translationKey)

export function getReportPluginListApi(limit, offset) {
  return api
    .get(`/analytics/pluginreports/list`, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
      notify: false,
    })
    .then((data) => {
      return {
        items: (data || []).map((item) => ({ name: item, id: generateId() })),
        total: (data || []).length,
      }
    })
}

export function deleteReportPluginApi(pluginName) {
  return api.post(
    `/analytics/pluginreports/remove`,
    { name: pluginName },
    {
      message: __rootT('deleted_successfully', {
        resource: __rootTc('plugin'),
      }),
    }
  )
}
