<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-model="currentValue"
      :label="field.title"
      :validationLabel="field.title"
      :rules="validationsRules"
    >
      <!-- Expands in place off the sidebar, as before; inside it a clamp plus a
           link to the full-form dialog, since a 200px column cannot show a long
           value expanded without swallowing the panel. -->
      <FlotoReadMore v-if="disabled" v-bind="previewProps">
        <FlotoRichEditor
          v-model="currentValue"
          v-bind="{
            ...attrs,
            ...(controlPreview ? { key: guid } : { key: renderCount }),
          }"
          :rows="8"
          :disabled="disabled"
          :affix-toolbar="false"
          :focus-on-set-content="false"
          :lazy-block="false"
          v-on="listeners"
        />
      </FlotoReadMore>

      <FlotoRichEditor
        v-else
        v-model="currentValue"
        v-bind="{
          ...attrs,
          ...(controlPreview ? { key: guid } : { key: renderCount }),
        }"
        :rows="8"
        :read-only="controlPreview"
        :disabled="controlPreview"
        :affix-toolbar="false"
        :focus-on-set-content="false"
        :lazy-block="false"
        v-on="listeners"
      />
      <!-- Read-only view of this one field. The editor renders the value with
           the same marks it has inline, so the dialog is not a second styling. -->
      <!-- No footer: MModal's root is a <span>, so `:footer="null"` never reaches
           the inner a-modal (same trap audit.vue documents) — the overlay class
           hides it in CSS instead. -->
      <MModal
        v-if="compactPreview"
        :open="valueDialogOpen"
        :closable="true"
        :width="720"
        overlay-class-name="field-value-modal"
        @cancel="valueDialogOpen = false"
      >
        <template #title>{{ field.title }}</template>
        <div class="fvm-body">
          <FlotoRichEditor :model-value="currentValue" disabled :affix-toolbar="false" :rows="8" />
        </div>
      </MModal>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed, inject, ref, onMounted, watch } from 'vue'
import { useFormField, useFormFieldProps, useFormFieldEmits } from '../../composables/useFormField'
import Bus from '@/utils/emitter'
import { generateId } from '@/utils/id'

defineOptions({
  name: 'RichTextArea',
})

// Define props and emits
const props = defineProps({
  moduleName: { type: String, default: undefined },
  ...useFormFieldProps,
})

const emit = defineEmits(useFormFieldEmits)

// Narrow surfaces (the ticket sidebar) provide this; absent everywhere else, so
// the full-page form keeps its in-place FlotoReadMore.
const fieldValuePreview = inject('fieldValuePreview', null)
const compactPreview = computed(() => !!fieldValuePreview?.compact)
const valueDialogOpen = ref(false)
const previewProps = computed(() => {
  const base = { height: 20 * 3 }
  if (!compactPreview.value) return base
  return {
    ...base,
    readMoreTitle: 'View More',
    viewOnly: true,
    onView: () => {
      valueDialogOpen.value = true
    },
  }
})

// Use form field composable with props and emit
const {
  field,
  sectionId,
  currentValue,
  isDisable,
  isMandatory,
  isPortalLogin,
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  FieldContainer,
} = useFormField(props, emit)

// Local state for rich text editor
const renderCount = ref(1)
const guid = ref(1)

// Computed property for control preview mode
const controlPreview = computed(() => {
  return props.mode === 'builder' || isDisable.value || field.value.attributes?.systemManagedField
})

// Computed properties
const isRequired = computed(() => {
  return (
    (!isPortalLogin.value && field.value.required) ||
    (isPortalLogin.value && field.value.requesterRequired) ||
    isMandatory.value
  )
})

const validationsRules = computed(() => {
  const rules = {
    required: isRequired.value || false,
  }
  return rules
})

onMounted(() => {
  const reRenderRichTextArea = (fieldId) => {
    if (`${field.value.id}` === `${fieldId}`) {
      renderCount.value++
    }
  }
  Bus.on('app:form:richtextarea:rerender', reRenderRichTextArea)
})

watch(currentValue, () => {
  guid.value = generateId()
})
</script>
