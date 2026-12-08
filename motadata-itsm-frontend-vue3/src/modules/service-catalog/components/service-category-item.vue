<template>
  <SortableListItem
    use-separator
    role="treeitem"
    class="category-list-item"
    tabindex="0"
    :active="active"
    :disabled="disabled"
    @click="emit('click')"
    @keydown="($event) => emit('keydown', $event)"
  >
    <MTooltip placement="topLeft">
      <template v-slot:trigger>
        <div class="flex flex-1 cursor-pointer min-w-0">
          <div class="text-ellipsis">
            {{ folder.name }}
          </div>
        </div>
      </template>
      {{ folder.name }}
    </MTooltip>
    <div class="inline-flex">
      <HoverableAction v-if="!disabled" class="!flex items-center">
        <template v-slot="{ stickAction, unstickAction }">
          <MTooltip v-if="folder.canEdit">
            <template v-slot:trigger>
              <a
                href="javascript:;"
                class="inline-flex items-center"
                @click="emit('edit')"
                @keydown.enter.stop="emit('edit')"
              >
                <MIcon name="pencil" size="lg" class="mx-2 cursor-pointer text-neutral-light" />
              </a>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="folder.canDelete && !active"
            max-width="400px"
            :message="t('confirm_archive_service_category')"
            @trigger="stickAction"
            @cancel="unstickAction"
            @confirm="$emit('remove', folder)"
          >
            <MIcon name="times-circle" class="text-secondary-red" size="lg"></MIcon>
          </FlotoDeleteBtn>
        </template>
      </HoverableAction>
    </div>
  </SortableListItem>
</template>

<script setup>
defineOptions({ name: 'ServiceCategoryItem' })

import HoverableAction from '@/components/hoverable-action.vue'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()

const props = defineProps({
  folder: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  active: { type: Boolean, default: false },
})

const emit = defineEmits(['click', 'keydown', 'edit', 'remove'])
</script>
