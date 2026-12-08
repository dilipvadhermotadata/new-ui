<template>
  <FlotoDropdownPicker
    :disabled="disabled"
    :options="options"
    :allow-clear="false"
    v-bind="attrs"
    as-input
    @update:model-value="handleChange"
    v-on="listeners"
  />
</template>

<script setup>
import { ref, computed, onMounted, useAttrs, defineProps, defineEmits } from 'vue'
import { changeStages, releaseStages } from '@utils/status'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
defineOptions({
  name: 'ChangeStagePicker',
})

const props = defineProps({
  mandatory: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  moduleName: { type: String, default: 'change' },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()
const attrs = useAttrs()
const { RELEASE } = Constants
const options = computed(() => {
  let availableStages = changeStages()
  if (props.moduleName === RELEASE) {
    availableStages = releaseStages()
  }
  return [{ text: t('all'), key: 'all' }].concat(
    availableStages.filter((c) => c.key !== 'approval')
  )
})

const listeners = computed(() => {
  const { change, ...rest } = attrs
  return rest
})

onMounted(() => {
  if (!attrs.modelValue) {
    emit('update:modelValue', 'all')
  }
})

function handleChange(value) {
  emit('update:modelValue', value)
}
</script>
