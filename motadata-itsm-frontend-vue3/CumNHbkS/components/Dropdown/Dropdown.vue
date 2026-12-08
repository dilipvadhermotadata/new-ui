<template>
  <a-dropdown
    :getPopupContainer="getContainer"
    :placement="placement"
    :trigger="trigger"
    v-model="isOpen"
    v-bind="$attrs"
    :overlayClassName="overlayClass"
  >
    <slot :hide="hide" :show="show" :toggle="toggle" name="trigger">
      <m-button :variant="variant">
        {{ triggerText }}
        <m-icon name="chevron-down" size="sm" transform="shrink-2 right-4" />
      </m-button>
    </slot>
    <template #overlay>
      <slot name="menu">
        <m-menu :selectedKeys="selectedKeys">
          <m-menu-item v-if="$slots['before-content']" class="non-selectable">
            <slot name="before-content"></slot>
          </m-menu-item>
          <slot name="menu-content">
            <template v-if="options">
              <m-menu-item v-for="option in options" :key="option.key ?? option">
                <slot :hide="hide" :item="option" :selectItem="handleItemSelected" name="menu-item">
                  <a @click="handleItemSelected(option)" href="javascript:;">
                    {{ option.text || option }}
                  </a>
                </slot>
              </m-menu-item>
            </template>
          </slot>
          <m-menu-item v-if="$slots['after-content']" class="non-selectable">
            <slot name="after-content"></slot>
          </m-menu-item>
        </m-menu>
      </slot>
    </template>
  </a-dropdown>
</template>

<script setup>
import { computed, defineProps, defineEmits, useAttrs } from 'vue'
import { Dropdown as ADropdown } from 'ant-design-vue'
import MButton from '../Button'
import MIcon from '../Icon'
import { MMenu, MMenuItem } from '../Menu'
import { useVisibility } from '../../composables/toggle'
import { withOverlayClass } from '../../composables/overlayClass'

defineOptions({
  name: 'MDropdown',
  inheritAttrs: false,
})

const props = defineProps({
  variant: { type: String, default: 'primary' },
  triggerText: { type: String, default: 'Dropdown Menu' },
  trigger: { type: Array, default: () => ['click'] },
  options: { type: Array, default: () => [] },
  placement: { type: String, default: 'bottomLeft' },
  getPopupContainer: { type: Function },
})

const emit = defineEmits(['change', 'visibleChange', 'toggle', 'show', 'hide'])
const attrs = useAttrs()
const { isOpen, visibleChange, hide, show, toggle } = useVisibility(props, emit)

const safeAttrs = computed(() => {
  const { onOpenChange, 'onUpdate:open': _ignoredUpdateOpen, open: _ignoredOpen, ...rest } = attrs
  return rest
})

// Merge the stable overlay marker with any caller-supplied class (a-dropdown
// has no dedicated prop here, so callers pass it through $attrs in either case).
const overlayClass = computed(() =>
  withOverlayClass(attrs.overlayClassName || attrs['overlay-class-name'])
)

const selectedKeys = computed(() => {
  const value = attrs.value
  if (!value) return undefined
  return Array.isArray(value) ? value : [typeof value === 'string' ? value : value.key]
})

const getContainer = () => {
  return props.getPopupContainer?.() || document.body
}

const handleItemSelected = (option) => {
  emit('change', option)
  visibleChange(false)
}
</script>
