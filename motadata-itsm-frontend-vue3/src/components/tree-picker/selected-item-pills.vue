<template>
  <span v-if="textOnly">{{ value.join(',') }}</span>
  <div
    v-else-if="(value || []).filter(Boolean).length"
    class="flex-1 min-w-0 flex"
    :class="{ 'flex-wrap': wrap, 'flex-col': vertical }"
  >
    <MTag
      v-for="(item, index) in value.slice(0, maxItems)"
      :key="`${index}-${item}`"
      :tabindex="isClosable(item) ? 0 : -1"
      role="button"
      :aria-label="`${t('remove')} ${typeof item === 'object' ? item.text || item.name || item.label : item}`"
      :closable="isClosable(item)"
      :variant="variant"
      class="!mr-1 inline-flex min-w-0 !mb-1 !mt-1 remove-tag"
      :class="{
        'removable-tag': isClosable(item),
      }"
      @keydown.stop="handleKeydown($event, item)"
      @close="$emit('close', getDropdownItemValue(item))"
    >
      <span
        class="text-ellipsis md-text-sm mx-1"
        :title="typeof item === 'object' ? item.text || item.name || item.label : item"
      >
        {{ typeof item === 'object' ? item.text || item.name || item.label : item }}
      </span>
    </MTag>

    <template v-if="value.slice(maxItems).length">
      <component
        :is="usePopover ? 'MPopover' : 'MPopper'"
        v-bind="
          usePopover
            ? {
                placement: 'bottom',
                transitionName: 'none',
                overlayClassName: 'readable-content-overlay1 picker-overlay',
              }
            : {
                overlayClassName: 'readable-content-overlay1 picker-overlay',
                placement: 'bottom',
              }
        "
        style="line-height: 22px"
        :disabled="disabled"
      >
        <template #trigger>
          <MTag
            :closable="false"
            :variant="variant"
            class="!mr-1 inline-flex min-w-0 !mb-1 !mt-1 cursor-pointer"
          >
            +{{ value.slice(maxItems).length }}
          </MTag>
        </template>
        <template #[contentSlotName]>
          <div class="ant-menu ant-menu-vertical ant-menu-root ant-menu-light ant-dropdown-menu">
            <div
              v-for="(item, index) in value.slice(maxItems)"
              :key="`${item}-${index}`"
              class="ant-menu-item scroll-dropdown-menu-item ant-dropdown-menu-item"
            >
              {{ typeof item === 'object' ? item.text || item.name || item.label : item }}
            </div>
          </div>
        </template>
      </component>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { keyEvents } from '@utils/keyevents'
import { getDropdownItemValue } from '@utils/value'

const props = defineProps({
  variant: { type: String, default: undefined },
  maxItems: { type: Number, default: 1 },
  value: { type: Array, required: true },
  closable: { type: Boolean, default: false },
  wrap: { type: Boolean, default: true },
  usePopover: { type: Boolean, default: false },
  textOnly: { type: Boolean, default: false },
  vertical: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  // Values that cannot be removed here, e.g. an access scope a technician gets from their group.
  lockedKeys: { type: Array, default: () => [] },
})

const emit = defineEmits(['close'])
const { t } = useI18n()

const contentSlotName = computed(() => (props.usePopover ? 'content' : 'default'))

const isClosable = (item) =>
  props.closable && !props.lockedKeys.includes(getDropdownItemValue(item))

const handleKeydown = (event, item) => {
  if (props.lockedKeys.includes(getDropdownItemValue(item))) {
    return
  }
  if (event.key === keyEvents.ENTER || event.key === keyEvents.SPACE) {
    emit('close', getDropdownItemValue(item))
  }
}
</script>

<style lang="less">
.removable-tag:focus-visible {
  svg[data-icon='times'] {
    border-radius: 50%;
    outline: 1px solid var(--primary);
    outline-offset: 1px;
    fill: var(--primary);

    path {
      fill: var(--primary);
    }
  }
}
</style>
