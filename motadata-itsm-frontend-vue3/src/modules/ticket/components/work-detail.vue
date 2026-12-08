<template>
  <DetailFieldCard class="wd-card" :class="{ 'wd-card--edit': isEditing }" :editing="isEditing">
    <template v-slot:title><slot name="title" /></template>
    <!-- Edit/cancel toggle in the card's grey header bar, matching the
         prototype's Impact / Rollout Plan / Backout Plan cards. -->
    <template v-if="!disabled" v-slot:actions>
      <MTooltip>
        <template v-slot:trigger>
          <MButton
            id="edit-close-btn"
            shape="circle"
            variant="text"
            class="!w-6 !h-6 !min-w-0 !text-[var(--neutral-regular)] hover:!text-primary"
            @click="toggleEditMode"
          >
            <MIcon :name="isEditing ? 'times' : 'pencil'" size="md" />
          </MButton>
        </template>
        {{ !isEditing ? t('edit') : t('cancel') }}
      </MTooltip>
    </template>
    <Transition name="expand" mode="out-in">
      <div :key="isEditing ? 'edit' : 'display'">
        <div v-if="isEditing" class="flex flex-col">
          <FlotoForm layout="vertical" class="flex items-end w-full" @submit="handleSubmit">
            <FlotoFormItem
              id="text-input"
              rules="required"
              class="w-full"
              :validation-label="t('text')"
              v-model="data.text"
            >
              <FlotoRichEditor
                v-model="data.text"
                auto-focus
                :name="t('text')"
                :rows="8"
                :affix-toolbar="false"
                :placeholder="t('start_typing')"
                class="flex-1"
              >
                <template v-slot:attachments-list>
                  <div class="px-2 pb-2">
                    <FlotoAttachment v-model="data.fileAttachments" only-list />
                  </div>
                </template>
                <template v-slot:editor-bar-actions>
                  <span class="flex items-center border-right">
                    <FlotoAttachment
                      v-model="data.fileAttachments"
                      :show-label="false"
                      :show-upload-list="false"
                      as-link
                    >
                      <EditorButton :title="t('insert_attachment')" class="mr-1">
                        <!-- The picker's default paperclip is a filled edge-to-edge
                             glyph; lucide-paperclip matches AiEditor's toolbar. -->
                        <MIcon name="lucide-paperclip" class="text-[var(--neutral-regular)]" />
                      </EditorButton>
                    </FlotoAttachment>
                  </span>
                </template>
                <template v-slot:submit-button>
                  <MButton
                    id="save-btn"
                    :loading="processing"
                    shape="circle"
                    type="submit"
                    :style="{ zIndex: 2 }"
                  >
                    <MIcon v-if="!processing" name="save" size="sm" class="mx-1" />
                    <span v-else />
                  </MButton>
                </template>
              </FlotoRichEditor>
            </FlotoFormItem>
            <template v-slot:submit>
              <span />
            </template>
          </FlotoForm>
        </div>
        <div v-else class="wd-display">
          <FlotoReadMore :height="8 * 20">
            <FlotoRichEditor
              :model-value="displayText"
              disabled
              :class="{ 'text-light': isDefaultMessage }"
            />
          </FlotoReadMore>
          <div v-if="data.fileAttachments?.length > 0" class="pt-2">
            <FlotoAttachment v-model="data.fileAttachments" disabled />
          </div>
        </div>
      </div>
    </Transition>
  </DetailFieldCard>
</template>

<script setup>
import { ref, computed, watch, defineProps, defineEmits } from 'vue'
import { updateWorkApi } from '@/components/conversation/api'
import { useI18n } from '@/composables/useI18n'
import EditorButton from '@/components/editor/editor-button.vue'
import DetailFieldCard from '@/components/detail-card/detail-field-card.vue'

defineOptions({ name: 'WorkDetail' })

