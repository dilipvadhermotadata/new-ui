<template>
  <div class="transition-details flex flex-col">
    <FlotoCrudContainer
      :fetch-fn="fetchFn"
      :columns="tableColumns"
      :show-no-data="false"
      :scrollable="false"
      as-table
    >
      <template #add-controls>
        <h6 class="text-ellipsis font-semibold text-primary mb-2">
          {{ t('field_transition', { field: fieldName }) }}
        </h6>
        <div class="bordered rounded-md p-3 mb-3">
          <div class="flex items-baseline justify-between flex-wrap mb-2">
            <span class="transition-hint mr-2">
              {{ t('transition_summary_hint', { field: fieldName }) }}
            </span>
            <span class="flex items-center whitespace-no-wrap">
              <MIcon name="clock" class="text-light mr-1" />
              <span class="text-neutral">{{ tc('total') }} : {{ duration(getTotalDuration) }}</span>
            </span>
          </div>
          <TransitionBar :stack-data="barStacks" />
          <div v-if="raisedAt" class="flex items-baseline justify-between transition-axis mt-2">
            <span>{{ datetime(raisedAt, undefined, false) }} &middot; {{ t('raised') }}</span>
            <span>
              {{ datetime(timelineEnd, undefined, false) }}
              <template v-if="isTimelineEndToday">&middot; {{ tc('today') }}</template>
            </span>
          </div>
        </div>
      </template>
      <template #form>
        <span />
      </template>
      <template #rail="{ item, isFirstItem, isLastItem }">
        <td class="transition-rail">
          <span
            class="rail-line"
            :class="{ 'rail-line-first': isFirstItem, 'rail-line-last': isLastItem }"
          />
          <span
            class="rail-node"
            :style="{ background: statusColor(item.newTransitionFieldName) }"
          />
        </td>
      </template>
      <template #transition="{ item, isLastItem }">
        <td>
          <div class="flex items-center min-w-0">
            <span class="text-ellipsis font-medium">{{ item.newTransitionFieldName }}</span>
            <span v-if="isLastItem" class="current-pill">{{ t('current') }}</span>
          </div>
        </td>
      </template>
      <template #performerName="{ item }">
        <td class="text-ellipsis text-neutral">
          {{ item.performerName ? item.performerName : tc('system') }}
        </td>
      </template>
      <template #createdAt="{ item }">
        <td class="text-ellipsis text-neutral">
          {{ datetime(item.createdAt) }}
        </td>
      </template>
      <template #header-duration>
        <span class="flex items-center">
          {{ tc('duration') }}
          <MTooltip>
            <template #trigger>
              <MIcon name="info-circle" class="ml-1 text-light" />
            </template>
            {{ t('transition_duration_hint', { field: fieldName }) }}
          </MTooltip>
        </span>
      </template>
      <template #duration="{ item, isLastItem }">
        <td>
          <span class="text-ellipsis">{{ duration(item.duration) }}</span>
          <span v-if="isLastItem && isTimelineEndToday" class="duration-sub">
            {{ t('and_counting') }}
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getTransitionDataApi } from './api'
import TransitionBar from './transition-bar.vue'
import { useI18n } from '@/composables/useI18n'
import { getRandomColor } from '@utils/color'
import datetime from '@/filters/datetime'
import duration from '@/filters/duration'

// Define props
const props = defineProps({
  fieldName: {
    type: String,
    default: undefined,
  },
  moduleName: {
    type: String,
    required: true,
  },
  transitionType: {
    type: String,
    required: true,
  },
  resourceId: {
    type: Number,
    required: true,
  },
})

const transitionBarData = ref([])
const statusColors = ref({})
const raisedAt = ref(undefined)

const { t, tc } = useI18n()

// Computed properties
const tableColumns = computed(() => [
  { name: '', key: 'rail', width: '34px', resizable: false, class: 'transition-rail' },
  {
    name: `${t('field_transition', { field: props.fieldName })}`,
    key: 'transition',
  },
  { name: `${tc('user')}`, key: 'performerName' },
  { name: `${tc('date')}`, key: 'createdAt' },
  { name: `${tc('duration')}`, key: 'duration', class: 'transition-duration' },
])

const getTotalDuration = computed(() =>
  transitionBarData.value?.reduce((total, item) => total + item.totalDuration, 0)
)

const timelineEnd = computed(
  () => new Date(raisedAt.value).getTime() + (getTotalDuration.value || 0)
)

// Compared through the same formatter the axis renders with, so "today" follows the user's
// configured timezone rather than the browser's
const isTimelineEndToday = computed(
  () => datetime(timelineEnd.value, undefined, false) === datetime(Date.now(), undefined, false)
)

// Bar segments and rail dots read the same map, so a status is one colour in both
const barStacks = computed(() =>
  (transitionBarData.value || []).map((s) => ({
    ...s,
    color: statusColor(s.transitionFieldName),
  }))
)

// Methods
const statusColor = (name) => statusColors.value[name] || 'var(--neutral-light)'

const fetchFn = () => {
  return getTransitionDataApi(props.moduleName, props.resourceId, props.transitionType).then(
    (data) => {
      transitionBarData.value = data.data
      // Rolled once per fetch, not per render, so the bar and the rail cannot drift apart
      statusColors.value = (data.data || []).reduce(
        (acc, s) => ({ ...acc, [s.transitionFieldName]: getRandomColor() }),
        {}
      )
      // The rail reads top-down as a timeline, so the last row must be the current status
      const items = [...(data.items || [])].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      )
      raisedAt.value = items[0]?.createdAt
      return { ...data, items }
    }
  )
}
</script>

<style lang="less" scoped>
.transition-details {
  :deep(.item-list-table) {
    thead tr td {
      // border-collapse makes the header's own border scroll away with the body,
      // so the separator has to be painted inside the sticky cell
      border-bottom: 0;
      box-shadow: inset 0 -1px 0 var(--border-color);
      z-index: 4;
    }

    tbody tr td {
      // Rows are separated by the timeline rail, not by rules
      border-bottom: 0;
      padding-top: 0.75rem;
      padding-bottom: 0.75rem;
      vertical-align: top;
    }

    // thead carries the same column class — scoping to tbody keeps its cell sticky
    tbody .transition-rail {
      position: relative;
      // own stacking context, so the rail can never paint over the sticky header
      z-index: 0;
      padding-left: 0 !important;
      padding-right: 0 !important;
    }

    thead .transition-rail {
      padding-left: 0 !important;
      padding-right: 0 !important;
    }

    // The header cell ellipsises its label, which would clip the hint icon sitting beside it
    thead .transition-duration > div > span {
      overflow: visible;
    }
  }
}

.transition-hint {
  font-size: var(--text-sm);
  color: var(--neutral-light);
}

.transition-axis {
  font-size: var(--text-xs);
  color: var(--neutral-light);
}

.rail-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 15px;
  width: 2px;
  background: var(--neutral-lighter);
}

.rail-line-first {
  top: 1.45rem;
}

.rail-line-last {
  bottom: auto;
  height: 1.45rem;
}

.rail-line-first.rail-line-last {
  display: none;
}

.rail-node {
  position: absolute;
  top: 0.95rem;
  left: 10px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.duration-sub {
  display: block;
  margin-top: 0.125rem;
  font-size: var(--text-xs);
  color: var(--neutral-light);
}

.current-pill {
  flex: none;
  margin-left: 0.5rem;
  padding: 0 0.5rem;
  font-size: var(--text-xs);
  line-height: 1.25rem;
  color: var(--primary);
  background: var(--primary-faded-bg);
  border-radius: 10px;
}
</style>
