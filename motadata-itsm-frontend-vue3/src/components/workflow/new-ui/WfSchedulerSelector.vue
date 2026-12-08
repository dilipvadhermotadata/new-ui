<template>
  <!-- New scheduler UI (Figma "Workflow Module Configuration"):
         Schedule Type [One Time | Recurring]
           One Time  → Start At (date + time)        via OnceInput
           Recurring → Frequency [Daily|Weekly|Monthly] → matching field input
       The inner field inputs are reused as-is so the persisted schedule shape
       (triggers[0].frequency + fields) stays backend-correct. -->
  <div class="wf-scheduler flex flex-col">
    <!-- Schedule Type -->
    <FlotoFormItem rules="required" :model-value="scheduleType" class="mb-2">
      <template #label>
        <label class="text-sm text-neutral-light mb-1 flex items-center gap-1">
          {{ t('schedule_type') }}
          <MTooltip>
            <template #trigger>
              <MIcon name="info-circle" class="ml-1 text-primary" />
            </template>
            {{ __t('choose_how_this_workflow_should_run') }}
          </MTooltip>
        </label>
      </template>
      <FlotoDropdownPicker
        v-model="scheduleType"
        as-input
        :allow-clear="false"
        :placeholder="__t('choose_how_this_workflow_should_run')"
        :options="scheduleTypeOptions"
      />
    </FlotoFormItem>

    <!-- One Time Schedule → Start At -->
    <OnceInput v-if="scheduleType === 'one_time'" v-model="config" />

    <!-- Recurring → Frequency + the matching field input -->
    <template v-else>
      <FlotoFormItem
        :label="t('frequency')"
        rules="required"
        :model-value="config.frequency"
        class="mb-2"
      >
        <FlotoDropdownPicker
          v-model="frequency"
          as-input
          :allow-clear="false"
          :placeholder="__t('select_interval')"
          :options="frequencyOptions"
        />
      </FlotoFormItem>

      <!-- Daily → Start At (date + time). Per Figma there is no separate Time
           field; the time-of-day is folded into Start At and synced back to
           recurringHour/recurringStartMinute (see the startAt setter). -->
      <FlotoFormItem
        v-if="config.frequency === 'daily'"
        :label="t('start_at', { type: '' })"
        rules="required|nonzero"
        :model-value="config.startAt"
        class="mb-2"
      >
        <FlotoDatePicker
          v-model="startAt"
          class="w-full"
          :min-date="minDate"
          :disabled-time="disabledTime"
        />
      </FlotoFormItem>

      <!-- Weekly → Day-of-week chips + Start At (date + time). -->
      <template v-else-if="config.frequency === 'weekly'">
        <FlotoFormItem
          :label="tc('days')"
          rules="required"
          :model-value="config.recurringDay"
          class="mb-2"
        >
          <WfWeekdayChips v-model="recurringDay" />
        </FlotoFormItem>
        <FlotoFormItem
          :label="t('start_at', { type: '' })"
          rules="required|nonzero"
          :model-value="config.startAt"
          class="mb-2"
        >
          <FlotoDatePicker
            v-model="startAt"
            class="w-full"
            :min-date="minDate"
            :disabled-time="disabledTime"
          />
        </FlotoFormItem>
      </template>

      <MonthlyInput v-else-if="config.frequency === 'monthly'" v-model="config" />
      <!-- Kept for backwards-compat with already-saved schedules (not in the
           Figma's primary set but supported so existing workflows still edit). -->
      <IntervalInput
        v-else-if="config.frequency === 'interval'"
        v-model="config"
        :allowed-units="['hours', 'days', 'minutes']"
        :validation="{ minutes: { min: 15 } }"
      />
      <CronInput v-else-if="config.frequency === 'cron'" v-model="config" />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import OnceInput from '@components/schedule/once-input.vue'
import MonthlyInput from '@components/schedule/monthly-input.vue'
import IntervalInput from '@components/schedule/interval-input.vue'
import CronInput from '@components/schedule/cron-input.vue'
import WfWeekdayChips from './WfWeekdayChips.vue'

defineOptions({ name: 'WfSchedulerSelector' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  // The schedule config (the trigger node's triggers[0] object).
  modelValue: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

const config = computed({
  get() {
    return props.modelValue || {}
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

// The default schedule type is One-time, which the UI derives from an absent
// frequency. But the backend needs the frequency persisted, so seed it on mount
// when missing — otherwise a periodic trigger the user never re-typed serializes
// without `frequency` and publish fails validation.
onMounted(() => {
  if (!config.value.frequency) {
    emit('update:modelValue', { ...config.value, frequency: 'once' })
  }
})

const scheduleTypeOptions = computed(() => [
  { text: __t('one_time_schedule'), key: 'one_time' },
  { text: __t('recurring'), key: 'recurring' },
])

const frequencyOptions = computed(() => [
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
  { text: t('interval'), key: 'interval' },
  { text: t('cron'), key: 'cron' },
])

// Schedule Type is derived from the persisted frequency: 'once' is the One Time
// schedule, everything else is Recurring.
const scheduleType = computed({
  get() {
    return config.value.frequency === 'once' || !config.value.frequency ? 'one_time' : 'recurring'
  },
  set(value) {
    const next = { ...config.value }
    next.frequency = value === 'one_time' ? 'once' : 'daily'
    emit('update:modelValue', next)
  },
})

const frequency = computed({
  get() {
    return config.value.frequency
  },
  set(value) {
    emit('update:modelValue', { ...config.value, frequency: value })
  },
})

// Start At is a single date + time picker (Figma). The recurring time-of-day is
// folded into it, so on change we sync recurringHour/recurringStartMinute from
// the timestamp — keeping the persisted schedule shape backend-correct without a
// separate Time field.
const startAt = computed({
  get() {
    return config.value.startAt
  },
  set(ts) {
    const next = { ...config.value, startAt: ts }
    if (ts) {
      const m = Moment(ts)
      next.recurringHour = m.hour()
      next.recurringStartMinute = m.minute()
    }
    emit('update:modelValue', next)
  },
})

// Selected days for Weekly (array of DayInput keys: 1=Mon … 6=Sat, 7=Sun).
const recurringDay = computed({
  get() {
    return config.value.recurringDay
  },
  set(value) {
    emit('update:modelValue', { ...config.value, recurringDay: value })
  },
})

const minDate = computed(() => Moment().valueOf())
const disabledTime = (date) => date < new Date()
</script>

<style lang="less" scoped src="./WfSchedulerSelector.less"></style>
