import Moment from 'moment'
import Capitalize from 'lodash/capitalize'
function transformWeekDayTimes(weekDayTimes) {
  return weekDayTimes.map((weekTime) => {
    const fromTime = Moment(`${weekTime.startHour}:${weekTime.startMin}`, 'k:m').format('hh:mm A')
    const toTime = Moment(`${weekTime.endHour}:${weekTime.endMin}`, 'k:m').format('hh:mm A')
    return {
      id: weekTime.id,
      enabled: true,
      fromTime,
      toTime,
      day: Capitalize(weekTime.dayOfWeek),
    }
  })
}

function transformWeekDayTimesForServer(weekDayTimes) {
  const enabledWeekTimes = weekDayTimes.filter((w) => w.enabled)
  return enabledWeekTimes.map((weekTime) => {
    const startTime = Moment(weekTime.fromTime, 'hh:mm A').locale('en')
    const startHour = parseInt(startTime.format('HH'), 10)
    const startMin = parseInt(startTime.format('mm'), 10)
    const endTime = Moment(weekTime.toTime, 'hh:mm A').locale('en')
    const endHour = parseInt(endTime.format('HH'), 10)
    const endMin = parseInt(endTime.format('mm'), 10)
    const o = {
      ...(weekTime.id ? { id: weekTime.id } : {}),
      startHour,
      startMin,
      endHour,
      endMin,
      dayOfWeek: weekTime.day.toUpperCase(),
    }
    return o
  })
}

export function transformProjectConfigForServer(projectConfig) {
  return {
    weekHoursList: transformWeekDayTimesForServer(projectConfig.weekDayTimes || []),
  }
}

export function transformProjectConfig(projectConfig) {
  return {
    id: projectConfig.id,
    weekDayTimes: transformWeekDayTimes(projectConfig.weekHoursList || []),
    canEdit: projectConfig.updatebleOob,
  }
}
