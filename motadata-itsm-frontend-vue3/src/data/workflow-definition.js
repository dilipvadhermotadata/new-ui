import { transformQualificationForServer, transformQualification } from './qualification'
import Constants from '@constants'

export function transformWorkflowDefinitionForServer(workflow) {
  return {
    name: workflow.name,
    type: workflow.type,
    description: workflow.description,
    tasksDetails: workflow.tasksDetails,
    ...(workflow.type === Constants.DISCOVERY
      ? {
          discoveryPatternType: workflow.discoveryPatternType,
        }
      : {}),
    ...(workflow.qualifications
      ? {
          qualifierQualification: transformQualificationForServer(workflow.qualifications),
        }
      : {}),
  }
}

export function transformWorkflowDefinition(workflow) {
  return {
    id: workflow.id,
    name: workflow.name,
    type: workflow.type,
    description: workflow.description,
    tasksDetails: workflow.tasksDetails,
    qualifications: transformQualification(workflow.qualifierQualification),
    canEdit: workflow.updatebleOob,
    discoveryPatternType: workflow.discoveryPatternType,
  }
}

export function transformWorkflowDefinitionForList(workflow) {
  return {
    name: workflow.name,
    id: workflow.id,
    description: workflow.description,
    type: workflow.type,
    enabled: !workflow.disabled,
    canDelete: workflow.deleteableOob,
    discoveryPatternType: workflow.discoveryPatternType,
    canEdit: workflow.updatebleOob,
    createdAt: workflow.createdTime,
    updatedAt: workflow.updatedTime,
  }
}
