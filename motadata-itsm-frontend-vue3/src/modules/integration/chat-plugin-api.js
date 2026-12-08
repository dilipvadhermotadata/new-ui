import api from '@/api'
import { generateId } from '@/utils/id'

export function getChatPluginListApi(limit, offset) {
  return api
    .get(`/pluginchatbots/list`, {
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

export function deleteChatPluginApi(pluginName) {
  return api.post(`/pluginchatbots/remove`, { name: pluginName })
}
