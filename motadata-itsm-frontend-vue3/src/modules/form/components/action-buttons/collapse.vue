<template>
  <MTooltip placement="top">
    <template #trigger>
      <button type="button" class="actions cursor-pointer" @click.stop="emit('click')">
        <MIcon name="two-column" />
      </button>
    </template>
    {{ t('collapse') }}
  </MTooltip>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'CollapseButton',
})

const emit = defineEmits(['click'])
const { t } = useI18n()
</script>
