<template>
  <!-- `link` already strips border, fill and shadow; the utilities only widen it
       to the card and trim Ant's button padding. -->
  <MButton
    variant="link"
    size="sm"
    :shadow="false"
    class="w-full !h-auto !px-0 !pt-1.5 !pb-0.5 text-left text-sm text-primary"
    :aria-expanded="expanded"
    @click="emit('toggle')"
  >
    {{ expanded ? t('view_less') : t('view_more') }}
    <MIcon :name="expanded ? 'lucide-chevron-up' : 'lucide-chevron-down'" size="sm" />
  </MButton>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

// The "View more / View less" reveal under a sidebar-v2 card's primary fields,
// shared so every module's panel reads and behaves the same.
defineOptions({ name: 'ViewMoreToggle' })

defineProps({
  expanded: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle'])

const { t } = useI18n()
</script>
