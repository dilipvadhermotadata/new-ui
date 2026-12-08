<template>
  <MRow :gutter="0">
    <MCol>
      <FlotoFormItem
        v-model="data.notes"
        id="notes-input"
        :label="tc('note')"
        :rules="{
          required: noteIsOptional ? Boolean((data.noteAttachments || []).length) : true,
        }"
      >
        <FlotoRichEditor
          v-model="data.notes"
          :placeholder="t('description')"
          :max-height="300"
          :affixed-toolbar="false"
        />
      </FlotoFormItem>
      <FlotoAttachment id="note-attachments-input" v-model="data.noteAttachments" as-link />
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { computed } from 'vue'

defineOptions({
  name: 'NoteRuleForm',
})

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  noteIsOptional: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

// Two-way binding computed property for v-model
const data = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})
</script>
