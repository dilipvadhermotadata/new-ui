<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :disabled="disabled"
    :multiple="multiple"
    @change="handleChange"
    v-on="listeners"
  />
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

defineOptions({
  name: 'FlotoSurveyStatusPicker',
})

const { __tc, t } = useI18n()
const attrs = useAttrs()

const emit = defineEmits(['change'])

const props = defineProps({
  moduleName: {
    type: String,
    default: '',
  },
})

// const $constants = {
//     USER_SURVEY: 'USER_SURVEY',
//     USER_SURVEY_SCHEDULE: 'USER_SURVEY_SCHEDULE',
// }

if (!props.moduleName) {
  props.moduleName = constants.USER_SURVEY
}

const SurveyStatusOptions = () => [
  { id: 'design', key: 'design', text: t('design') },
  { id: 'readytolaunch', key: 'readytolaunch', text: t('ready_to_launch') },
  { id: 'live', key: 'live', text: t('live') },
  { id: 'expired', key: 'expired', text: t('expired') },
  { id: 'closed', key: 'closed', text: t('closed') },
  { id: 'cancelled', key: 'cancelled', text: t('cancelled') },
]

const SurveyScheduleStatusOptions = () => [
  { id: 'design', key: 'design', text: t('design') },
  { id: 'launched', key: 'launched', text: t('launched') },
]

const options = computed(() => {
  return props.moduleName === constants.USER_SURVEY_SCHEDULE
    ? DeepClone(SurveyScheduleStatusOptions())
    : DeepClone(SurveyStatusOptions())
})

const listeners = computed(() => {
  const { change, ...rest } = attrs
  return rest
})

function handleChange(value) {
  emit('change', value)
}
</script>
