<template>
  <BrainForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :chat-flow-data="chatFlowData"
    v-bind="attrs"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <!-- single item -->
    <template v-slot="{ availableKeywords }">
      <slot :available-keywords="availableKeywords"></slot>
    </template>
    <!-- sigle item end -->
  </BrainForm>
</template>

<script setup>
import { useAttrs } from 'vue'
import BrainForm from './brain-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../../mixins/base-brain-properties.js'

defineOptions({ name: 'BotPropertiesForm' })

const attrs = useAttrs()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)
</script>
