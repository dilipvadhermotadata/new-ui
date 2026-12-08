<template>
  <div class="cdt">
    <!-- Title + "remove all" only once there is something to title. The empty
         state is just the outlined trigger button. -->
    <DetailSection
      v-if="schedules.length"
      icon="clock"
      :title="tc('down_time')"
      :subtitle="t('change_down_times_subtitle')"
    >
      <template v-slot:actions>
        <FlotoDeleteBtn
          v-if="!disabled"
          only-icon
          :message="t('confirm_remove_item', { item: tc('down_time') })"
          @confirm="handleRemoveAll"
        >
        </FlotoDeleteBtn>
      </template>
    </DetailSection>

    <DownTimeItem
      v-for="(schedule, index) in schedules"
      :key="schedule.guid"
      v-bind="$attrs"
      :disabled="disabled"
      :schedule="schedule"
      :resource="resource"
      :count="index + 1"
      @remove="handleRemove"
      @submit="handleSubmit"
    />

    <!-- The add form reads as one more entry in the list, so it takes the same
         hairline separator the entries take. -->
    <DownTimeForm
      v-if="isAddingMode"
      v-bind="$attrs"
      :class="{ 'border-t border-[color:var(--border-color)] pt-4': schedules.length > 0 }"
      :disabled="disabled"
      :resource="resource"
      :show-header="schedules.length === 0"
      @submit="handleSubmit"
      @cancel="handleCancel"
    />
    <!-- Outlined while empty, plain link once entries exist — the reference
         switches treatment the same way. The `!` utilities are needed because
         Ant's own padding/height sit outside a cascade layer, which Tailwind's
         layered utilities lose to on their own. -->
    <MButton
      v-else-if="!disabled"
      variant="default"
      :shadow="false"
      class="mb-4"
      :class="{ 'h-auto! px-2! font-medium': schedules.length > 0 }"
      @click="handleAdd"
    >
      <MIcon :name="schedules.length ? 'plus-circle' : 'clock'" size="md" />
      {{ t('add_down_time') }}
    </MButton>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { generateId } from '@utils/id'
import DownTimeItem from './down-time-item.vue'
import DownTimeForm from './down-time-form.vue'
import DetailSection from '../detail/detail-section.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ChangeDownTimes' })

const { tc, t } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  downTimeSchedule: {
    type: Array,
    default: () => [],
  },
  resource: { type: Object, required: true },
})

const emit = defineEmits(['change'])

const isAddingMode = ref(false)
const schedules = ref(
  props.downTimeSchedule.map((i) => ({
    ...i,
    guid: generateId(),
  }))
)

watch(
  () => props.downTimeSchedule,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      schedules.value = newValue.map((i) => ({
        ...i,
        guid: generateId(),
      }))
    }
  },
  { deep: true }
)

const handleAdd = () => {
  isAddingMode.value = true
}

const handleCancel = () => {
  isAddingMode.value = false
}

const handleSubmit = (data) => {
  isAddingMode.value = false
  const index = schedules.value.map((i) => i.guid).indexOf(data.guid)
  if (index !== -1) {
    const updatedSchedules = [
      ...schedules.value.slice(0, index),
      data,
      ...schedules.value.slice(index + 1),
    ]
    emit('change', updatedSchedules)
  } else {
    emit('change', [...schedules.value, data])
  }
}

const handleRemove = (data) => {
  const filteredSchedules = schedules.value.filter((s) => s.guid !== data.guid)
  emit('change', filteredSchedules)
}

const handleRemoveAll = () => {
  isAddingMode.value = false
  emit('change', [])
}
</script>
