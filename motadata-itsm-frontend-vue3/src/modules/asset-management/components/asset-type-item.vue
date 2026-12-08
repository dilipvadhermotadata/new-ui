<template>
  <div
    class="flex flex-1 items-center min-w-0"
    :class="{ 'cursor-pointer': hasClickListener }"
    tabindex="0"
    @click="emit('click', item)"
  >
    <InlineEdit
      :field="tc('asset_type')"
      :model-value="item.name"
      :item-style="{ display: 'flex', flex: '1', minWidth: 0 }"
      @update:model-value="emit('update', { ...item, name: $event })"
      @current-editing="emit('current-editing', $event)"
    >
      <template #item-renderer>
        <div class="item-title flex-1 min-w-0 flex">
          <img
            loading="lazy"
            v-if="item.iconSrc"
            :src="item.iconSrc"
            class="mr-2"
            style="max-height: 22px"
          />
          <CustomIcon
            v-else
            :name="iconName"
            class="ml-2 mr-2"
            style="max-height: 22px"
            size="md"
          />
          <div class="text-ellipsis">{{ item.name }}</div>
        </div>
        <HoverableAction>
          <template #default="{ stickAction, unstickAction }">
            <span class="flex items-center">
              <slot
                :stick-action="stickAction"
                :unstick-action="unstickAction"
                name="prefix-action"
              />
              <slot
                v-if="!disabled"
                name="edit-action"
                :stick-action="stickAction"
                :unstick-action="unstickAction"
              />
              <FlotoDeleteBtn
                v-if="item.canDelete && !disabled"
                size="lg"
                only-icon
                max-width="400px"
                :message="
                  deleteConfirmationMessage
                    ? deleteConfirmationMessage
                    : t('confirm_remove_item', {
                        item:
                          moduleName === Constants.CMDB
                            ? `${tc('ci_type')}`
                            : `${tc('asset_type')}`,
                      })
                "
                @trigger="stickAction"
                @cancel="unstickAction"
                @confirm="emit('remove', item)"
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
            size="small"
            class="ml-2"
            :checked="!item.disabled"
            @change="emit('update', { ...item, disabled: !$event })"
          />
        </a>
      </template>
      {{ t('set_as_active') }}
    </MTooltip>
  </div>
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import CustomIcon from '@/components/custom-icon/custom-icon.vue'
import HoverableAction from '@/components/hoverable-action.vue'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

defineOptions({
  name: 'AssetTypeItem',
})

const props = defineProps({
  item: { type: Object, required: true },
  canAdd: { type: Boolean, required: true },
  moduleName: { type: String, required: true },
  toggleExpand: { type: Function, default: undefined },
  allowActiveSwitch: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  deleteConfirmationMessage: { type: String, default: undefined },
})

const emit = defineEmits(['click', 'update', 'remove', 'current-editing', 'change'])

const attrs = useAttrs()
const { t, tc } = useI18n()

const hasClickListener = computed(() => {
  return !!attrs.onClick
})

const iconName = computed(() => {
  if (props.item.systemName) {
    const systemName = props.item.systemName.replace(/[() -]/g, '')
    return `${(systemName || '').split(' ').join('').toLowerCase() || ''}Icon`
  }
  return 'otherIcon'
})
</script>
