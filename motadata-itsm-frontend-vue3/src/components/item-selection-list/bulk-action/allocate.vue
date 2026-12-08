<template>
  <FlotoAnchorLink :aria-label="$t('allocate')" @click="triggerAction">
    <!-- <MIcon name="bell" class="action-menu-icon" /> -->
    <span class="ml-1 action-menu-text">
      {{ t('allocate') }}
    </span>
  </FlotoAnchorLink>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()

const emit = defineEmits(['handle-allocate-action', 'trigger'])

const triggerAction = () => {
  emit('trigger')
}
</script>
