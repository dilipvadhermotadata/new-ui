<template>
  <div v-if="hasDescription" class="mx-[var(--detail-gutter)] my-3">
    <FlotoReadMore with-icon :height="4 * 23" class="text-start">
      <!-- eslint-disable-next-line vue/no-v-html -- sanitized below -->
      <div class="dv2-desc-text" v-html="descriptionSafe" />
    </FlotoReadMore>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'

// Same placement, type and 4-line clamp as the ticket's description, so every
// V2 detail page leads with it above the tab bar.
defineOptions({ name: 'DetailDescription' })

const props = defineProps({
  description: { type: String, default: '' },
  // A form rule hiding the description field.
  hidden: { type: Boolean, default: false },
})

// Rich-text bodies arrive as `<p></p>` or `<p>&nbsp;</p>` when cleared.
const hasDescription = computed(
  () =>
    !props.hidden &&
    Boolean(
      String(props.description ?? '')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;|\s/g, '')
    )
)

const descriptionSafe = computed(() => sanitizeHtml(props.description || ''))
</script>
