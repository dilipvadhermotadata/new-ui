<template>
  <FlotoFormItem
    id="smart-filed-picker"
    :label="tc('field', 2)"
    rules="required|nonzero"
    :model-value="fields"
  >
    <FlotoDropdownPicker v-model="fields" :options="supportFields" multiple as-input searchable />
  </FlotoFormItem>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useModelField } from '../../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import { smartSuggestionsSupportedDataApi } from '@modules/smart-suggestions/smart-suggestions-api'
import { availableSmartFields } from '@modules/smart-suggestions/helpers/utils'

defineOptions({ name: 'SmartFieldActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const supportFields = ref([])

const fields = useModelField(props, emit, 'fields')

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

// created
getSupportedData()
</script>

<style lang="less" src="./smart-field-action-input.less"></style>
