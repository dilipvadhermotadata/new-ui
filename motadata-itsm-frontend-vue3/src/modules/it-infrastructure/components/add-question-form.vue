<template>
  <MRow>
    <MCol>
      <FlotoFormItem
        id="name-input"
        v-model="formData.name"
        type="textarea"
        :label="tc('question')"
        rules="required|subject"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'AddQuestionForm' })

defineProps({
  formData: { type: Object, required: true },
})

const { tc } = useI18n()
</script>
