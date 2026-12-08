<template>
 <FullCalendar v-if="isChangeTypeLoaded" :calendar-options="calendarOptions">
    <template v-slot:eventContent="{ event: info }">
      <MTooltip :overlay-style="{ maxWidth: '800px' }">
        <template v-slot:trigger>
          <div class="md-text-base text-ellipsis">
            <b>{{ info.timeText }}</b>
            <a class="!text-white hover:text-white" :href="hrefLink(info)" target="_blank">
              <span class="ml-2">{{ info.event.title }}</span>
            </a>
          </div>
        </template>
        <div class="change-tooltip">
          <div>
            <a class="!text-white hover:text-white" :href="hrefLink(info)" target="_blank">
              <b>{{ info.event.title }}</b>
            </a>
            <MDivider class="my-1" />
            <div class="info-content">
              <div class="mr-2">{{ tc('schedule') }}:</div>
              <div>
                {{ formatDateTime(info.event.extendedProps.startDate) }} -
                {{ formatDateTime(info.event.extendedProps.endDate) }}
              </div>
            </div>
            <div v-if="info.event.extendedProps.changeTypeId" class="info-content">
              <div class="mr-2">{{ t('change_type') }}:</div>
              <div>
                {{
                  (
                    changeTypeOptions.find((t) => t.id === info.event.extendedProps.changeTypeId) ||
                    {}
                  ).text
                }}
              </div>
            </div>
            <div class="info-content">
              <div class="mr-2">{{ tc('requester') }}:</div>
              <div>
                {{ info.event.extendedProps.requesterData.name }}
              </div>
            </div>
            <div class="info-content">
              <div class="mr-2">{{ tc('created_time') }}:</div>
              <div>
                {{ formatDateTime(info.event.extendedProps.createdAt) }} ({{
                  timeago(info.event.extendedProps.createdAt)
                }})
              </div>
            </div>
          </div>
        </div>
      </MTooltip>
    </template>
  </FullCalendar>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import FullCalendar from '@/components/full-calendar/full-calendar.vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useChangeTypeComputed, useChangeTypeMethods } from '@/state/change-type/helpers'
import { initialEventAdapter } from '@/components/full-calendar/event-utils'
import { formatDateTime } from '@/utils/date'
import timeago from '@/filters/timeago'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import moduleManager from '@/modules'

defineOptions({
  name: 'ChangeCalendarView',
})

// Props
const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  moduleName: {
    type: String,
    default: constants.CHANGE,
  },
  initialDate: {
    type: [String, Number],
    default: undefined,
  },
})

// Composables
const router = useRouter()
const { t, tc } = useI18n()
const { isPortalLogin } = useAuthComputed()
const { changeTypeOptions, isChangeTypeLoaded, changeTypeColorsMap } = useChangeTypeComputed()
const { fetchChangeTypes } = useChangeTypeMethods()

// Computed
const calendarOptions = computed(() => {
  return {
    initialEvents: initialEvents.value,
    initialDate: props.initialDate,
  }
})

const initialEvents = computed(() => {
  const items = props.items.map((i) => ({
    ...i,
    backgroundColor: changeTypeColorsMap.value[i.changeTypeId] || '',
  }))
  return initialEventAdapter(items)
})

// Methods
const hrefLink = (info) => {
  const link = moduleManager.getModuleRoute('ticket', 'view', {
    params: {
      id: info.event.extendedProps.id,
      ticketType: props.moduleName,
    },
  })
  return router.resolve(link).href
}

// Lifecycle
onMounted(() => {
  if (!isChangeTypeLoaded.value) {
    fetchChangeTypes()
  }
})
</script>

<style lang="less" scoped>
.change-tooltip {
  max-height: 400px;
  overflow-y: auto;
  word-break: break-all;

  .info-content {
    display: flex;
    font-size: var(--text-sm) !important;
  }
}
</style>
