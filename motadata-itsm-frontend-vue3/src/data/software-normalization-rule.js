import { transformQualificationForServer, transformQualification } from './qualification'

import { ScheduleTypeMap, tranformFlotoScheduleForServer, transformFlotoSchedule } from './report'

import { transformActionForServer, transformAction } from './action'

export function transformSoftwareNormalizationRule(rule) {
  return {
    id: rule.id,
    name: rule.name,
    qualifications: transformQualification(rule.qualification || { groups: [], operators: [] }),
    actions: (rule.actions || []).map(transformAction),
    description: rule.description,
    enabled: !rule.disabled,
    runOnNextJob: rule.runOnNextJob,
    ruleType: rule.ruleType,
    createdBy: rule.createdById,
    createdAt: rule.createdTime,
    canDelete: rule.deleteableOob,
    canEdit: rule.updatebleOob,
  }
}

export function transformSoftwareNormalizationRuleForServer(rule) {
  return {
    name: rule.name,
    qualification: transformQualificationForServer(rule.qualifications),
    actions: (rule.actions || []).map(transformActionForServer),
    description: rule.description,
    disabled: !rule.enabled,
    runOnNextJob: rule.runOnNextJob,
    ruleType: rule.ruleType,
  }
}

export function transformSchedule(schedule) {
  return {
    id: schedule.id,
    name: schedule.name,
    enabled: !schedule.disabled,
    jobStatus: schedule.jobStatus,
    type: schedule.type,
    ...transformFlotoSchedule(schedule),
    canEdit: schedule.updatebleOob,
    canDelete: schedule.deleteableOob,
    lastRunTime: schedule.lastRunTime,
  }
}

export function transformScheduleForServer(schedule) {
  if (!ScheduleTypeMap[schedule.frequency]) {
    throw new Error(`${schedule.frequency} is not found in map`)
  }
  return {
    id: schedule.id,
    name: schedule.name,
    disabled: !schedule.enabled,
    type: schedule.type,
    flotoSchedule: tranformFlotoScheduleForServer(schedule),
  }
}
