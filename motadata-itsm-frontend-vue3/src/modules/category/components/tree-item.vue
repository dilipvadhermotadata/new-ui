<template>
  <div class="flex flex-1 items-center min-w-0" style="white-space: nowrap">
    <div class="mr-1 flex items-start">
      <FlotoDot :bg="category.color" :size="12" />
    </div>
    <MTooltip placement="topLeft">
      <template v-slot:trigger>
        <div class="item-title flex-1 min-w-0 text-ellipsis">
          {{ category.name }}
        </div>
      </template>
      {{ category.name }}
    </MTooltip>

    <slot name="prefix-action"></slot>
    <slot name="item-short-action"></slot>
    <slot name="item-add-action"></slot>
    <slot name="edit-action"></slot>
    <MTooltip>
      <template v-slot:trigger>
        <MButton
          variant="transparent"
          class="small-icon-button"
          :aria-label="t('remove_category')"
          @click="$emit('remove', category)"
        >
          <MIcon
            :id="`delete-${category.name}`"
            name="trash-alt"
            class="text-secondary-red"
            size="lg"
          />
        </MButton>
      </template>
      {{ t('remove_category') }}
    </MTooltip>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TreeItem' })

const { t } = useI18n()

defineProps({
  category: { type: Object, required: true },
})

defineEmits(['remove'])
</script>
