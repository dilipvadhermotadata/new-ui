<script setup>
import { computed, ref } from 'vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import momentTimezonePlugin from '@fullcalendar/moment-timezone'
import { useAuthComputed } from '@state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import Moment from 'moment'

defineOptions({
  name: 'FullCalendar',
})

// Props
const props = defineProps({
  events: {
    type: [Array, Object, Function],
    default: () => [],
  },
  calendarOptions: {
    type: Object,
    default: () => {},
  },
})

// Composables
const { user } = useAuthComputed()
const { t } = useI18n()

// Template refs
const fullCalendar = ref(null)

// Default options
const defaultOption = {
  eventDisplay: 'block',
  buttonText: {
    today: t('today'),
  },
  headerToolbar: {
    left: 'title',
    right: 'today prev,next',
  },
  initialView: 'dayGridMonth',
  eventTimeFormat: {
    hour: 'numeric',
    minute: '2-digit',
    meridiem: 'short',
  },
  editable: false,
  selectable: false,
  selectMirror: false,
  dayMaxEvents: false,
  weekends: true,
  // contentHeight: 650,
  stickyHeaderDates: true,
  views: {
    week: {
      dayHeaderFormat: function (data) {
        return Moment(data.date.marker).format('ddd D')
      },
      titleFormat: {
        year: 'numeric',
        month: 'long',
        day: '2-digit',
        titleRangeSeparator: '-',
      },
    },
  },
}

// Computed
const options = computed(() => {
  return {
    ...defaultOption,
    timeZone: user.value?.timezone || 'UTC',
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin, momentTimezonePlugin],
    ...props.calendarOptions,
  }
})

// Methods
const getView = () => {
  return fullCalendar.value?.getApi().view
}

const refresh = () => {
  return fullCalendar.value?.getApi().refetchEvents()
}

// Expose methods for parent components
defineExpose({
  getView,
  refresh,
})
</script>

<template>
  <div class="full-calendar-wrapper">
    <FullCalendar ref="fullCalendar" :options="options">
      <template #eventContent="arg">
        <slot name="eventContent" :event="arg">
          <b>{{ arg.timeText }}</b>
          <i>{{ arg.event.title }}</i>
        </slot>
      </template>
    </FullCalendar>
  </div>
</template>

<style>
/* FullCalendar custom styling with CSS variables for theming */
.full-calendar-wrapper {
  width: 100%;
  height: auto;
  min-height: 600px;
}

.full-calendar-wrapper .fc {
  font-family: inherit;
}

.full-calendar-wrapper .fc .fc-toolbar-title {
  font-size: 21px !important;
}

.fc .fc-popover {
  z-index: 885;
}

.fc-popover-body {
  max-height: 450px;
  overflow: auto;
}

.fc-direction-ltr .fc-daygrid-event.fc-event-start,
.fc-direction-ltr .fc-daygrid-event.fc-event-end {
  margin-left: 2px;
  box-shadow: none;
  color: var(--active-text-color);
  background-color: var(--primary-alt);
  border-color: var(--white-regular);
}

.fc-direction-ltr .fc-button-group > .fc-button:not(:first-child) {
  margin-left: 0 !important;
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
}

.fc-timegrid-more-link {
  color: var(--primary);
}

.fc-theme-standard .fc-popover-header {
  color: var(--primary);
}

.fc-theme-standard td,
.fc-theme-standard th {
  border: 1px solid var(--border-color) !important;
}

.fc-theme-standard .fc-scrollgrid {
  border: 1px solid var(--border-color) !important;
}

.fc .fc-scroller {
  background: var(--page-background-color);
}

.fc .fc-daygrid-day-top {
  flex-direction: row;
}

.fc .fc-button-primary {
  border: none !important;
  color: var(--primary-contrast-text) !important;
  background-color: var(--primary-button-bg) !important;
  font-size: 12px !important;
}

.fc .fc-button-primary:not(:disabled):active,
.fc .fc-button-primary:not(:disabled).fc-button-active {
  color: var(--primary-contrast-text) !important;
  background-color: var(--primary-alt) !important;
}

.fc .fc-button-primary:not(:disabled):active:focus,
.fc .fc-button-primary:not(:disabled).fc-button-active:focus,
.fc .fc-button-primary:focus {
  box-shadow: none !important;
}

.fc .fc-col-header-cell-cushion {
  display: inline-block;
  padding: 2px 4px;
  color: var(--primary);
  font-size: 12px !important;
}

.fc .fc-timegrid-axis {
  background: var(--page-background-color);
}

.fc .fc-scrollgrid-sync-inner {
  color: var(--page-text-color);
}

.fc .fc-timegrid-col.fc-day-today,
.fc .fc-daygrid-day.fc-day-today {
  background-color: var(--grid-header-hover-bg);
}

.fc .fc-v-event {
  background: var(--primary-alt);
}

.fc .fc-timegrid-event-harness-inset .fc-timegrid-event,
.fc .fc-timegrid-event.fc-event-mirror,
.fc .fc-timegrid-more-link {
  box-shadow: none;
}

/* Make time labels smaller */
.fc .fc-timegrid-slot-label {
  font-size: 13px !important;
}
</style>
