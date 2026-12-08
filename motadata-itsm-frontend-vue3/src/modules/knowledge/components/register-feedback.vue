<template>
  <div :key="`${feedbackGiven}${feedback}`">
    <MButton
      :outline="true"
      variant="success"
      class="mr-4 inline-flex items-center"
      @click="emit(feedbackGiven && feedback ? 'removed' : 'like')"
    >
      <MIcon :name="feedbackGiven && feedback ? 'check' : 'thumbs-up'" size="lg" />
      {{ __t('helpful') }}
    </MButton>
    <MButton
      :outline="true"
      variant="error"
      class="inline-flex items-center mx-1"
      @click="emit(feedbackGiven && feedback === false ? 'removed' : 'dislike')"
    >
      <MIcon :name="feedbackGiven && feedback === false ? 'check' : 'thumbs-down'" size="lg" />
      {{ __t('not_helpful') }}
    </MButton>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RegisterFeedback' })

const props = defineProps({
  feedbackGiven: { type: Boolean, default: false },
  feedback: { type: Boolean, default: false },
})

// Declare emitted events
// 'removed' | 'like' | 'dislike'
const emit = defineEmits(['removed', 'like', 'dislike'])

// i18n
const { __t } = useI18n()
</script>
