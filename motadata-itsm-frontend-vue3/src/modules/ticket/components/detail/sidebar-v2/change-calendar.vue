<template>
  <div class="cal">
    <!-- Header: month label left, prev/next month right. Month only — the
         reference card has no year jump (verified against its live DOM). -->
    <div class="cal-head mb-3 flex items-center justify-between">
      <span class="cal-month-label">{{ monthLabel }}</span>
      <span class="cal-nav-group flex items-center gap-1">
        <MTooltip placement="top">
          <template #trigger>
            <MButton variant="transparent" :shadow="false" class="cal-nav" @click="shift(-1)">
              <MIcon name="lucide-chevron-left" size="md" />
            </MButton>
          </template>
          {{ t('previous_month') }}
        </MTooltip>
        <MTooltip placement="top">
          <template #trigger>
            <MButton variant="transparent" :shadow="false" class="cal-nav" @click="shift(1)">
              <MIcon name="lucide-chevron-right" size="md" />
            </MButton>
          </template>
          {{ t('next_month') }}
        </MTooltip>
      </span>
    </div>

    <div class="cal-weekdays mb-1 grid grid-cols-7">
      <span v-for="d in weekdayLabels" :key="d">{{ d }}</span>
    </div>

    <!-- Day cells are native buttons rather than MButton on purpose: each is a
         bare circular hit target stacking a number over a status dot, and
         MButton's own chrome (height, padding, border, shadow) would all have
         to be unstyled to get there — 42 times per month. -->
    <div class="cal-grid grid grid-cols-7 gap-y-2">
      <MTooltip
        v-for="day in monthDays"
        :key="day.key"
        placement="top"
        :disabled="!day.events.length"
      >
        <template #trigger>
          <button
            type="button"
            class="cal-day flex cursor-pointer flex-col items-center gap-0.5 border-0 bg-transparent p-0"
            @click="selectedKey = day.key"
          >
            <span
              class="cal-day-num"
              :class="{
                'is-selected': day.key === selectedKey,
                'has-events': day.events.length > 0,
                'is-today': day.isToday,
                'is-outside': !day.inMonth,
              }"
              >{{ day.date }}</span
            >
            <!-- Always rendered (transparent when empty) so day numbers stay on one
                 baseline whether or not the day carries events. -->
            <span
              class="cal-day-dot h-1.5 w-1.5 rounded-full"
              :style="{ background: day.events.length ? day.events[0].color : 'transparent' }"
            />
          </button>
        </template>
        {{ entryCountLabel(day.events.length) }}
      </MTooltip>
    </div>

    <div class="cal-selected">
      <div class="cal-selected-title">{{ selectedLabel }}</div>
      <div v-if="!selectedEvents.length" class="cal-empty">{{ emptyText }}</div>
      <div v-else class="cal-events flex flex-col gap-1.5">
        <div v-for="ev in visibleSelectedEvents" :key="ev.id" class="cal-event">
          <span
            class="cal-event-bar mt-0.5 w-1 shrink-0 self-stretch rounded-full"
            :style="{ background: ev.color }"
          />
          <div class="cal-event-body min-w-0 flex-1">
            <div class="cal-event-top flex items-center justify-between gap-2">
              <span class="cal-event-group" :style="{ color: ev.color }">{{ ev.group }}</span>
              <span class="cal-event-when">{{ ev.label }} · {{ ev.time }}</span>
            </div>
            <div class="cal-event-desc" :class="{ 'is-empty': !ev.description }">
              {{ ev.description || 'No description added' }}
            </div>
          </div>
        </div>
        <MButton
          v-if="selectedEvents.length > COLLAPSED_EVENTS"
          variant="link"
          size="sm"
          class="cal-more"
          @click="showAllEvents = !showAllEvents"
        >
          {{ moreToggleLabel }}
          <MIcon :name="showAllEvents ? 'chevron-up' : 'chevron-down'" size="xs" />
        </MButton>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, watch } from 'vue'
import moment from 'moment'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ChangeCalendar' })

const { t } = useI18n()

const props = defineProps({
  /**
   * [{ id, start (ms epoch), group, label, description, color }] — built by
   * useChangeCalendarEvents from the ticket's own schedule. This card has no
   * feed of its own.
   */
  events: { type: Array, default: () => [] },
  emptyText: { type: String, default: 'No changes scheduled' },
})

const DAY_KEY = 'YYYY-MM-DD'
const COLLAPSED_EVENTS = 2

const todayKey = moment().format(DAY_KEY)
const selectedKey = ref(todayKey)
const showAllEvents = ref(false)
// The visible month is tracked as the first day of that month, so the ± nav is
// plain month arithmetic and never lands on a non-existent day (Jan 31 → Feb).
// shallowRef: nav always reassigns, and a deep ref would proxy the moment
// instance for no benefit.
const viewMonth = shallowRef(moment().startOf('month'))

