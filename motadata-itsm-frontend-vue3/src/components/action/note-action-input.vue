<template>
  <div>
    <MRow :gutter="0">
      <MCol :size="6">
        <FlotoFormItem
          id="name"
          v-model="noteName"
          auto-focus
          :placeholder="t('note_name')"
          :label="tc('note_name')"
          rules="required|max:100"
        />
      </MCol>
    </MRow>
    <MRow :gutter="0">
      <MCol :size="12">
        <FlotoFormItem
          id="description-input"
          v-model="noteDescription"
          :placeholder="tc('note_description')"
          :label="tc('note_description')"
          rules="required|max:4000"
          :rows="8"
          type="textarea"
        />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'NoteActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const noteName = computed({
  get() {
    return (props.modelValue || {}).noteName
  },
  set(noteName) {
    emit('update:modelValue', { ...(props.modelValue || {}), noteName })
  },
})

const noteDescription = computed({
  get() {
    return (props.modelValue || {}).noteDescription
  },
  set(noteDescription) {
    emit('update:modelValue', { ...(props.modelValue || {}), noteDescription })
  },
})
</script>
