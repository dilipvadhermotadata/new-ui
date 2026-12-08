<template>
  <FlotoForm class="dtf" @submit="handleSubmit">
    <!-- Only the first (empty-state) form carries the section title; entries
         already have one above them. -->
    <DetailSection v-if="showHeader" icon="clock" :title="tc('down_time')" />

    <DetailFieldGrid>
      <FlotoFormItem
        :label="t('start_date')"
        v-model="formData.startTime"
        :rules="{
          required: true,
          min_date: resource.rollOutDateStartTime,
          max_date: resource.rollOutDateEndTime,
        }"
      >
        <FlotoDatePicker
          v-model="formData.startTime"
          :disabled="disabled"
          :min-date="resource.rollOutDateStartTime"
          :max-date="resource.rollOutDateEndTime"
          :placeholder="t('select')"
        />
      </FlotoFormItem>
      <FlotoFormItem
        :label="t('end_date')"
        v-model="formData.endTime"
        :rules="{
          required: true,
          min_date: endMinDate,
          max_date: resource.rollOutDateEndTime,
        }"
      >
        <FlotoDatePicker
          v-model="formData.endTime"
          :disabled="disabled"
          :min-date="endMinDate"
          :max-date="resource.rollOutDateEndTime"
          :placeholder="t('select')"
        />
      </FlotoFormItem>
    </DetailFieldGrid>

    <DetailFieldGrid single class="dtf-desc mt-3">
      <FlotoFormItem
        v-model="formData.description"
        :disabled="disabled"
        :label="t('description')"
        :rows="3"
        :placeholder="t('description_instruction')"
        type="textarea"
      />
    </DetailFieldGrid>

    <!-- Reference puts the commit action in the footer, not as a check glyph in
         the header — and disables it until the window is actually filled in. -->
    <div v-if="!disabled" class="flex items-center gap-2 mt-4">
      <MButton type="submit" :disabled="!canSubmit">
        <MIcon name="plus" size="sm" class="mr-1.5" />
        {{ submitLabel }}
      </MButton>
      <MButton variant="default" :shadow="false" @click="$emit('cancel')">
        {{ t('cancel') }}
      </MButton>
    </div>

    <template v-slot:submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailSection from '../detail/detail-section.vue'
import DetailFieldGrid from '@/components/detail-card/detail-field-grid.vue'

defineOptions({ name: 'DownTimeForm' })

const { t, tc } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  schedule: {
    type: Object,
    default: () => ({}),
  },
  resource: { type: Object, required: true },
  count: { type: Number, default: undefined },
  /** Title row — shown only when this form stands alone (no entries above it). */
  showHeader: { type: Boolean, default: false },
})

const emit = defineEmits(['submit', 'cancel'])

const formData = reactive({ ...props.schedule })

const endMinDate = computed(() => {
  const bounds = [props.resource.rollOutDateStartTime, formData.startTime].filter(Boolean)
  return bounds.length ? Math.max(...bounds) : undefined
})

// Watch for changes to the schedule prop and update formData
watch(
  () => props.schedule,
  (newSchedule) => {
    Object.assign(formData, newSchedule)
  },
  { deep: true }
)

// An existing entry is being edited, not added — the reference's own label
// switches with it.
const isEdit = computed(() => Boolean(props.schedule?.guid))
const submitLabel = computed(() => (isEdit.value ? t('save') : t('add_down_time')))

const canSubmit = computed(() => Boolean(formData.startTime && formData.endTime))

// Handle form submission
const handleSubmit = () => {
  emit('submit', formData)
}
</script>

<style scoped>
/* Reference: min-h-[72px] textarea. */
.dtf-desc :deep(textarea) {
  min-height: 72px;
}
</style>
