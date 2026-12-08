import api from '@api'
import { transformAgentNomination } from '@data/agent-nomination'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAgentNominationApi(limit, offset) {
  return api
    .post(`/agent/nomination/search/byqual`, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
      notify: false,
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAgentNomination) || [],
        total: data.totalCount,
      }
    })
}

export function getAgentsApi(type) {
  return api
    .get('/agent/nomination/supported/computer', {
      params: {
        ...(type ? { type } : {}),
      },
    })
    .then((data) => {
      let agentData = []
      agentData = Object.keys(data.supportedAgents || {}).map((key) => {
        return {
          text: data.supportedAgents[key],
          key: +key,
        }
      })
      return agentData
    })
}

export function updateAgentNominationApi(data) {
  return api
    .patch(
      `/agent/nomination/${data.id}`,
      { endpointId: data.endpointId },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('agent_nomination'),
        }),
      }
    )
    .then(transformAgentNomination)
}
