<template>
  <WatcherActionInput
    v-model="formData"
    :field-action-type-map="fieldActionTypeMap"
    :field-details-map="fieldDetailsMap"
  />
</template>

<script setup>
import { computed, inject } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import WatcherActionInput from './watcher-action-input.vue'

defineOptions({ name: 'WatcherActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  // eslint-disable-next-line
  showLabels: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue'])

const canvasContext = inject('canvasContext')

const formData = useActionFormData(props, emit, {
  actionType: 'watcher',
  serverActionType: 'WatchersAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
})

const node = computed(() => canvasContext?.selectedNode)

const selectedAction = computed(() => {
  return (
    (
      (canvasContext?.actionNodeSupportedActions || {})[
        node.value?.attributes?.nodeActionCategory?.key
      ] || []
    ).find((a) => a.supportedGroupTypes?.includes(node.value?.attributes?.nodeActionPropKey)) || {}
  )
})

const fieldActionTypeMap = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldActionTypeMap || {}
  }
  return {}
})

const fieldDetailsMap = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldDetailsMap || {}
  }
  return {}
})
</script>
