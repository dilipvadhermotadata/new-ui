<template>
  <div
    class="flex flex-1 items-center min-w-0"
    :class="{ 'cursor-pointer': hasClickListener }"
    @click="emit('click')"
  >
    <InlineEdit
      :field="tc('category')"
      :model-value="category.name"
      :item-style="{ display: 'flex', flex: '1', minWidth: 0 }"
      :rules="{
        required: true,
        max: 150,
      }"
      @update:model-value="emit('update', { ...category, name: $event })"
      @current-editing="emit('current-editing', $event)"
    >
      <template #item-renderer="{ edit }">
        <div class="item-title flex-1 min-w-0">
          <div class="text-ellipsis">{{ category.name }}</div>
        </div>
        <HoverableAction v-if="!disabled">
          <template #default="{ stickAction, unstickAction }">
            <span class="flex items-center">
              <MTooltip v-if="category.canEdit">
                <template #trigger>
                  <MButton
                    variant="transparent"
                    :shadow="false"
                    class="small-icon-button"
                    @click="edit"
                  >
                    <MIcon id="edit-icon" name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
              <FlotoDeleteBtn
                v-if="category.canDelete"
                id="delete-icon"
                size="lg"
                only-icon
                max-width="400px"
                :message="
                  deleteConfirmationMessage
                    ? deleteConfirmationMessage
                    : t('confirm_remove_item', {
                        item: `${tc('category')}`,
                      })
                "
                @trigger="stickAction"
                @cancel="unstickAction"
                @confirm="emit('remove', category)"
              />
            </span>
          </template>
        </HoverableAction>
      </template>
    </InlineEdit>
    <MTooltip v-if="allowActiveSwitch">
      <template #trigger>
        <a href="javascript:;" class="text-neutral-light">
          <MSwitch
            id="disabled-switch"
            size="small"
            class="ml-2"
            :checked="!category.disabled"
            @change="emit('update', { ...category, disabled: !$event })"
          />
        </a>
      </template>
      {{ t('set_as_active') }}
    </MTooltip>
  </div>
</template>

<script setup>
import { useAttrs } from 'vue'

import { useI18n } from '@/composables/useI18n'
import HoverableAction from '@/components/hoverable-action.vue'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'

defineOptions({ name: 'SoftwareCategoryItem' })

defineProps({
  category: { type: Object, required: true },
  canAdd: { type: Boolean, required: true },
  toggleExpand: { type: Function, default: undefined },
  allowActiveSwitch: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  deleteConfirmationMessage: { type: String, default: undefined },
})

const emit = defineEmits(['click', 'update', 'remove', 'current-editing'])

const { t, tc } = useI18n()
const attrs = useAttrs()

const hasClickListener = !!attrs.onClick
</script>
