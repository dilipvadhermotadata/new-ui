<template>
  <!-- aie-content borrows the editor's own typography, so the note reads exactly as authored -->
  <div
    v-if="note.content"
    class="aie-content w-full p-0! overflow-visible! [&>:first-child]:mt-0! [&>:last-child]:mb-0! [&_p]:leading-normal!"
    v-html="sanitizeHtml(note.content)"
  />
  <p v-else class="m-0 italic text-muted">{{ t('nothing_written_yet') }}</p>
</template>

<script setup>
import 'aieditor/dist/style.css'
import { useI18n } from '@/composables/useI18n'
import { sanitizeHtml } from '@/composables/useSanitize'

defineOptions({ name: 'FreeTextContent' })

defineProps({
  note: { type: Object, required: true },
})

const { t } = useI18n()
</script>
