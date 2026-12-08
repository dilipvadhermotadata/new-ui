import api from '@api'
import {
  transformWorkflowForServer,
  transformWorkflowForList,
  transformWorkflow,
  transformWorkflowHistory,
  transformWorkFlowExecutionLog,
  transformWorkFlowExecutionLogDetail,
  tranformNotificationSupportedData,
  transformExpressionFunctions,
} from '@data/advanced-workflow'
import { transformAvailableTrigger } from '@data/workflow'
import {
  transformAvailableQualification,
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
  buildUnaryQualificationStructure,
} from '@data/qualification'
import { transformAvailableAction } from '@data/advanced-action'
import { errorNotification, successToast } from '@motadata/ui'

import { getRootTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()

export function transformSupportData(data) {
  return {
    triggers: (data.triggers || []).map(transformAvailableTrigger),
    qualifications: (data.qualifications || []).map(transformAvailableQualificationInternal),
    actions: (data.actions || []).map(transformAvailableAction),
  }
}

// internal wrapper for qualification
export function transformAvailableQualificationInternal(incomingField) {
  const { field = {} } = incomingField
  return {
    ...transformAvailableQualification(incomingField),
    // as backend send us allow time in string
    ...(field?.attributes?.allowTime === 'true'
      ? {
          inputType: 'dateTime',
        }
      : {}),
  }
}

const customNotification = ({ message = '', description = '' }) => {
  errorNotification({
    message,
    description,
    class: 'error-notification',
    duration: 10,
  })
}

export function getNotificationSupportedDataApi(model, appActionType) {
  return api.get(`${model}/${appActionType}/notification/supportedData`).then((data) => {
    return tranformNotificationSupportedData((data.actions || [])[0])
  })
}

export function getSupportDataApi(model, id) {
  return api.get(`${model}${id ? `/${id}` : ''}/workflow/supportedData`).then(transformSupportData)
}

export function getSupportedActionsDataApi(model, id, assetTypeId) {
  return api
    .get(`${model}${id ? `/${id}` : ''}/workflow/action/supportedData`, {
      params: {
        assetCiTypeId: assetTypeId,
      },
    })
    .then(({ actions }) => {
      // transformAvailableAction throws on an action type the client doesn't map yet.
      // Inside a map() that rejects the whole request, and the caller caches {} for the
      // category — blanking out every OTHER action in it too. Drop the unknown one only.
      return (actions || []).reduce((supported, action) => {
        try {
          supported.push(transformAvailableAction(action))
        } catch (e) {
          console.warn('[workflow] skipping unsupported action type', action?.type, e)
        }
        return supported
      }, [])
    })
}
export function getSupportedTriggresDataApi(model, id, assetTypeId) {
  return api
    .get(`${model}${id ? `/${id}` : ''}/workflow/trigger/supportedData`, {
      params: {
        assetCiTypeId: assetTypeId,
      },
    })
    .then(({ triggers }) => {
      return (triggers || []).map((trigger) => transformAvailableTrigger(trigger))
    })
}
export function getSupportedQualificationDataApi(model, id, params = {}) {
  return api
    .get(`${model}${id ? `/${id}` : ''}/workflow/qualification/supportedData`, {
      params,
    })
    .then(({ qualifications }) => {
      return (qualifications || []).map(transformAvailableQualificationInternal)
    })
}
export function getSupportNodeActionDataApi(model) {
  return api
    .get(`${model}/workflow/node-action/supportedData`)
    .then((data) => transformSupportedNodeActionData(data))
}

export function getSupportValueReferenceDataApi(params = {}) {
  return api
    .get('workflow/value/reference/supportedData', {
      params,
    })
    .then((data) => {
      if (data && data.models) {
        Object.keys(data.models).forEach((modelKey) => {
          const model = data.models[modelKey]
          if (model.qualifications && Array.isArray(model.qualifications)) {
            model.qualifications = model.qualifications.map((qual) => {
              const transformed = transformAvailableQualificationInternal(qual)
              if (qual.referenceTo) {
                transformed.referenceTo = qual.referenceTo
              }
              return transformed
            })
          }
        })
      }
      return data
    })
}

export function createWorkflowApi(moduleName, workflow) {
  return api.post(
    `${moduleName}${workflow.parentId ? `/${workflow.parentId}` : ''}/workflow`,
    transformWorkflowForServer(workflow),
    {
      message: __rootT('created_successfully', {
        resource: __rootT('workflow'),
      }),
    }
  )
}

export function getWorkflowApi(moduleName, id) {
  return api.get(`${moduleName}/workflow/${id}`).then((data) => transformWorkflow(data))
}

export function getWorkflowExecutionLogApi(refModel, uuid, filters, limit, offset, sort) {
  return api
    .get(`/${refModel}/workflow-instance/by-uuid/${uuid}`, {
      params: {
        offset: offset || 0,
        size: limit || 1000,
        ...(sort ? { sort_by: sort } : {}),
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformWorkFlowExecutionLog),
        total: data.totalCount,
      }
    })
}

