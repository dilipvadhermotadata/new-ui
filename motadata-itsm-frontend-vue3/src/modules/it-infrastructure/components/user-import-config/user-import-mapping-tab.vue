<template>
  <MRow>
    <MCol :size="12">
      <MRow>
        <MCol v-for="field in supportedAttributes" :key="field.key" :size="6">
          <FlotoFormItem :id="field.value" :label="tc(field.value)">
            <FlotoDropdownPicker
              v-if="ssoFieldMappingOptions && ssoFieldMappingOptions.length"
              :model-value="(formData.attributes || {})[field.key]"
              :options="[
                ...ssoFieldMappingOptions,
                ...(isValidField(field)
                  ? []
                  : [
                      {
                        key: (formData.attributes || {})[field.key],
                        text: `${tc('deleted')}: ${(formData.attributes || {})[field.key]}`,
                        disabled: true,
                      },
                    ]),
              ]"
              as-input
              searchable
              :placeholder="getPlaceholder(field)"
              :class="{ 'error-field': !isValidField(field) }"
              @update:model-value="(formData.attributes || {})[field.key] = $event"
            />
            <template v-else>
              <MInput v-model="(formData.attributes || {})[field.key]" :placeholder="field.value" />
            </template>
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UserImportMappingTab' })

const props = defineProps({
  formData: { type: Object, required: true },
  supportedAttributes: { type: Array, required: true },
  ssoFieldMappingOptions: { type: Array, default: () => [] },
})

const { tc } = useI18n()

function isValidField(field) {
  const value = (props.formData.attributes || {})[field.key]
  if (!value) {
    return true
  }
  const found =
    props.ssoFieldMappingOptions && props.ssoFieldMappingOptions.some((opt) => opt.key === value)
  if (!found) {
    return false
  }
  return true
}

function getPlaceholder(field) {
  const isValid = isValidField(field)

  if (isValid) {
    return field.value
  }
  return tc('mapping_deleted')
}
</script>

<style lang="less">
.error-field {
  input {
    border-color: var(--secondary-red) !important;
  }
}
</style>
