import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'
import Omit from 'lodash/omit'
import { transformTaskForServer, transformTask } from './task'
export const transformAutoTaskCreateForList = (task) => ({
  id: task.id,
  name: task.name,
  subject: task.subject,
  nextFireTime: task.nextFireTime,
  lastFiredTime: task.lastFiredTime,
  enabled: !task.disabled,
  ...transformFlotoSchedule(task),
})

export const transformAutoTaskCreateForServer = (task) => {
  const onlyTask = Omit(transformTaskForServer(task), [
    'notifyBeforeHours',
    'notifyBeforeHoursTimeUnit',
  ])
  return {
    ...onlyTask,
    flotoSchedule: tranformFlotoScheduleForServer(task.flotoSchedule),
    disabled: !task.enabled,
    // for task
    notifyBeforeHoursForTask: task.notifyBeforeHours,
    notifyBeforeHoursTimeUnitForTask: task.notifyBeforeHoursTimeUnit,
    // for schecdule
    notifyBefore: task.notifyBeforeForSchedule,
    notifyBeforeHoursTimeUnit: task.notifyBeforeHoursTimeUnitForSchedule,
  }
}

export const transformAutoTaskCreate = (task) => ({
  ...transformTask(task),
  flotoSchedule: transformFlotoSchedule(task),
  enabled: !task.disabled,
  // for task
  notifyBeforeHours: task.notifyBeforeHoursForTask,
  notifyBeforeHoursTimeUnit: task.notifyBeforeHoursTimeUnitForTask,
  // for schedule
  notifyBeforeForSchedule: task.notifyBefore,
  notifyBeforeHoursTimeUnitForSchedule: task.notifyBeforeHoursTimeUnit,
  ...(task.fieldValueDetails || {}),
})
