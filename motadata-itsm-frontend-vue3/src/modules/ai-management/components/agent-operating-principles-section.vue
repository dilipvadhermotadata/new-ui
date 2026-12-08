<template>
  <!-- Agent Persona -->
  <MRow :gutter="0">
    <MCol :size="6">
      <FlotoFormItem
        id="agent-persona-input"
        v-model="formData.persona"
        :label="t('agent_persona')"
        type="input"
        rules="required|subject"
        :rows="3"
        :placeholder="t('agent_persona_placeholder')"
        :disabled="disabled"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="agent-goal-input"
        v-model="formData.goal"
        :label="t('agent_goal')"
        type="input"
        rules="required|subject"
        :rows="3"
        :placeholder="t('agent_goal_placeholder')"
        :disabled="disabled"
      />
    </MCol>
  </MRow>

  <!-- Agent Instructions -->
  <MRow :gutter="0">
    <MCol :size="12">
      <FlotoFormItem
        id="agent-instructions-input"
        v-model="formData.instruction"
        :label="t('agent_instructions')"
        type="textarea"
        :rows="3"
        rules="max_value:10000"
        :placeholder="t('agent_instructions_placeholder')"
        :disabled="disabled"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const formData = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})
</script>
