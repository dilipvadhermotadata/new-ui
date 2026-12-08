import { computed, unref } from 'vue'
import { useTicketWork } from './useTicketWork'
import constants from '@/constants'

// Group colours are tokens, not literal hex: the card renders in both themes.
// They stay per-group — they are how a rollout marker is told from a downtime
// marker at a glance. The schedule group carries the brand --primary rather than
// the reference's blue, matching the rest of the new detail UI.
const SCHEDULE_COLOR = 'var(--primary)'
const PLANNED_ROLLOUT_COLOR = 'var(--secondary-green)'
const DOWN_TIME_COLOR = 'var(--secondary-red)'

// Work units are rich text ({ text: '<p>…</p>' }); the calendar shows a
// two-line plain-text preview, so tags and entities are stripped here rather
// than rendered.
function plainText(workUnit) {
  const html = workUnit?.text
  if (!html) return ''
  const el = document.createElement('div')
  el.innerHTML = html
  return (el.textContent || '').replace(/\s+/g, ' ').trim()
}

/**
 * Derives the Change/Release Calendar's events from the ticket itself — there is
 * no calendar feed behind this card. Three groups: the change/release schedule,
 * the planned rollout window, and every down-time window.
 *
 * @param {import('vue').Ref<object>|object} resource ticket
 * @param {import('vue').Ref<string>|string} moduleName 'change' | 'release'
 * @param {{enabled?: () => boolean}} [options] which modules actually surface a
 *   calendar is the caller's policy, not this composable's — pass `enabled` to
 *   narrow it and skip the work fetch entirely.
 */
export function useChangeCalendarEvents(resource, moduleName, options = {}) {
  const {
    enabled = () => {
      const m = unref(moduleName)
      return m === constants.CHANGE || m === constants.RELEASE
    },
  } = options

  const { work } = useTicketWork(
    moduleName,
    computed(() => unref(resource)?.id),
    { enabled }
  )

  const scheduleGroup = computed(() =>
    unref(moduleName) === constants.RELEASE ? 'Release Schedule' : 'Change Schedule'
  )

  const title = computed(() =>
    unref(moduleName) === constants.RELEASE ? 'Release Calendar' : 'Change Calendar'
  )

  const events = computed(() => {
    const r = unref(resource) || {}
    const idPrefix = r.id ?? 'chg'
    const impact = plainText(work.value.impact)
    const rollout = plainText(work.value.rolloutPlan)

    const defs = [
      [r.startDate, 'cs-s', scheduleGroup.value, 'Scheduled start', impact, SCHEDULE_COLOR],
      [r.endDate, 'cs-e', scheduleGroup.value, 'Scheduled end', impact, SCHEDULE_COLOR],
      [
        r.rollOutDateStartTime,
        'pr-s',
        'Planned Rollout',
        'Rollout start',
        rollout,
        PLANNED_ROLLOUT_COLOR,
      ],
      [
        r.rollOutDateEndTime,
        'pr-e',
        'Planned Rollout',
        'Rollout end',
        rollout,
        PLANNED_ROLLOUT_COLOR,
      ],
      // Actual Rollout is deliberately absent: the field pair does not exist on
      // the ticket (src/data/ticket.js maps neither, and the Planning tab has no
      // inputs for it), so the group could only ever render empty. It comes back
      // with that feature, not before it.
    ]

    // One event per end of every down-time window, as the reference does — a
    // window that spans days must mark both the day it starts and the day it
    // ends. Keyed by index: the list component's `guid` is local to it and never
    // reaches the resource.
    ;(r.downTimeSchedule || []).forEach((entry, index) => {
      // Down-time descriptions are a plain textarea, not a rich-text work unit,
      // so they skip plainText()'s HTML strip.
      const description = (entry?.description || '').trim()
      defs.push(
        [entry?.startTime, `dt-${index}-s`, 'Down Time', 'Downtime start', description, DOWN_TIME_COLOR], // prettier-ignore
        [entry?.endTime, `dt-${index}-e`, 'Down Time', 'Downtime end', description, DOWN_TIME_COLOR] // prettier-ignore
      )
    })

    return defs
      .filter(([start]) => Boolean(start))
      .map(([start, suffix, group, label, description, color]) => ({
        id: `${idPrefix}-${suffix}`,
        // Signed epochs appear elsewhere on the ticket (a negative dueBy means a
        // stopped SLA counter), so normalise before the calendar buckets by day.
        start: Math.abs(start),
        group,
        label,
        description,
        color,
      }))
  })

  return { events, title, work }
}
