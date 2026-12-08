<template>
  <MRow class="px-4">
    <MCol>
      <template v-if="type === 'summary_task'">
        <FlotoFormItem
          id="subject-input"
          v-model="task.name"
          rules="required|min:1|max:100"
          auto-focus
          :label="t('subject')"
          :placeholder="t('subject')"
        />
        <template v-if="task.id">
          <MRow>
            <MCol :sm="6" :size="6">
              <FlotoFormItem
                id="duration-input"
                v-model="task.duration"
                rules="max_value|min_value:0"
                :label="`${tc('duration_days')}`"
              >
                <MInputNumber
                  id="duration-days-input"
                  v-model:value="task.duration"
                  disabled
                  type="number"
                  :precision="0"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol :sm="6" :size="6">
              <FlotoFormItem id="start-date-picker" :label="`${t('start_date')}`">
                <FlotoDatePicker v-model="(task.timeRange || {}).startTime" disabled />
              </FlotoFormItem>
            </MCol>
            <MCol :sm="6" :size="6">
              <FlotoFormItem id="end-date-picker" :label="`${t('end_date')}`">
                <FlotoDatePicker v-model="(task.timeRange || {}).endTime" disabled />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol :sm="12" :size="12">
              <FlotoFormItem
                id="completion-picker"
                v-model="task.completion"
                rules="max_value:100|min_value:0"
                :label="`${tc('completion')}`"
              >
                <SliderPicker v-model="task.completion" disabled :min="0" :max="100" />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </template>
      </template>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import SliderPicker from '@/components/numeric-slider/slider-picker.vue'

defineOptions({ name: 'ProjectTaskForm' })

const props = defineProps({
  task: { type: Object, required: true },
  resource: { type: Object, required: true },
  fromMyTask: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  type: { type: String, default: 'task' },
})

const emit = defineEmits(['change'])

const { t, tc } = useI18n()
const { taskStatus } = useStatusComputed()
const { allowUserToReopenClosedTasks } = usePreferenceComputed()

const currentTaskStatusId = ref(0)

const isDisabledUserToReopenClosedTasks = computed(() => {
  const currentTask = taskStatus.value.find((f) => f.key === currentTaskStatusId.value)
  if (
    currentTask &&
    !allowUserToReopenClosedTasks.value &&
    (currentTask.systemName || '').toLowerCase() === 'closed'
  ) {
    return true
  }
  return false
})

const resetForm = (data) => {
  emit('change', data)
}

onMounted(() => {
  currentTaskStatusId.value = props.task.statusId
})
</script>
