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
import BrainForm from './brain-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../../mixins/base-brain-properties.js'
import { useAttrs } from 'vue'

defineOptions({ name: 'UtilityPropertiesForm' })

const props = defineProps({
  ...baseBrainProps,
})

const attrs = useAttrs()

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)
</script>
