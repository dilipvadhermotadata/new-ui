<template>
  <div
    class="flex flex-col items-center justify-center flex-1 gap-1 py-6 text-center text-[var(--neutral-regular)]"
  >
    <MIcon
      name="no-data-art"
      size="5x"
      class="-my-4 text-[var(--text-lg)]! text-[var(--neutral-regular)]!"
    />
    <span class="font-semibold text-regular">{{ t('nothing_to_compare_yet') }}</span>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'WidgetNoData' })

const { t } = useI18n()
</script>
