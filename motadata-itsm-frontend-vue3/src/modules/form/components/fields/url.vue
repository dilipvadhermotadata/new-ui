<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-if="disabled"
      :key="`${field.id}-${field.title}-${field.guid}-disabled`"
      :model-value="currentValue"
      :label="field.title"
      :rules="validationsRules"
      style="width: inherit"
      v-bind="fieldAttrs"
    >
      <!-- Only an http(s) value becomes a link; anything else stays text rather than
           rendering an empty href, which would resolve to the current page. -->
      <a
        v-if="storedValue"
        :href="storedValue"
        target="_blank"
        rel="noopener noreferrer"
        class="break-all"
      >
        {{ currentValue }}
      </a>
      <span v-else>{{ currentValue || '---' }}</span>
    </FlotoFormItem>
    <FlotoFormItem
      v-else
      :key="`${field.id}-${field.title}-${field.guid}-enabled`"
      :model-value="typedValue"
      :disabled="mode === 'builder' || field.attributes?.systemManagedField || isDisable"
      :label="field.title"
      :rules="validationsRules"
      class="w-full"
      v-bind="fieldAttrs"
      type="url"
      inputmode="url"
      autocomplete="url"
      spellcheck="false"
      autocapitalize="off"
      autocorrect="off"
      :aria-describedby="statusId"
      mode="lazy"
      v-on="listeners"
      @update:model-value="handleUpdate"
    >
      <!-- The glyph names the type: a URL field is a plain text box until something says
           otherwise. -->
      <template #prefix>
        <MIcon name="link" size="md" class="text-neutral-light" />
      </template>
      <template #after-input>
        <!-- Always rendered: a live region only announces changes to text already on the page,
             so it cannot be created at the moment it gets its first message. -->
        <small :id="statusId" role="status" aria-live="polite" class="text-neutral md-text-xs">
          <template v-if="openTarget">
            {{ t('url_saving_as_hint') }}
            <a
              :href="openTarget"
              target="_blank"
              rel="noopener noreferrer"
              class="break-all"
              @click.stop
            >
              {{ openTarget }}
            </a>
          </template>
        </small>
      </template>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFormField, useFormFieldProps, useFormFieldEmits } from '../../composables/useFormField'
import { normalizeUrlValue, toSafeHref } from '@data/url-field'

defineOptions({
  name: 'UrlField',
})

const props = defineProps({
  ...useFormFieldProps,
})

const emit = defineEmits([...useFormFieldEmits, 'update:modelValue', 'update-value', 'field-blur'])

const { t } = useI18n()

const {
  field,
  sectionId,
  currentValue,
  isDisable,
  isMandatory,
  isPortalLogin,
  mode,
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  FieldContainer,
} = useFormField(props, emit)

// What the user typed. The model holds the normalized URL, so this keeps `google.com`
// on screen while `https://google.com` is what gets stored (ACF_001 §2.2).
const typedValue = ref(currentValue.value ?? '')

watch(currentValue, (value) => {
  if (normalizeUrlValue(typedValue.value) !== value) {
    typedValue.value = value ?? ''
  }
})

const storedValue = computed(() => toSafeHref(currentValue.value))

const statusId = computed(() => `url-field-status-${field.value.guid || field.value.id}`)

// Echoes what will be stored once the scheme is added, and doubles as the way to open it
// without saving the record first.
const openTarget = computed(() => toSafeHref(typedValue.value))

const handleUpdate = (value) => {
  typedValue.value = value
  currentValue.value = normalizeUrlValue(value)
}

const fieldAttrs = computed(() => {
  const {
    widthClass: _widthClass,
    allowDecimal: _allowDecimal,
    ...rest
  } = field.value.attributes || {}
  return { ...rest, ...attrs }
})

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
    custom_field_url: true,
  }
  if (field.value.maxLength && field.value.maxLength !== 0) {
    rules.max = field.value.maxLength
  }
  if (field.value.minLength && field.value.minLength !== 0) {
    rules.min = field.value.minLength
  }
  return rules
})
</script>
