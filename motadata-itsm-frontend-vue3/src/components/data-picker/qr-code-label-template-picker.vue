<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :as-input="asInput"
    :mandatory="mandatory"
    :unassigned-value="unassignedValue"
    :searchable="searchable"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getQRCodeLabelTemplatesApi } from '@/modules/asset-management/api/qr-code-label-template.api'

defineOptions({
  name: 'QRCodeLabelTemplatePicker',
})

const props = defineProps({
  modelValue: { type: [Number, Array, String], default: undefined },
  asInput: { type: Boolean, default: true },
  searchable: { type: Boolean, default: true },
  moduleName: { type: String, required: true },
  mandatory: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'update:modelValue'])

const unassignedValue = ref(null)
const loadedQrCodeLabelTemplates = ref([])

const options = computed(() => loadedQrCodeLabelTemplates.value)

const setDefaultValue = (options) => {
  if (props.mandatory) {
    let defaultValue = options.find((v) => v.default)
    if (!defaultValue) {
      defaultValue = options[0]
    }
    if (defaultValue) {
      emit('change', defaultValue.id)
      emit('update:modelValue', defaultValue.id)
    }
  }
}

onMounted(async () => {
  try {
    const { items } = await getQRCodeLabelTemplatesApi(
      { enabled: true },
      props.moduleName,
      undefined,
      undefined
    )
    if (!props.modelValue) {
      setDefaultValue(items)
    }
    loadedQrCodeLabelTemplates.value = items.map((t) => ({
      ...t,
      text: t.name,
      key: t.id,
    }))
  } catch (err) {
    console.error('Error loading QR code label templates:', err)
  }
})
</script>
