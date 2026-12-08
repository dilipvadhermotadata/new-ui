<template>
  <MModal
    :visible="open"
    @cancel="close"
    :width="MODAL_WIDTH"
    centered
    closable
    class="website-crawling-schedule-modal"
    overlayClassName="collapse-modal"
  >
    <template #title>
      <h5 class="mb-0">{{ t('domain_sync_schedule') }}</h5>
      <div class="text-neutral-light font-normal text-sm">
        {{ t('configure_sync_schedule_desc') }}
      </div>
    </template>

    <FlotoForm ref="formRef" @submit.prevent>
      <FlotoFormItem
        :label="t('frequency')"
        rules="required"
        v-model="localSchedule.frequency"
        class="w-full"
      >
        <FlotoDropdownPicker
          v-model="localSchedule.frequency"
          :options="frequencyOptions"
          as-input
          class="w-full"
        />
      </FlotoFormItem>

      <OnceInput
        v-if="localSchedule.frequency === 'once'"
        :model-value="localSchedule"
        @update:model-value="updateSchedule"
      />

      <DailyInput
        v-if="localSchedule.frequency === 'daily'"
        :model-value="localSchedule"
        @update:model-value="updateSchedule"
      />

      <MonthlyInput
        v-if="localSchedule.frequency === 'monthly'"
        :model-value="localSchedule"
        @update:model-value="updateSchedule"
      />

      <div
        class="bg-neutral-lightest border border-neutral-lighter rounded p-3 flex items-center gap-3 mt-4"
      >
        <MIcon name="calendar" size="lg" class="text-neutral-light" />
        <div>
          <div class="font-semibold text-sm">
            {{ t('schedule_preview') }}
          </div>
          <div class="text-neutral-light text-sm">{{ previewText }}</div>
        </div>
      </div>
      <template #submit><span></span></template>
    </FlotoForm>

    <template #footer>
      <div class="flex items-center justify-between w-full">
        <div>
          <FlotoDeleteBtn
            v-if="localSchedule.id"
            :message="t('confirm_delete_resource', { resource: t('schedule') })"
            @confirm="handleDelete"
            only-icon
            show-tooltip
          />
        </div>
        <div class="flex gap-2">
          <MButton @click="close">{{ t('cancel') }}</MButton>
          <MButton type="primary" :loading="processing" @click="save">{{
            localSchedule.id ? t('update') : t('save')
          }}</MButton>
        </div>
      </div>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { message } from 'ant-design-vue'
import Moment from 'moment'
import DailyInput from '@/components/schedule/daily-input.vue'
import MonthlyInput from '@/components/schedule/monthly-input.vue'
import OnceInput from '@/components/schedule/once-input.vue'
import {
  createAiKnowledgeScheduleApi,
  updateAiKnowledgeScheduleApi,
  deleteAiKnowledgeScheduleApi,
} from '@/modules/ai-management/ai-management-api'
import { tranformFlotoScheduleForServer } from '@/data/report'

const { t, tc } = useI18n()

// Constants
const MODAL_WIDTH = '500px'
const DEFAULT_FREQUENCY = 'once'
const DEFAULT_RECURRING_HOUR = 23
const DATE_FORMAT = 'MMM DD, YYYY hh:mm A'
const TIME_FORMAT = 'hh:mm A'

const FREQUENCY_TYPES = {
  ONCE: 'once',
  DAILY: 'daily',
  MONTHLY: 'monthly',
}

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  aiKnowledgeId: {
    type: Number,
    required: false,
    default: null,
  },
  refreshList: {
    type: Function,
    required: false,
    default: null,
  },
})

const emit = defineEmits(['update:open', 'update:modelValue', 'save'])

const formRef = ref(null)
const processing = ref(false)

const localSchedule = ref({ ...props.modelValue })

/**
 * Available frequency options for the schedule
 */
const frequencyOptions = computed(() => [
  { text: tc('once'), key: FREQUENCY_TYPES.ONCE },
  { text: t('monthly'), key: FREQUENCY_TYPES.MONTHLY },
])

/**
 * Updates the local schedule with new values from child components
 * @param {Partial<ScheduleData>} newVal - Partial schedule data to merge
 */
const updateSchedule = (newVal) => {
  if (!newVal || typeof newVal !== 'object') return
  localSchedule.value = { ...localSchedule.value, ...newVal }
}

