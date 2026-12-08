<template>
  <FlotoDropdownPicker
    v-model="selectedValue"
    :options="options"
    :disabled="disabled"
    :placeholder="placeholder"
    v-bind="$attrs"
  />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DeepClone from 'lodash/cloneDeep'
import Constants from '@/constants'

defineOptions({
  name: 'TechnicianFromPicker',
})

const props = defineProps({
  modelValue: {
    type: [String, Number, Array, Object, Boolean],
    default: undefined,
  },
  moduleName: {
    type: String,
    default: Constants.CHANGE,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  placeholder: {
    type: String,
    default: undefined,
  },
})

const emit = defineEmits(['change', 'update:modelValue'])

const { t, tc } = useI18n()

const unassignedValue = null

const technicianFromOptions = computed(() => {
  let options = [
    {
      key: 'changeImplementor',
      text: `${t('change_implementer')}`,
    },
    {
      key: 'changeManager',
      text: `${t('change_manager')}`,
    },
    {
      key: 'changeReviewer',
      text: `${t('change_reviewer')}`,
    },
  ]

  if (props.moduleName === Constants.RELEASE) {
    options = [
      {
        key: 'releaseEngineer',
        text: `${t('release_engineer')}`,
      },
      {
        key: 'releaseManager',
        text: `${t('release_manager')}`,
      },
      {
        key: 'qaManager',
        text: `${t('release_qa_manager')}`,
      },
      {
        key: 'releaseReviewer',
        text: `${t('release_reviewer')}`,
      },
    ]
  }

  return options
})

const options = computed(() => {
  return DeepClone(technicianFromOptions.value)
})

const selectedValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
    emit('change', value)
  },
})
</script>