const { t } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  // Optional: a work unit the API never returned reads as "not defined yet",
  // which is exactly what this card renders for an empty one.
  modelValue: { type: Object, default: () => ({}) },
  propKey: { type: String, required: true },
  parentId: { type: Number, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue'])

const isEditing = ref(false)
const processing = ref(false)
const data = ref({ ...props.modelValue })

const defaultMessage = computed(() => {
  const base = {
    impact: t('no_impact_defined_yet'),
    rolloutPlan: t('no_rollout_plan_defined_yet'),
    backoutPlan: t('no_backout_plan_defined_yet'),
    buildPlan: t('no_build_plan_defined_yet'),
    testPlan: t('no_test_plan_defined_yet'),
    symptomps: t('no_symptomps_defined_yet'),
    rootCause: t('no_rootcause_defined_yet'),
    workaround: t('no_workaround_defined_yet'),
  }
  const disabledBase = {
    impact: t('no_impact_defined'),
    rolloutPlan: t('no_rollout_plan_defined'),
    backoutPlan: t('no_backout_plan_defined'),
    buildPlan: t('no_build_plan_defined'),
    testPlan: t('no_test_plan_defined'),
    symptomps: t('no_symptomps_defined'),
    rootCause: t('no_rootcause_defined'),
    workaround: t('no_workaround_defined'),
  }
  return props.disabled ? disabledBase[props.propKey] : base[props.propKey]
})

const displayText = computed(() => {
  if (props.modelValue && Object.keys(props.modelValue).length > 0 && props.modelValue.text) {
    return props.modelValue.text
  }
  return defaultMessage.value || ''
})

const isDefaultMessage = computed(() => {
  return (
    (!props.modelValue || !props.modelValue.text || Object.keys(props.modelValue).length === 0) &&
    !!defaultMessage.value
  )
})

watch(
  () => props.modelValue,
  () => {
    data.value = { ...props.modelValue }
  },
  { deep: true }
)

const toggleEditMode = () => {
  if (isEditing.value) {
    data.value = { ...props.modelValue }
    isEditing.value = false
  } else {
    isEditing.value = true
  }
}

const handleSubmit = () => {
  processing.value = true
  updateWorkApi(props.moduleName, props.parentId, data.value, props.propKey)
    .then((response) => {
      emit('update:modelValue', response[props.propKey])
      isEditing.value = false
    })
    .finally(() => {
      processing.value = false
    })
}

defineExpose({
  startEditing: () => {
    isEditing.value = true
  },
})
</script>

<style scoped>
/* Card frame, header bar, title ellipsis, body padding and the header icon
   button all come from DetailFieldCard. This file keeps only what is specific
   to a work unit. */
.wd-card {
  /* Restores the spacing the old hardcoded mb-4 gave — consumers that stack
     several of these (problem-analysis) rely on it; grid/row consumers
     (planning) simply absorb it into their own gaps. */
  margin-bottom: 12px;
}

/* Editing: the editor is the card body, so it runs edge to edge. Its own frame
   is dropped via the library's border hook (declared on .aie-container) —
   flush against the card border it would otherwise read as a double line.
   Keyed off our own root modifier, not DetailFieldCard's internal body class. */
.wd-card--edit :deep(.aie-container) {
  --aie-border-color: transparent;
  border-radius: 0;
}

/* Placeholder ("No X defined yet") text — muted, matching the prototype. */
.wd-display :deep(.text-light) {
  color: var(--neutral-regular);
}

/* Read-only mode only (never .wd-card--edit): the rich editor still ships
   its editing chrome — an empty toolbar row plus container/content padding —
   which stacked 37px of dead space on top of a single line of text and made
   every card that much taller than the reference's plain `p-4` body. The card
   body's own 16px padding is the text's inset here. */
.wd-display :deep(.editor-container) {
  padding: 0;
}
.wd-display :deep(.main-action-container) {
  display: none;
}
.wd-display :deep(.aie-content) {
  padding: 0;
}
</style>
