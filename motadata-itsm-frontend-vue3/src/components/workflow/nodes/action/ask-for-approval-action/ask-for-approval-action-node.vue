<template>
  <div class="ask-for-approval-node">
    <AskForApprovalStages v-model="formData" />
  </div>
</template>

<script>
import { generateId } from '@utils/id'

export const getDefaultStage = () => ({
  guid: generateId(),
  subject: '',
  description: '',
  approvalType: 'unanimous',

  users: [
    {
      guid: generateId(),
      value: [],
      valueOriginType: 'direct',
    },
  ],

  technicianGroups: [
    {
      guid: generateId(),
      value: [],
      valueOriginType: 'direct',
    },
  ],

  requesterGroups: [
    {
      guid: generateId(),
      value: [],
      valueOriginType: 'direct',
    },
  ],
})
</script>

<script setup>
import { computed, onMounted } from 'vue'
import AskForApprovalStages from './ask-for-approval-stages.vue'

defineOptions({
  name: 'AskForApprovalActionNode',
})

const getDefaultApprovalData = () => ({
  subject: '',
  stages: [getDefaultStage()],
})

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const formData = computed({
  get() {
    const actionData = props.modelValue?.actions?.[0]

    if (!actionData?.stages?.length) {
      return getDefaultApprovalData()
    }

    return actionData
  },

  set(value) {
    const payload = {
      actions: [
        {
          ...value,
          actionType: 'manual_approval',
        },
      ],
      actionType: 'ManualApprovalAction',
    }
    emit('update:modelValue', payload)
  },
})

onMounted(() => {
  emit('output-change', {
    model: 'approval',
    type: 'record',
  })
})
</script>
