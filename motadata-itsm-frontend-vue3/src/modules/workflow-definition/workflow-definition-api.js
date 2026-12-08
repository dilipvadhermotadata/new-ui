import api from '@/api'
import {
  transformWorkflowDefinitionForServer,
  transformWorkflowDefinitionForList,
  transformWorkflowDefinition,
} from '@/data/workflow-definition'

import { getRootTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

const __rootT = getRootTranslator()

export function createWorkflowDefinitionApi(workflow) {
  return api.post('/workflow-definition', transformWorkflowDefinitionForServer(workflow), {
    message: __rootT('created_successfully', {
      resource: __rootT('discovery_pattern'),
    }),
  })
}

export function getWorkflowDefinitionApi(id) {
  return api.get(`/workflow-definition/${id}`).then((data) => transformWorkflowDefinition(data))
}

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(
      buildRelationalQualificationStructure(
        'name',
        'contains',
        qualificationFactors.name,
        'string',
        'db'
      )
    )
  }
  if (qualificationFactors.filterType) {
    quals.push(
      buildRelationalQualificationStructure(
        'disabled',
        'equal',
        qualificationFactors.filterType !== 'enabled',
        'boolean',
        'db'
      )
    )
  }
  if (qualificationFactors.type) {
    quals.push(
      buildRelationalQualificationStructure(
        'type',
        'equal',
        qualificationFactors.type,
        'enum',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getWorkflowDefinitionsApi(qualificationFactors, limit, offset) {
  return api
    .post(
      `/workflow-definition/search/byqual`,
      { qualDetails: buildQualifications(qualificationFactors) },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformWorkflowDefinitionForList),
        total: data.totalCount,
      }
    })
}

export function updateWorkflowDefinitionApi(data) {
  return api.patch(`/workflow-definition/${data.id}`, transformWorkflowDefinitionForServer(data), {
    message: __rootT('saved_successfully', {
      resource: __rootT('discovery_pattern'),
    }),
  })
}

export function bulkUpdateWorkflowDefinitionApi(items) {
  const payload = {}
  items.forEach((i) => {
    payload[i.id] = { objOrder: i.order }
  })
  return api.patch(`/workflow-definition/bulk/update`, payload, {
    message: __rootT('saved_successfully', {
      resource: __rootT('discovery_pattern'),
    }),
  })
}

export function toggleEnableApi(id, data) {
  return api
    .patch(`/workflow-definition/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootT('discovery_pattern'),
      }),
    })
    .then((data) => transformWorkflowDefinitionForList(data))
}

export function deleteWorkflowDefinitionApi(id) {
  return api.delete(`/workflow-definition/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootT('discovery_pattern'),
    }),
  })
}
