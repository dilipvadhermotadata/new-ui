<template>
  <FlotoForm class="px-4 py-3" layout="vertical" :show-notification="false" @submit="submit">
    <FlotoFormItem
      v-for="field in fields"
      :key="field.name"
      v-model="values[field.name]"
      :label="field.description || field.name"
      :type="isNumber(field) ? 'number' : 'text'"
      rules="required"
      :disabled="disabled"
    />

    <template #submit>
      <div class="flex justify-end mt-3">
        <MButton size="small" type="submit" variant="primary" :disabled="disabled">
          {{ t('submit') }}
        </MButton>
      </div>
    </template>
  </FlotoForm>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'InputStep',
})

const props = defineProps({
  requirement: { type: Object, required: true },
  toolLabel: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['answer'])

const { t } = useI18n()
const fields = computed(() => props.requirement.tool_execution?.user_input_schema || [])
const values = reactive({})

function isNumber(field) {
  return ['int', 'float', 'number'].includes(field.field_type)
}

function submit() {
  emit('answer', {
    id: props.requirement.id,
    values: Object.fromEntries(fields.value.map((field) => [field.name, values[field.name]])),
  })
}
</script>
