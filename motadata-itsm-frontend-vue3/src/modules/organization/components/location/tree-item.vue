<template>
  <div class="flex flex-1 items-center min-w-0" style="white-space: nowrap">
    <MTooltip placement="topLeft">
      <template #trigger>
        <div class="item-title flex-1 min-w-0 text-ellipsis">
          {{ location.name }}
        </div>
      </template>
      {{ location.name }}
    </MTooltip>
    <slot name="prefix-action"></slot>
    <slot name="item-short-action"></slot>
    <slot name="item-add-action"></slot>
    <slot name="edit-action"></slot>
    <MTooltip>
      <template #trigger>
        <MButton
          :aria-label="t('remove_location')"
          variant="transparent"
          class="small-icon-button"
          @click="emit('remove', location)"
        >
          <MIcon name="trash-alt" class="text-secondary-red" />
        </MButton>
      </template>
      {{ t('remove_location') }}
    </MTooltip>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TreeItem' })

const { t } = useI18n()

const emit = defineEmits(['remove'])

defineProps({
  location: { type: Object, required: true },
})
</script>
