<template>
  <div class="manager-agent-section">
    <MRow :gutter="0">
      <MCol :size="6">
        <FlotoFormItem
          id="manager-persona-input"
          v-model="formData.persona"
          :label="t('manager_persona')"
          type="input"
          rules="required|subject"
          :rows="3"
          :placeholder="t('manager_persona_placeholder')"
          :disabled="disabled"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="manager-goal-input"
          v-model="formData.goal"
          :label="t('manager_goal')"
          type="input"
          rules="required|subject"
          :rows="3"
          :placeholder="t('manager_goal_placeholder')"
          :disabled="disabled"
        />
      </MCol>
    </MRow>

    <MRow :gutter="0">
      <MCol :size="12">
        <FlotoFormItem
          id="manager-instructions-input"
          v-model="formData.instruction"
          :label="t('manager_instructions')"
          type="textarea"
          rules="max_value:10000"
          :rows="3"
          :placeholder="t('manager_instructions_placeholder')"
          :disabled="disabled"
        />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import DropdownTrigger from '@/components/DropdownTrigger.vue'
import { useI18n } from '@/composables/useI18n'
import { computed } from 'vue'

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

<style scoped></style>
