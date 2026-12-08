<template>
  <div class="flex flex-col min-w-0" :style="{ gap: '2px' }">
    <slot v-if="showNoData && options.length <= 0" name="no-data">
      <FlotoNoData v-if="showNoData && options.length <= 0" size="small" />
    </slot>
    <div
      v-for="option in options"
      :key="option.key || option.value || option.id"
      class="tree-single-item"
    >
      <div class="flex items-center item-container">
        <div class="item-text flex-grow rounded" :class="{ active: isSelected(option) }">
          <slot name="item" :item="option" :select="() => handleChange(option)">
            <div
              class="cursor-pointer flex items-center py-1 pl-2 pr-1 rounded justify-between"
              :style="{ margin: '2px 0px', height: 'auto' }"
              @click="handleChange(option)"
            >
              <MTooltip>
                <template v-slot:trigger>
                  {{ option.text || option.name || option.label }}
                </template>
                {{ option.text || option.name || option.label }}
              </MTooltip>
              <MIcon v-if="isSelected(option)" name="check" class="text-primary" />
            </div>
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'DropdownItemList',
})

// Props
const props = defineProps({
  modelValue: { type: [Number, Array, String], default: undefined },
  multiple: { type: Boolean, default: false },
  showNoData: { type: Boolean, default: true },
  levelMargin: { type: Number, default: 10 },
  level: { type: Number, default: 0 },
  options: {
    type: Array,
    default() {
      return []
    },
  },
})

// Emits
const emit = defineEmits(['update:model-value'])

// Composables
const { t } = useI18n()

// Methods
const handleChange = (option) => {
  const key = option.key || option.value || option.id
  const value = props.multiple ? props.modelValue || [] : props.modelValue
  emit('update:model-value', Array.isArray(value) ? [...value, key] : key)
}

const isSelected = (option) => {
  const key = option.key || option.value || option.id
  const value = props.modelValue
  if (!value) {
    return false
  }
  return Array.isArray(value) ? value.indexOf(key) >= 0 : value === key
}
</script>

<style lang="less" scoped>
.tree-single-item {
  .item-text:hover,
  .item-text.active {
    color: var(--dropdown-selected-text);
    background: var(--dropdown-hover-bg);
  }
}
</style>
