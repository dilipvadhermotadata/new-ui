<template>
  <div class="flex flex-col">
    <ConversationActionAddBox
      :conversation="modelValue"
      allow-knowledges
      allow-templates
      allow-consider-as-first-response
      :action="action"
      v-bind="$attrs"
      @change="handleChange"
    />
  </div>
</template>

<script setup>
import ConversationActionAddBox from './conversation-action-add-box.vue'

defineOptions({ name: 'ConversationActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  action: {
    type: Object,
    required: true,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue'])

const handleChange = (change) => {
  emit('update:modelValue', {
    ...props.modelValue,
    ...change,
  })
}
</script>