// Mon-first week, labelled through moment so it follows the active locale.
const weekdayLabels = computed(() =>
  Array.from({ length: 7 }, (_, i) =>
    moment()
      .isoWeekday(i + 1)
      .format('ddd')
  )
)

const monthLabel = computed(() => viewMonth.value.format('MMMM YYYY'))

const eventsByDay = computed(() =>
  props.events.reduce((acc, ev) => {
    if (!ev?.start) return acc
    const key = moment(ev.start).format(DAY_KEY)
    acc[key] = [...(acc[key] || []), { ...ev, time: moment(ev.start).format('LT') }]
    return acc
  }, {})
)

const monthDays = computed(() => {
  const start = viewMonth.value.clone().startOf('isoWeek')
  const month = viewMonth.value.month()
  // Six fixed weeks so the card height never jumps between months.
  return Array.from({ length: 42 }, (_, i) => {
    const d = start.clone().add(i, 'days')
    const key = d.format(DAY_KEY)
    return {
      key,
      date: d.date(),
      inMonth: d.month() === month,
      isToday: key === todayKey,
      events: eventsByDay.value[key] || [],
    }
  })
})

const selectedLabel = computed(() => moment(selectedKey.value, DAY_KEY).format('dddd, MMMM D'))
const selectedEvents = computed(() => eventsByDay.value[selectedKey.value] || [])
const visibleSelectedEvents = computed(() =>
  showAllEvents.value ? selectedEvents.value : selectedEvents.value.slice(0, COLLAPSED_EVENTS)
)

const moreToggleLabel = computed(() => {
  if (showAllEvents.value) return 'Show less'
  const hidden = selectedEvents.value.length - COLLAPSED_EVENTS
  return `View ${hidden} more schedule${hidden > 1 ? 's' : ''}`
})

watch(selectedKey, (key) => {
  // A different day must not inherit the previous day's expanded state.
  showAllEvents.value = false
  // Selecting a day outside the visible month follows it into view, so the
  // highlighted cell is never left outside the grid the user is looking at.
  const m = moment(key, DAY_KEY)
  if (!m.isSame(viewMonth.value, 'month')) viewMonth.value = m.clone().startOf('month')
})

function shift(months) {
  viewMonth.value = viewMonth.value.clone().add(months, 'months')
}

function entryCountLabel(n) {
  return `${n} schedule ${n > 1 ? 'entries' : 'entry'}`
}
</script>

<style scoped>
/* Every colour here is a theme token, never the reference's literal hex — the
   sidebar renders in both themes. */

/* Label left, nav right, 12px below — measured off the running reference. */
/* Class falls through onto MButton's own root (.ant-btn) — same node. */
.cal-nav {
  width: 28px;
  height: 28px;
  min-width: 28px;
  padding: 0;
  color: var(--neutral-regular);
}

.cal-month-label {
  font-weight: 600;
  font-size: var(--text-body);
  color: var(--detail-text);
}

.cal-weekdays span {
  text-align: center;
  padding: 4px 0;
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--neutral-regular);
}

.cal-day-num {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: var(--text-body);
  color: var(--detail-text);
  transition: background-color 0.15s;
}

.cal-day:hover .cal-day-num {
  background: var(--neutral-lightest);
}

.cal-day-num.is-outside {
  color: var(--neutral-light);
}

.cal-day-num.is-today {
  color: var(--primary);
  font-weight: 600;
}

.cal-day-num.has-events {
  /* background: var(--primary-faded-bg); */
  color: var(--primary);
  font-weight: 600;
}

.cal-day-num.is-selected,
.cal-day:hover .cal-day-num.is-selected {
  background: var(--primary);
  color: var(--primary-contrast-text, #fff);
  font-weight: 600;
}

.cal-selected {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--detail-border);
}

.cal-selected-title {
  margin-bottom: 8px;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--detail-text);
}

.cal-empty {
  padding: 4px 0;
  font-size: var(--text-sm);
  color: var(--neutral-regular);
}

.cal-event {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--detail-border);
  border-radius: 6px;
  background: var(--detail-surface);
}

/* Group name on the left (tinted with the event's own colour), the specific
   moment on the right — as the reference lays it out. */
.cal-event-group {
  font-size: var(--text-caption);
  font-weight: 600;
}

.cal-event-when {
  font-size: var(--text-caption);
  color: var(--neutral-regular);
  flex-shrink: 0;
}

.cal-event-desc {
  font-size: var(--text-sm);
  color: var(--detail-text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cal-event-desc.is-empty {
  font-style: italic;
  color: var(--neutral-regular);
}

.cal-more {
  align-self: flex-start;
  margin-top: 4px;
  padding: 0;
  height: auto;
  font-size: var(--text-body);
  font-weight: 500;
}
</style>
