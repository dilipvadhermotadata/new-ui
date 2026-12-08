<template>
  <div class="flex flex-col">
    <ConversationActionAddBox
      :conversation="modelValue"
      allow-knowledges
      allow-templates
      :action="action"
      v-bind="$attrs"
      @change="handleChange"
    />
  </div>
</template>

<script setup>
import ConversationActionAddBox from './conversation-action-add-box.vue'

defineOptions({ name: 'TicketWorkActionInput' })

const props = defineProps({
  action: {
    type: Object,
    required: true,
    default: () => ({}),
  },
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

function handleChange(change) {
  emit('update:modelValue', {
    ...props.modelValue,
    ...change,
  })
}
</script>
