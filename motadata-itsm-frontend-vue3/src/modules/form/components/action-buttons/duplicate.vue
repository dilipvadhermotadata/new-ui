<template>
  <MTooltip placement="top">
    <template #trigger>
      <button type="button" class="actions cursor-pointer" @click.stop="emit('click')">
        <MIcon name="copy" />
      </button>
    </template>
    {{ t('duplicate') }}
  </MTooltip>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ControlDuplicateBtn',
})

const emit = defineEmits(['click'])
const { t } = useI18n()
</script>
