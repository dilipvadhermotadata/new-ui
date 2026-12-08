import { tranformFlotoScheduleForServer, transformFlotoSchedule } from '@data/report'
import { transformTicketForServer, transformTicketForDetail } from './ticket'
export const transformAutoTicketCreateForList = (ticket) => ({
  id: ticket.id,
  name: ticket.name,
  subject: ticket.subject,
  categoryId: ticket.categoryId,
  nextFireTime: ticket.nextFireTime,
  lastFiredTime: ticket.lastFiredTime,
  enabled: !ticket.disabled,
  ...transformFlotoSchedule(ticket),
})

export const transformAutoTicketCreateForServer = (ticket) => {
  return {
    ...transformTicketForServer(ticket),
    flotoSchedule: tranformFlotoScheduleForServer(ticket.flotoSchedule),
    disabled: !ticket.enabled,
    notifyBefore: ticket.notifyBefore,
    notifyBeforeHoursTimeUnit: ticket.notifyBeforeHoursTimeUnit,
  }
}

export const transformAutoTicketCreate = (ticket) => ({
  ...transformTicketForDetail(ticket),
  flotoSchedule: transformFlotoSchedule(ticket),
  enabled: !ticket.disabled,
  notifyBefore: ticket.notifyBefore,
  notifyBeforeHoursTimeUnit: ticket.notifyBeforeHoursTimeUnit,
  ...(ticket.fieldValueDetails || {}),
})
