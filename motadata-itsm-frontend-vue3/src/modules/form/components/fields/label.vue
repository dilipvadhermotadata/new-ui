<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-if="mode === 'builder'"
      :label="field.title"
      type="input"
      v-bind="attrs"
      v-on="listeners"
    >
      <FlotoRichEditor
        :key="guid"
        :model-value="field.defaultValue"
        v-bind="{
          ...attrs,
        }"
        :rows="8"
        disabled
        :affix-toolbar="false"
        :focus-on-set-content="false"
        v-on="listeners"
      />
    </FlotoFormItem>
    <FlotoRichEditor
      v-else
      :key="guid"
      :model-value="field.defaultValue"
      v-bind="{
        ...attrs,
      }"
      :rows="8"
      disabled
      :affix-toolbar="false"
      :focus-on-set-content="false"
      v-on="listeners"
    />
  </FieldContainer>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import { generateId } from '@/utils/id'

defineOptions({
  name: 'Label',
})

// Define props and emits
const props = defineProps({
  ...useFormFieldProps,
})

const emit = defineEmits([
  'update:modelValue',
  'update-value',
  'field-blur',
  'requesterIdSelected',
  'customAsSystemRequesterIdSelected',
  'technicianSelected',
  'remove-executed-script',
  'custom-sript-set-value-executed',
])

const { field, sectionId, containerAttrs, containerListeners, listeners, attrs, FieldContainer } =
  useFormField(props, emit)

// Remount the disabled preview RichEditor whenever the default value changes so
// it re-initialises from the new content. The editor's internal modelValue
// watcher skips syncing while the properties drawer's editor still holds focus
// (on Update), leaving the preview stale until a page refresh. This mirrors the
// working key-remount pattern in rich-text-area.vue.
const guid = ref(1)
watch(
  () => field.value.defaultValue,
  () => {
    guid.value = generateId()
  }
)
</script>
