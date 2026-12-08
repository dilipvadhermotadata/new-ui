import api from '@/api'
import GroupBy from 'lodash/groupBy'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import { transformAgentBuild } from '@/data/agent-build'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAgentBuildApi(filter, limit, offset) {
  return api
    .post(
      `/agentbuild/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      const list = (data.objectList || []).map(transformAgentBuild) || []
      const groupByData = GroupBy(list, 'groupByKey')
      const items = []
      Object.keys(groupByData).map((key, index) => {
        const buildDetails = GroupBy(groupByData[key], 'agentType')
        items.push({
          id: key,
          platform: key.split('$#$')[0],
          arch: key.split('$#$')[1],
          groupByKey: key,
          ...buildDetails,
        })
      })
      return {
        items: items,
        total: items.length,
      }
    })
}

export function updateAgentBuildApi(data) {
  return api
    .patch(
      `/agentbuild/${data.platform}/${data.arch}/${data.agentType}`,
      {
        agentBuildAttachment: data.files,
      },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('agent_installation'),
        }),
      }
    )
    .then(transformAgentBuild)
}
