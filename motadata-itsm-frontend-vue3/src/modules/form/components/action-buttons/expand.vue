<template>
  <MTooltip placement="top">
    <template #trigger>
      <button type="button" class="actions cursor-pointer" @click.stop="emit('click')">
        <MIcon name="one-column" />
      </button>
    </template>
    {{ t('expand') }}
  </MTooltip>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ExpandButton',
})

const emit = defineEmits(['click'])
const { t } = useI18n()
</script>
