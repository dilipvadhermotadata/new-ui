<template>
  <div :id="item.name" class="flex flex-1 items-center min-w-0">
    <InlineEdit
      :field="tc(type)"
      :rules="rules"
      :model-value="item.name"
      :item-style="{ display: 'flex', flex: 1, alignItems: 'center' }"
      class="min-w-0"
      @update:model-value="$emit('update', { ...item, name: $event })"
      @current-editing="$emit('current-editing', $event)"
    >
      <template v-slot:item-renderer="{ edit }">
        <ColorPicker
          v-if="useColor === true"
          id="color-picker"
          v-model="item.color"
          class="mt-1"
          @update:modelValue="$emit('update', { ...item, color: $event })"
        />
        <div class="item-title flex-1 mx-1 min-w-0">
          <div class="flex flex-col min-w-0">
            <div class="text-ellipsis">
              <MTooltip>
                <template #trigger>
                  <span>{{ item.name }}</span>
                </template>
                {{ item.name }}
              </MTooltip>
            </div>
            <small
              v-if="useDescription"
              class="text-ellipsis text-neutral"
              :title="item.description"
            >
              {{ item.description }}
            </small>
          </div>
        </div>
        <HoverableAction v-if="!disabled" :disabled="!isHoverableAction">
          <template v-slot="{ stickAction, unstickAction }">
            <div class="flex items-center">
              <slot
                v-if="!disabled"
                name="edit-action"
                :stick-action="stickAction"
                :unstick-action="unstickAction"
              >
                <MTooltip v-if="item.canEdit">
                  <template #trigger>
                    <MButton
                      variant="transparent"
                      class="small-icon-button"
                      tabindex="0"
                      :aria-label="t('edit')"
                      @keydown.space.enter.stop="edit"
                      @click="edit"
                    >
                      <MIcon id="edit-icon" name="pencil" size="lg" />
                    </MButton>
                  </template>
                  {{ t('edit') }}
                </MTooltip>
              </slot>
              <FlotoDeleteBtn
                v-if="item.canDelete && !item.default"
                id="delete-icon"
                only-icon
                size="lg"
                :message="
                  t('confirm_remove_item', {
                    item: `${tc(type)}`,
                  })
                "
                @trigger="stickAction"
                @cancel="unstickAction"
                @confirm="$emit('remove', item)"
              >
                <!-- Match the edit action's icon-button box so the two actions align and
                     size consistently; keep the delete-red trash glyph. -->
                <MTooltip>
                  <template #trigger>
                    <MButton
                      variant="transparent"
                      class="small-icon-button"
                      :aria-label="t('delete')"
                    >
                      <MIcon name="trash-alt" size="lg" class="text-secondary-red" />
                    </MButton>
                  </template>
                  {{ t('delete') }}
                </MTooltip>
              </FlotoDeleteBtn>
            </div>
          </template>
        </HoverableAction>
      </template>
    </InlineEdit>
    <MTooltip v-if="!hideDefaultAction">
      <template #trigger>
        <a href="javascript:;" class="text-neutral-light">
          <MSwitch
            id="default-switch"
            :disabled="item.default"
            size="small"
            class="mx-1"
            :checked="item.default"
            @change="$emit('update', { ...item, default: $event })"
          />
        </a>
      </template>
      {{ t('set_as_default') }}
    </MTooltip>
  </div>
</template>

<script setup>
import HoverableAction from '@components/hoverable-action.vue'
import InlineEdit from '@components/inline-edit/inline-edit.vue'
import ColorPicker from '@components/color-picker.vue'
import { useI18n } from '@/composables/useI18n'
defineOptions({
  name: 'Item',
})

const { t, tc } = useI18n()

defineEmits(['update', 'current-editing', 'remove'])

defineProps({
  item: { type: Object, required: true },
  hideDefaultAction: { type: Boolean, required: false },
  type: { type: String, default: 'item' },
  disabled: { type: Boolean, default: false },
  rules: { type: Object, default: undefined },
  useColor: { type: Boolean, default: false },
  useDescription: { type: Boolean, default: false },
  // eslint-disable-next-line
  isHoverableAction: { type: Boolean, default: true },
})
</script>
