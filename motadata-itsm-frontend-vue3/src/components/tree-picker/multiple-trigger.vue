<template>
  <div
    ref="triggerRef"
    role="button"
    :tabindex="disabled ? '-1' : '0'"
    class="flex flex-1 flex-col min-w-0 dropdown-multiple-trigger"
    :class="{ 'cursor-pointer': !disabled }"
    @click.prevent.stop="handleClick"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseExit"
    @keydown="handleKeyDown"
  >
    <template v-if="disabled">
      <div
        v-if="(selectedItems || []).length"
        :class="[
          {
            'flex items-center min-w-0 px-1 rounded border border-solid border-neutral-lighter trigger':
              !asTag,
          },
          inputClasses,
        ]"
      >
        <div class="flex-1 min-w-0 flex flex-wrap">
          <SelectedItemPills
            :value="(selectedItems || []).map((i) => map[i] || i || map[0])"
            :closable="canRemoveSelectedItemsPill"
            :locked-keys="lockedKeys"
            :variant="
              !asTag
                ? 'dropdown-trigger'
                : canRemoveSelectedItemsPill
                  ? 'default'
                  : 'neutral-lighter'
            "
            :use-popover="$attrs['use-popover']"
            :max-items="displayAllSelectedItemsPill ? (selectedItems || []).length : undefined"
            :wrap="true"
            @close="(id) => handleRemoveTag(id)"
          />
        </div>
      </div>
      <div
        v-else
        :class="[
          {
            'flex items-center min-w-0 px-1 rounded border border-solid border-neutral-lighter trigger':
              !asTag,
          },
          inputClasses,
        ]"
        :style="!asTag ? { padding: '5px 8px' } : {}"
      >
        <span class="text-neutral-light flex-1 label-list pl-2">
          {{ effectivePlaceholder }}
        </span>
        <MIcon
          type="fal"
          name="chevron-down"
          size="sm"
          class="cursor-pointer text-neutral-light mx-1"
          :class="{ 'cursor-not-allowed': disabled }"
        />
      </div>
    </template>
    <div
      v-else
      :class="[{ 'bg-neutral-lightest': disabled }, inputClasses]"
      class="flex items-center min-w-0 px-1 rounded border border-solid border-neutral-lighter trigger"
    >
      <template v-if="(selectedItems || []).length">
        <div class="flex-1 min-w-0 flex flex-wrap">
          <SelectedItemPills
            v-if="(selectedItems || []).length"
            :value="(selectedItems || []).map((i) => map[i] || i || map[0])"
            :use-popover="$attrs['use-popover']"
            variant="dropdown-trigger"
            :closable="!disabled"
            :locked-keys="lockedKeys"
            :disabled="!disabled"
            @close="(id) => handleRemoveTag(id)"
          />
        </div>
      </template>
      <div
        v-else
        class="text-neutral-light flex-1 label-list pl-2"
        style="height: 29px; line-height: 27px"
      >
        {{ effectivePlaceholder }}
      </div>
      <MIcon
        v-if="isActiveHover && allowClear && !disabled"
        type="fas"
        name="times-circle"
        size="sm"
        class="cursor-pointer text-neutral-light mx-1"
        @click.stop="$emit('change', [])"
      />
      <MIcon
        v-if="!isActiveHover && !disabled"
        type="fal"
        name="chevron-down"
        size="sm"
        class="cursor-pointer text-neutral-light mx-1"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import SelectedItemPills from './selected-item-pills.vue'

defineOptions({
  name: 'MultipleTrigger',
  inheritAttrs: false,
})

const props = defineProps({
  selectedItems: { type: [Array, Object], default: undefined },
  allowClear: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: undefined },
  textOnly: { type: Boolean, default: false },
  asTag: { type: Boolean, default: false },
  displayAllSelectedItemsPill: { type: Boolean, default: false },
  canRemoveSelectedItemsPill: { type: Boolean, default: false },
  options: { type: Array, required: true },
  inputClasses: { type: [String, Object, Array], default: undefined },
  triggerTagStyle: { type: Object, default: () => ({}) },
  // Values whose pill cannot be removed from the trigger.
  lockedKeys: { type: Array, default: () => [] },
})

const emit = defineEmits(['click', 'change'])

const triggerRef = ref(null)
const isActiveHover = ref(false)
const map = ref({})

const effectivePlaceholder = computed(() => props.placeholder || 'Select')

watch(
  () => props.options,
  (newOptions) => {
    const m = {}
    ;(newOptions || []).forEach((o) => {
      m[o.value || o.id || o.key || 0] = o
    })
    map.value = Object.freeze(m)
  },
  { immediate: true }
)

const handleKeyDown = ($event) => {
  // ' ' => spacebar
  if ($event instanceof KeyboardEvent && $event.key !== ' ') {
    return
  }
  triggerRef.value && triggerRef.value.click && triggerRef.value.click()
}

const handleClick = () => {
  if (props.disabled) {
    return
  }
  emit('click')
}

const handleMouseExit = () => {
  if (props.disabled) {
    return
  }
  isActiveHover.value = false
}

const handleMouseEnter = () => {
  if ((props.selectedItems || []).length) {
    isActiveHover.value = true
  }
}

const handleRemoveTag = (id) => {
  if (props.lockedKeys.includes(id)) {
    return
  }
  // Normalize current selection to array of primitive ids
  const currentIds = (props.selectedItems || []).map((i) =>
    i && typeof i === 'object' ? (i.id ?? i.value ?? i.key) : i
  )
  const next = currentIds.filter((val) => val !== id)
  emit('change', next)
}
</script>

<style lang="less" scoped>
.dropdown-multiple-trigger {
  .material-input {
    padding-right: 0;
    padding-left: 0;
    border: none;
  }

  & .trigger {
    background-color: var(--page-background-color);
  }
}

.disabled-trigger {
  padding: 5px 11px;
}
</style>
