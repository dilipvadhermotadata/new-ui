<template>
  <FlotoDropdownPicker
    :disabled="disabled"
    :multiple="multiple"
    :options="options"
    v-bind="attrs"
    @change="handleChange"
    v-on="listeners"
  />
</template>

<script setup>
import { computed, defineProps, defineEmits, useAttrs } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FlotoSurveySourcePicker',
})

const { __t, t } = useI18n()

const SurveySourceOptions = [
  { id: 'manual', key: 'manual', text: t('manual') },
  { id: 'scheduler', key: 'scheduler', text: t('scheduler') },
]

const props = defineProps({
  disabled: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

const options = computed(() => DeepClone(SurveySourceOptions))

const attrs = useAttrs()

const listeners = computed(() => {
  const { change, ...rest } = attrs
  return rest
})

function handleChange(value) {
  emit('change', value)
}
</script>