export function getWorkflowExecutionLogSearchbyQualApi(
  refModel,
  searchCriterias,
  limit,
  offset,
  sort
) {
  const qualDetails = [...((searchCriterias || {}).quals || [])]

  return api
    .post(
      `/${refModel}/workflow-instance/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit || 1000,
          ...(sort ? { sort_by: sort } : {}),
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformWorkFlowExecutionLog),
        total: data.totalCount,
      }
    })
}

export function getWorkflowExecutionLogById(refModel, id) {
  return api.get(`/${refModel}/workflow-instance/${id}`).then((data) => {
    return transformWorkFlowExecutionLog(data)
  })
}

export function getWorkflowExecutionLogDetailApi(filters) {
  return api
    .post(
      '/nodeexecutionhistory/search/byqual?size=1000',
      {
        qualDetails: buildQualifications(filters),
      },
      {
        params: {
          sort_by: '-endTime',
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformWorkFlowExecutionLogDetail),
      }
    })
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

  if (qualificationFactors.id) {
    quals.push(
      buildRelationalQualificationStructure(
        'workflowInstanceId',
        'equal',
        Number(qualificationFactors.id),
        'long',
        'db'
      )
    )
  }

  if (qualificationFactors.onlyParentNode) {
    quals.push(buildUnaryQualificationStructure('parentNodeId', 'is_null', 'db'))
  }

  if (qualificationFactors.quals && Array.isArray(qualificationFactors.quals)) {
    quals.push(...qualificationFactors.quals)
  }

  return buildFlatQualificationStructure(quals)
}

export function getWorkflowsApi(qualificationFactors, limit, offset) {
  return api
    .post(
      `/${qualificationFactors.moduleName}${
        qualificationFactors.parentId ? `/${qualificationFactors.parentId}` : ''
      }/workflow/search/byqual`,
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
        items: (data.objectList || []).map(transformWorkflowForList),
        total: data.totalCount,
      }
    })
}

export function updateWorkflowApi(moduleName, data) {
  return api.patch(`${moduleName}/workflow/${data.id}`, transformWorkflowForServer(data), {
    message: __rootT('saved_successfully', {
      resource: __rootT('workflow'),
    }),
  })
}

export function publishWorkflowApi(moduleName, data) {
  return api
    .patch(`${moduleName}/workflow/${data.id}`, transformWorkflowForServer(data), {
      notify: false,
    })
    .then((res) => {
      successToast(
        __rootT('saved_successfully', {
          resource: __rootT('workflow'),
        })
      )
      return res
    })
    .catch((e) => {
      customNotification({
        message: __rootT('error'),
        description: ((e.response || {}).data || {}).userMessage,
      })
      return Promise.reject(e)
    })
}

export function bulkUpdateWorkflowApi(moduleName, items) {
  const payload = {}
  items.forEach((i) => {
    payload[i.id] = { objOrder: i.order }
  })
  return api.patch(`${moduleName}/workflow/bulk/update`, payload, {
    message: __rootT('saved_successfully', {
      resource: __rootT('workflow'),
    }),
  })
}

export function toggleEnableApi(moduleName, id, data) {
  return api
    .patch(`${moduleName}/workflow/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootT('workflow'),
      }),
    })
    .then((data) => transformWorkflowForList(data))
}