/**
 * Resets local schedule when modal opens
 */
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      localSchedule.value = { ...props.modelValue }
      if (!localSchedule.value.frequency) {
        localSchedule.value.frequency = DEFAULT_FREQUENCY
      }
    }
  }
)

/**
 * Resets schedule fields when frequency changes and applies smart defaults
 */
watch(
  () => localSchedule.value.frequency,
  (newFrequency, oldFrequency) => {
    // Only reset if frequency actually changed
    if (newFrequency === oldFrequency) return

    const { id, frequency, startAt } = localSchedule.value

    localSchedule.value = {
      id,
      frequency,
      startAt: frequency === FREQUENCY_TYPES.ONCE ? startAt : undefined,
      recurringHour: undefined,
      recurringDate: undefined,
      recurringDay: undefined,
      recurringMonth: undefined,
    }

    // Apply smart defaults for 'once' frequency
    if (frequency === FREQUENCY_TYPES.ONCE && localSchedule.value.recurringHour === undefined) {
      localSchedule.value.recurringHour = DEFAULT_RECURRING_HOUR
    }
  }
)

/**
 * Generates a human-readable preview of the schedule configuration
 * @returns {string} Formatted schedule preview text
 */
const previewText = computed(() => {
  const { frequency, recurringHour, recurringDay, recurringDate, recurringMonth, startAt } =
    localSchedule.value

  const PLACEHOLDER = '---'

  // Once frequency
  if (frequency === FREQUENCY_TYPES.ONCE) {
    if (!startAt) return PLACEHOLDER
    return `${t('once')} ${t('at')} ${Moment(startAt).format(DATE_FORMAT)}`
  }

  // Format time for recurring schedules
  const timeStr =
    recurringHour !== undefined
      ? Moment(`${recurringHour}:00`, 'H:mm').format(TIME_FORMAT)
      : PLACEHOLDER

  // Daily frequency
  if (frequency === FREQUENCY_TYPES.DAILY) {
    return `${t('daily')} ${t('at')} ${timeStr}`
  }

  // Monthly frequency
  if (frequency === FREQUENCY_TYPES.MONTHLY) {
    const monthStr = recurringMonth ? `${t('every')} ${recurringMonth} ${t('months')}` : PLACEHOLDER
    const dateStr = recurringDate ? `${t('on_date')} ${recurringDate}` : PLACEHOLDER
    return `${monthStr} ${dateStr} ${t('at')} ${timeStr}`
  }

  return PLACEHOLDER
})

const close = () => {
  emit('update:open', false)
}

/**
 * Saves the schedule configuration
 * - For existing websites: calls API immediately
 * - For new websites: stores data locally for later API call
 */
const save = async () => {
  // Validate form
  if (formRef.value) {
    const isValid = await formRef.value.validate()
    if (!isValid) return
  }

  // Path 1: Existing website - Call API immediately
  if (props.aiKnowledgeId) {
    processing.value = true
    try {
      const payload = {
        flotoSchedule: tranformFlotoScheduleForServer(localSchedule.value),
      }

      const isUpdate = Boolean(localSchedule.value.id)

      if (isUpdate) {
        await updateAiKnowledgeScheduleApi(props.aiKnowledgeId, {
          ...payload,
          id: localSchedule.value.id,
        })
      } else {
        await createAiKnowledgeScheduleApi(props.aiKnowledgeId, payload)
      }

      if (props.refreshList) {
        await props.refreshList(props.aiKnowledgeId)
      }
    } catch (error) {
      console.error('Failed to save schedule:', error)
      processing.value = false
      return
    } finally {
      processing.value = false
    }
  }

  emit('update:modelValue', localSchedule.value)
  emit('save', localSchedule.value)
  close()
}

const handleDelete = async () => {
  if (!props.aiKnowledgeId) {
    console.error('Cannot delete schedule: aiKnowledgeId is missing')
    return
  }

  if (!localSchedule.value.id) {
    console.warn('No schedule ID found for deletion')
    return
  }

  processing.value = true
  try {
    await deleteAiKnowledgeScheduleApi(props.aiKnowledgeId)

    if (props.refreshList) {
      await props.refreshList(props.aiKnowledgeId)
    }

    // Reset local schedule data
    localSchedule.value = {}
    emit('update:modelValue', {})
    emit('save', null) // Notify parent that schedule was deleted
    close()
  } catch (error) {
    console.error('Failed to delete schedule:', error)
  } finally {
    processing.value = false
  }
}
</script>

<style scoped>
:deep(.ant-modal-body) {
  padding-top: 10px;
}
</style>
