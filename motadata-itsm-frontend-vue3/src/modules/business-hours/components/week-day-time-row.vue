<template>
  <tr>
    <td style="vertical-align: top">
      <MCheckbox :checked="value.enabled" @change="handleToggleRow">
        <b>{{ day }}</b>
      </MCheckbox>
    </td>
    <td style="vertical-align: top" class="border-right">
      <FromToTime :value="value" @change="handleChange($event)" />
    </td>
    <td>
      <MRow>
        <MCol v-for="breakTime in value.breakTimes || []" :key="breakTime.guid" :size="12">
          <FromToTime
            :value="breakTime"
            removable
            @change="handleUpdateBreakTimeChange(breakTime.guid, $event)"
            @remove="handleRemoveBreakTime(breakTime.guid)"
          />
        </MCol>
        <MCol :size="12" class="text-center">
          <FlotoAnchorLink @click="handleAddBreakTime">
            {{ t('add_break_time') }}
          </FlotoAnchorLink>
        </MCol>
      </MRow>
    </td>
  </tr>
</template>

<script setup>
import Moment from 'moment'
import FindIndex from 'lodash/findIndex'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import FromToTime from './from-to-time.vue'

defineOptions({ name: 'WeekDayTimeRow' })

const props = defineProps({
  value: { type: Object, required: true },
  day: { type: String, required: true },
})

const emit = defineEmits(['change'])

const { t } = useI18n()

function handleToggleRow(isEnabled) {
  const data = {
    enabled: isEnabled,
  }
  if (isEnabled && !props.value.fromTime) {
    data.fromTime = Moment('10:00 AM', 'HH:mm A', 'en').format('HH:mm A')
    data.toTime = Moment('06:00 PM', 'HH:mm A', 'en').format('HH:mm A')
  }
  if (!isEnabled) {
    data.fromTime = undefined
    data.toTime = undefined
  }
  emit('change', data)
}

function handleChange(change) {
  emit('change', { ...props.value, ...change })
}

function handleAddBreakTime() {
  emit('change', {
    ...props.value,
    breakTimes: [...(props.value.breakTimes || []), { guid: generateId() }],
  })
}

function handleUpdateBreakTimeChange(guid, change) {
  const index = FindIndex(props.value.breakTimes, { guid })
  if (index !== -1) {
    emit('change', {
      ...props.value,
      breakTimes: [
        ...props.value.breakTimes.slice(0, index),
        { ...props.value.breakTimes[index], ...change },
        ...props.value.breakTimes.slice(index + 1),
      ],
    })
  }
}

function handleRemoveBreakTime(guid) {
  emit('change', {
    ...props.value,
    breakTimes: props.value.breakTimes.filter((b) => b.guid !== guid),
  })
}
</script>

<style lang="less" scoped>
.border-right {
  border-right-width: 1px;
  border-left-width: 1px;
  border-color: var(--border-color)
}
</style>