export function deleteWorkflowApi(moduleName, id) {
  return api.delete(`${moduleName}/workflow/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootT('workflow'),
    }),
  })
}

export function getCrossModuleSupportActionsApi(model, id, crossModuleActionType) {
  return api
    .get(`${model}${id ? `/${id}` : ''}/crossmodule/workflow/actions/${crossModuleActionType}`)
    .then((data) => {
      return {
        actions: (data || []).map((i) =>
          transformAvailableAction({ ...i, crossModuleAction: true })
        ),
      }
    })
}

/**
 * Transforms supported node action API data into a UI-friendly structure for node picker drawer.
 */
export function transformSupportedNodeActionData(apiData) {
  if (!apiData || typeof apiData !== 'object') return []
  const { actions = {}, flows: rawFlows = {} } = apiData

  // Loop is a client-side flow the server does not advertise. Build a copy rather
  // than writing it back into the caller's response object.
  const flows = { ...rawFlows, loop: ['loop'] }

  const categoryMeta = {
    request: { label: 'request', icon: 'ticket-alt', moduleName: 'request' },
    problem: { label: 'problem', icon: 'problem', moduleName: 'problem' },
    change: { label: 'change', icon: 'change', moduleName: 'change' },
    release: { label: 'release', icon: 'box-full', moduleName: 'release' },
    asset_hardware: {
      label: 'asset_hardware',
      icon: 'hardware-asset',
      moduleName: 'asset_hardware',
    },
    asset_software: {
      label: 'asset_software',
      icon: 'software-asset',
      moduleName: 'asset_software',
    },
    asset_non_it: {
      label: 'asset_non_it',
      icon: 'non-it-asset',
      moduleName: 'asset_non_it',
    },
    asset_movement: {
      label: 'asset_movement',
      icon: 'box-full',
      moduleName: 'asset_movement',
    },
    task: { label: 'task', icon: 'tasks', moduleName: 'task' },
    cmdb: { label: 'cmdb', icon: 'ci', moduleName: 'cmdb' },
    plugin: { label: 'plugin', icon: 'plug', moduleName: '{moduleName}' },
    notification: {
      label: 'notification',
      icon: 'bell',
      moduleName: '{moduleName}',
    },
    remote_deployment: {
      label: 'remote_deployment',
      icon: 'cube',
      moduleName: '{moduleName}',
    },
    approval: {
      label: 'approval',
      icon: 'my-approval',
      moduleName: '{moduleName}',
    },
    announcement: {
      label: 'announcement',
      icon: 'announcement',
      moduleName: '{moduleName}',
    },
    user: { label: 'user', icon: 'user', moduleName: 'user' },
    http_request: {
      label: 'http_request',
      icon: 'http_request',
      moduleName: '{moduleName}',
    },
    app_action: {
      label: 'app_action',
      icon: 'app',
      moduleName: '{moduleName}',
    },
    if_else: {
      label: 'if_else',
      icon: 'if_else',
      moduleName: '{moduleName}',
    },
    branch: {
      label: 'branch',
      icon: 'branch',
      moduleName: '{moduleName}',
    },
    merge: {
      label: 'merge',
      icon: 'merge',
      moduleName: '{moduleName}',
    },
    wait_node: {
      label: 'wait_node',
      icon: 'wait_for',
      moduleName: '{moduleName}',
    },
    loop: {
      label: 'loop',
      icon: 'loop',
      moduleName: '{moduleName}',
    },
  }

  function buildCategory(key, actionsArr, type) {
    const meta = categoryMeta[key] || { label: key, icon: 'question' }
    return {
      key,
      label: meta.label,
      icon: meta.icon,
      actions: actionsArr || [],
      moduleName: meta.moduleName,
      type,
    }
  }

  const actionCategoryKeys = Object.keys(actions)
  const actionsTab = {
    key: 'actions',
    label: 'actions',
    icon: 'action',
    categories: actionCategoryKeys.map((key) => buildCategory(key, actions[key], 'actions')),
  }

  const flowsKeys = Object.keys(flows)
  const flowsTab = {
    key: 'flows',
    label: 'flows',
    icon: 'flow-node',
    categories: flowsKeys.map((key) => buildCategory(key, flows[key], 'flows')),
  }

  const allCategoryKeys = [...Object.keys(flows), ...Object.keys(actions)]
  function getTypeForKey(key) {
    return flowsKeys.includes(key) ? 'flows' : 'actions'
  }
  const allTab = {
    key: 'all',
    label: 'all',
    categories: allCategoryKeys.map((key) =>
      buildCategory(key, flows[key] || actions[key], getTypeForKey(key))
    ),
  }

  return [allTab, flowsTab, actionsTab]
}

export function getWorkflowHistoryByUuidApi(moduleName, uuid, limit, offset) {
  return api
    .get(`/${moduleName}/workflow-history-list/by-uuid/${uuid}`, {
      params: {
        offset: offset || 0,
        size: limit || 1000,
      },
      notify: false,
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformWorkflowHistory),
        total: data.totalCount,
      }
    })
}

export function getWorkflowVersionByUuidAndVersionApi(moduleName, uuid, version) {
  return api.get(`/${moduleName}/workflow-history/${uuid}/${version}`).then((data) => {
    return transformWorkflow(data)
  })
}

export function restoreWorkflowVersionApi(data, version) {
  return api
    .patch(
      `${data.moduleName}/workflow-history/restore/${data.uuid}/${version}`,
      {},
      {
        message: __rootT('restored_successfully', {
          resource: __rootT('workflow'),
        }),
      }
    )
    .then((data) => {
      return transformWorkflow(data)
    })
}

export function deleteWorkflowVersionApi(moduleName, uuid, version) {
  return api.delete(`/${moduleName}/workflow-history/delete/${uuid}/${version}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootT('workflow_version'),
    }),
  })
}

export function getExpressionFunctionsApi() {
  return api
    .get('workflow/expression/supported-data', {
      notify: false,
    })
    .then(transformExpressionFunctions)
}

// Parses without running. Resolves to `{ valid: true, returnType }` or
// `{ valid: false, code, params, position: { from, to } }`.
export function validateExpressionApi(expression, outputType) {
  return api.post(
    'workflow/expression/validate',
    { expression, outputType },
    {
      notify: false,
    }
  )
}

export function testExpressionApi(expression, variables) {
  return api.post(
    'workflow/test/expression',
    {
      expression,
      variables,
    },
    {
      notify: false,
    }
  )
}
