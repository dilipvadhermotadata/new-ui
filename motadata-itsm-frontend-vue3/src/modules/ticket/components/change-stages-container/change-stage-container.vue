<template>
  <DetailStageStepper :stages="initialStages" :current-key="currentStage?.key" final-key="close" />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusMethods } from '@/state/status'
import constants from '@/constants'
import DetailStageStepper from '@/components/detail-card/detail-stage-stepper.vue'

defineOptions({ name: 'ChangeStagesContainer' })

const { t, tc } = useI18n()
const statusMethods = useStatusMethods()

// Props
const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  updateApi: { type: Function, default: undefined },
  singleFieldRulesStateFn: {
    type: Function,
    default: (e) => e,
  },
})

// Emits
defineEmits(['refresh'])

// Computed
const initialStages = computed(() => [
  {
    text: t('submitted'),
    key: 'submitted',
    id: 0,
    status: 'progress',
    icon: 'file-import',
  },
  {
    text: t('planning'),
    key: 'planning',
    id: 1,
    status: 'pending',
    icon: 'planningIcon',
  },
  {
    text: tc('approval'),
    key: 'approval',
    id: 2,
    status: 'pending',
    icon: 'file-check',
  },
  ...(props.moduleName === constants.CHANGE
    ? [
        {
          text: t('implementation'),
          key: 'implementation',
          id: 3,
          status: 'pending',
          icon: 'implementation',
        },
      ]
    : []),
  ...(props.moduleName === constants.RELEASE
    ? [
        {
          text: t('build'),
          key: 'build',
          id: 3,
          status: 'pending',
          icon: 'implementation',
        },
        {
          text: t('testing'),
          key: 'testing',
          id: 4,
          status: 'pending',
          icon: 'clipboard-list-check',
        },
        {
          text: tc('deployment'),
          key: 'deployment',
          id: 5,
          status: 'pending',
          icon: 'rocket',
        },
      ]
    : []),
  {
    text: t('in_review'),
    key: 'review',
    id: 6,
    status: 'pending',
    icon: 'in-review',
  },
  {
    text: t('closed'),
    key: 'close',
    id: 7,
    status: 'pending',
    icon: 'double-check-alt',
  },
])

const resourceStatus = computed(() => {
  if (props.resource.prevStatusId) {
    return statusMethods.findStatusFromId(props.moduleName, props.resource.prevStatusId)
  }
  if (props.resource.statusId) {
    return statusMethods.findStatusFromId(props.moduleName, props.resource.statusId)
  }
  return undefined
})

const currentStage = computed(() => {
  if (resourceStatus.value) {
    return initialStages.value.find((s) => s.key === resourceStatus.value.stage)
  }
  return {}
})
</script>
