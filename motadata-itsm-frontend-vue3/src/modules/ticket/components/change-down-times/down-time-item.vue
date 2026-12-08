<template>
  <!-- Entries are separated by a hairline rule, only between them — the first
       sits flush under the section subtitle. -->
  <div class="mb-4" :class="{ 'pt-4 border-t border-[color:var(--detail-border)]': count > 1 }">
    <!-- "Down Time 1" + remove. No pencil: a saved entry is edited in place (the
         pickers and the description card are live), so there is no read-only
         mode to switch out of. -->
    <div class="flex items-center gap-1 mb-2">
      <span class="detail-title dti-label flex-1 min-w-0 font-medium">
        {{ t('down_time_count', { count }) }}
      </span>
      <FlotoDeleteBtn
        v-if="!disabled"
        icon="times-circle"
        only-icon
        :message="t('confirm_remove_item', { item: tc('down_time') })"
        @confirm="handleRemove"
      >
        <template #trigger>
          <MButton
            shape="circle"
            variant="text"
            class="!w-6 !h-6 !min-w-0 !text-[var(--neutral-regular)] hover:!text-secondary-red"
          >
            <MIcon name="times-circle" size="md" />
          </MButton>
        </template>
      </FlotoDeleteBtn>
    </div>

    <DetailFieldGrid>
      <FlotoFormItem :label="t('start_date')">
        <FlotoDatePicker
          :model-value="schedule.startTime"
          :disabled="disabled"
          :allow-clear="false"
          :min-date="resource.rollOutDateStartTime"
          :max-date="schedule.endTime || resource.rollOutDateEndTime"
          :placeholder="t('select')"
          @change="commit({ startTime: $event })"
        />
      </FlotoFormItem>
      <FlotoFormItem :label="t('end_date')">
        <FlotoDatePicker
          :model-value="schedule.endTime"
          :disabled="disabled"
          :allow-clear="false"
          :min-date="schedule.startTime || resource.rollOutDateStartTime"
          :max-date="resource.rollOutDateEndTime"
          :placeholder="t('select')"
          @change="commit({ endTime: $event })"
        />
      </FlotoFormItem>
    </DetailFieldGrid>

    <!-- Same bordered card the Impact / Rollout / Backout fields use. Committing
         and dismissing live in its header rather than as a button row that would
         push the card taller in edit mode. -->
    <DetailFieldCard
      class="dti-desc-card mt-3"
      :class="{ 'dti-desc-card--edit': isEditingDesc }"
      :editing="isEditingDesc"
    >
      <template v-slot:title>{{ t('description') }}</template>
      <template v-if="!disabled" v-slot:actions>
        <MTooltip v-if="isEditingDesc" placement="top">
          <template v-slot:trigger>
            <MButton
              shape="circle"
              variant="text"
              class="!w-6 !h-6 !min-w-0 !text-secondary-green hover:!text-secondary-green"
              @click="saveDescription"
            >
              <MIcon name="check" size="md" />
            </MButton>
          </template>
          {{ t('save') }}
        </MTooltip>
        <MTooltip placement="top">
          <template v-slot:trigger>
            <MButton
              shape="circle"
              variant="text"
              class="!w-6 !h-6 !min-w-0 !text-[var(--neutral-regular)] hover:!text-primary"
              @click="toggleEdit"
            >
              <MIcon :name="isEditingDesc ? 'times' : 'pencil'" size="md" />
            </MButton>
          </template>
          {{ isEditingDesc ? t('cancel') : t('edit') }}
        </MTooltip>
      </template>
      <MInput
        v-if="isEditingDesc"
        v-model="draftDescription"
        type="textarea"
        :rows="3"
        auto-focus
        :placeholder="t('description_instruction')"
      />
      <span v-else :class="{ 'text-[color:var(--neutral-regular)]': !schedule.description }">
        {{ schedule.description || t('description_instruction') }}
      </span>
    </DetailFieldCard>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailFieldCard from '@/components/detail-card/detail-field-card.vue'
import DetailFieldGrid from '@/components/detail-card/detail-field-grid.vue'

defineOptions({ name: 'DownTimeItem' })

const { t, tc } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  schedule: {
    type: Object,
    default: () => ({}),
  },
  resource: { type: Object, required: true },
  count: { type: Number, default: undefined },
})

const emit = defineEmits(['submit', 'remove'])

const isEditingDesc = ref(false)
const draftDescription = ref('')

// Every edit writes the whole entry back through the same submit path the add
// form uses, so the parent has one way to fold a change into the schedule list.
const commit = (patch) => emit('submit', { ...props.schedule, ...patch })

const toggleEdit = () => {
  draftDescription.value = props.schedule.description || ''
  isEditingDesc.value = !isEditingDesc.value
}

const saveDescription = () => {
  isEditingDesc.value = false
  commit({ description: draftDescription.value })
}

const handleRemove = () => {
  emit('remove', props.schedule)
}
</script>

<style scoped>
/* !important: ant's .ant-input carries its own border/radius/focus shadow, and
   an unflagged rule leaves a second frame drawn inside the card. Keyed off our
   own root modifier, not DetailFieldCard's internal body class. */
.dti-desc-card--edit :deep(textarea),
.dti-desc-card--edit :deep(textarea:focus),
.dti-desc-card--edit :deep(textarea:hover) {
  min-height: 96px;
  padding: 16px;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  resize: vertical;
}
</style>
