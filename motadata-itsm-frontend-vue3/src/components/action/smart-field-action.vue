<template>
  <FlotoFormItem
    id="smart-filed-picker"
    v-model="fields"
    :label="tc('field', 2)"
    rules="required|nonzero"
  >
    <FlotoDropdownPicker v-model="fields" :options="supportFields" multiple as-input searchable />
  </FlotoFormItem>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { smartSuggestionsSupportedDataApi } from '@/modules/smart-suggestions/smart-suggestions-api'
import { availableSmartFields } from '@/modules/smart-suggestions/helpers/utils'

defineOptions({ name: 'SmartFieldAction' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const supportFields = ref([])

const fields = computed({
  get() {
    return (props.modelValue || {}).fields
  },
  set(fields) {
    emit('update:modelValue', { ...(props.modelValue || {}), fields })
  },
})

function getSupportedData() {
  return smartSuggestionsSupportedDataApi(props.moduleName).then((data) => {
    let options = []
    Object.keys(data).forEach((key) => {
      data[key].forEach((option) => {
        options.push({ key: option.paramName, text: option.name })
      })
    })
    supportFields.value = options.filter((i) => availableSmartFields.indexOf(i.key) >= 0)
  })
}

getSupportedData()
</script>
