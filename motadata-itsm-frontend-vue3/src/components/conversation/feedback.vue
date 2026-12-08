<template>
  <MRow class="items-start">
    <MCol class="ml-2 py-2">
      <FlotoReadMore>
        <FlotoRichEditor
          :model-value="feedback.text"
          :disabled="true"
          class="flex-1 border-none focusable mb-1"
        />
        <FormConsumer
          v-if="fields.length"
          :model-value="feedback.fieldValueDetails"
          disabled
          :form-fields="fields"
          avoid-default-value
        />
      </FlotoReadMore>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useFormComputed } from '@/state/form/helpers'
import FormConsumer from '@/components/form-consumer.vue'

defineOptions({
  name: 'Feedback',
})

const props = defineProps({
  feedback: { type: Object, required: true },
})

const { feedbackFields } = useFormComputed()

const fields = computed(() => {
  return feedbackFields().filter(
    (f) =>
      props.feedback.fieldValueDetails[f.id] || props.feedback.fieldValueDetails[f.id] === false
  )
})
</script>
