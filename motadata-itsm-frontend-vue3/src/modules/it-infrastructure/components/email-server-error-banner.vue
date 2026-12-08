<template>
  <div class="email-error-banner flex items-start gap-2 py-3 text-sm bg-[var(--email-error-banner-bg)]">
    <MIcon name="exclamation-triangle" size="sm" class="flex-shrink-0 mt-0.5 text-secondary-red" />
    <div class="flex-1 min-w-0 break-words error-banner-message">
      <span v-if="errorCode" class="text-secondary-red font-semibold">{{ errorCode }}:</span>
      <span :class="{ 'ml-1': errorCode }">{{ message }}</span>
    </div>
    <a
      v-if="showViewDetails"
      class="flex-shrink-0 !text-md self-start mt-0.5 text-secondary-red hover:text-secondary-red !underline !underline-offset-2 font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
      @click="emit('view-details')"
    >
      {{ t('view_error_details') }}
      <MIcon name="chevron-right" size="sm" />
    </a>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'EmailServerErrorBanner' })

defineProps({
  errorCode: { type: [String, Number], default: '' },
  message: { type: String, default: '' },
  showViewDetails: { type: Boolean, default: false },
})

const emit = defineEmits(['view-details'])

const { t } = useI18n()
</script>

<style scoped>
/* Internal padding, not a page gutter — px-* utilities are flattened by the admin shell */
.email-error-banner {
  padding-inline: 16px;
}

.error-banner-message {
  overflow-wrap: anywhere;
  word-break: break-word;
}
</style>
