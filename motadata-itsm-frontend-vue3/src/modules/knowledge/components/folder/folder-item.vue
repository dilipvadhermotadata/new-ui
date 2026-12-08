<template>
  <SortableListItem
    role="treeitem"
    tabindex="0"
    :aria-label="folder.name"
    use-separator
    class="folder-list-item"
    :class="{ 'sort-disabled': folder.isTrash }"
    :active="active"
    :disabled="disabled || folder.isTrash"
    @click="emit('click')"
    @keydown="($event) => emit('keydown', $event)"
  >
    <MIcon
      :name="folder.isTrash ? 'trash-alt' : active ? 'folder-open' : 'folder'"
      class="mx-2"
      size="lg"
    />

    <MTooltip placement="topLeft">
      <template #trigger>
        <div class="flex flex-1 cursor-pointer min-w-0">
          <div class="text-ellipsis">
            {{ folder.name }}
          </div>
          <template v-if="folder.id && !hideCount">
            <small class="text-white rounded-full px-2 ml-2" :style="currentCountStyle">
              {{ folder.count }}
            </small>
          </template>
        </div>
      </template>
      {{ folder.name }}
    </MTooltip>
    <div class="inline-flex">
      <HoverableAction v-if="!disabled">
        <template #default="{ stickAction, unstickAction }">
          <MTooltip v-if="folder.canEdit">
            <template #trigger>
              <MIcon
                name="pencil"
                size="lg"
                class="mx-2 cursor-pointer text-neutral-light"
                @click="emit('edit')"
              />
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="folder.canDelete"
            tabindex="0"
            max-width="400px"
            :message="t('confirm_remove_folder')"
            @trigger="stickAction"
            @cancel="unstickAction"
            @confirm="emit('remove', folder)"
          >
            <!-- previously: name="circle-xmark" -->
            <MIcon name="times-circle" class="text-secondary-red" size="lg"></MIcon>
          </FlotoDeleteBtn>
        </template>
      </HoverableAction>
    </div>
  </SortableListItem>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 - 2025-09-10
// Original: /vue2-code/src/modules/knowledge/components/folder/folder-item.vue
// Changes: Converted to <script setup>, replaced PreferenceComputed with Pinia usePreferenceStore,
// updated i18n usage to t(), preserved events and props.

import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import HoverableAction from '@/components/hoverable-action.vue'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTagStyleFromColor, colors } from '@/utils/color'

const emit = defineEmits(['click', 'keydown', 'edit', 'remove'])

const props = defineProps({
  folder: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  active: { type: Boolean, default: false },
  hideCount: { type: Boolean, default: false },
})

const { theme } = usePreferenceComputed()

const currentCountStyle = computed(() => {
  return getTagStyleFromColor(colors.primary, theme.value) || {}
})

const { t } = useI18n()
</script>

<style scoped>
.folder-list-item {
  &:focus-visible {
    & .sortable-list-item-container {
      color: var(--primary) !important;
    }
  }
}
</style>
