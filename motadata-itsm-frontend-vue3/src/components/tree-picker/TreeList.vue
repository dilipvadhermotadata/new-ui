<template>
  <div>
    <slot v-if="showNoData && options.length <= 0" name="no-data">
      <div class="text-center text-gray-500 py-4">No data available</div>
    </slot>

    <MarkedContent
      v-for="(option, index) in options"
      :key="option.id || index"
      :content="option.name"
      :highlight-term="highlightTerm"
    >
      <div
        :id="`tree-option-${option.id}`"
        class="tree-option-item"
        :class="{
          selected: isSelected(option),
          disabled: isDisabled(option),
          'cursor-pointer': !isDisabled(option),
          'opacity-50': isDisabled(option),
        }"
        :tabindex="isDisabled(option) ? -1 : index === 0 && level === 0 ? 0 : -1"
        role="treeitem"
        :aria-selected="isSelected(option)"
        :aria-expanded="option.expanded"
        :aria-level="level + 1"
        @click="handleOptionClick(option)"
        @keydown="handleKeyDown"
      >
        <div class="flex items-center py-1 px-2 hover:bg-gray-100 rounded">
          <!-- Expand/Collapse Icon -->
          <div
            v-if="(option.children || []).length"
            class="w-4 h-4 mr-2 cursor-pointer flex items-center justify-center"
            @click.stop="toggleExpanded(option)"
          >
            <slot v-if="option.expanded" name="collapse-icon">
              <MIcon
                name="caret-right"
                class="w-3 h-3 text-gray-500 transition-transform rotate-90"
              />
            </slot>
            <slot v-else name="expand-icon">
              <MIcon name="caret-right" class="w-3 h-3 text-gray-500 transition-transform" />
            </slot>
          </div>
          <div v-else class="w-4 h-4 mr-2"></div>

          <!-- Selection Checkbox/Radio for multiple/single selection -->
          <div class="mr-2">
            <input
              v-if="multiple"
              type="checkbox"
              :checked="isSelected(option)"
              :disabled="isDisabled(option)"
              class="rounded text-blue-600 focus:ring-blue-500"
              @change="handleSelectionChange(option)"
              @click.stop
            />
            <input
              v-else
              type="radio"
              :checked="isSelected(option)"
              :disabled="isDisabled(option)"
              :name="`tree-radio-${level}`"
              class="text-blue-600 focus:ring-blue-500"
              @change="handleSelectionChange(option)"
              @click.stop
            />
          </div>

          <!-- Item Content Slot -->
          <div class="flex-1 min-w-0">
            <slot name="item" :item="option" :select="() => handleOptionClick(option)">
              <div class="flex items-center">
                <BaseDot v-if="option.color" class="mr-2" :bg="option.color" />
                <span class="truncate" :title="option.name">
                  {{ option.name }}
                </span>
              </div>
            </slot>
          </div>
        </div>

        <!-- Children Nodes (if any) -->
        <div
          v-if="(option.children || []).length && option.expanded"
          :style="{ '--level-margin': `${levelMargin}px` }"
          :class="isRtl ? 'mr-10' : 'tree-list-children'"
        >
          <TreeList
            v-bind="$attrs"
            :multiple="multiple"
            :highlight-term="highlightTerm"
            :show-no-data="showNoData"
            :level="level + 1"
            :options="option.children"
            :level-margin="levelMargin"
            :only-leaf-node-selectable="onlyLeafNodeSelectable"
            :value="value"
            :is-child-node="false"
            @change="$emit('change', $event)"
          >
            <template #item="{ item, select }">
              <slot name="item" :item="item" :select="select" :disabled="onlyLeafNodeSelectable">
              </slot>
            </template>
          </TreeList>
        </div>
      </div>
    </MarkedContent>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { keyEvents } from '../../utils/keyevents'
import MarkedContent from './MarkedContent.vue'
import BaseDot from '../_base-dot.vue'

defineOptions({
  name: 'TreeList',
  inheritAttrs: false,
})

const props = defineProps({
  highlightTerm: { type: String, default: undefined },
  value: { type: [Number, Array, String], default: undefined },
  multiple: { type: Boolean, default: false },
  showNoData: { type: Boolean, default: true },
  levelMargin: { type: Number, default: 20 },
  level: { type: Number, default: 0 },
  options: { type: Array, default: () => [] },
  isChildNode: { type: Boolean, default: true },
  onlyLeafNodeSelectable: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

// Reactive state
const focusedNode = ref(null)

// Computed properties
const isRtl = computed(() => {
  // You can inject RTL context or get from global state
  return false // Default to LTR
})

const getVisibleOptions = computed(() => {
  return flattenOptions(props.options)
})

// Methods
const handleModelUpdate = (v) => {
  emit('update:modelValue', v)
}

const handleOptionClick = (option) => {
  if (isDisabled(option)) {
    return
  }

  handleChange(option)
}

const handleSelectionChange = (option) => {
  if (isDisabled(option)) {
    return
  }

  handleChange(option)
}

const handleChange = (option) => {
  if (isDisabled(option)) {
    return
  }

  if (props.multiple) {
    const currentValue = Array.isArray(props.value) ? props.value : []
    const optionId = option.id

    if (isSelected(option)) {
      const newValue = currentValue.filter((id) => id !== optionId)
      handleModelUpdate(newValue)
    } else {
      const v = [...(currentValue || []), optionId]
      handleModelUpdate(v)
    }
  } else {
    if (isSelected(option)) {
      return
    }
    handleModelUpdate(option.id)
  }
}

const flattenOptions = (options, result = []) => {
  for (let option of options) {
    result.push(option) // Add the current option
    if (option.children && option.expanded) {
      flattenOptions(option.children, result) // Recursively add children
    }
  }
  return result
}

const isSelected = (option) => {
  const value = props.value
  if (!value) {
    return false
  }
  return Array.isArray(value) ? value.indexOf(option.id) >= 0 : value === option.id
}

const isDisabled = (option) => {
  return (option.children || []).length && props.onlyLeafNodeSelectable
}

const toggleExpanded = (option) => {
  // Toggle the expanded state
  option.expanded = !option.expanded
}

const findOptionById = (id) => {
  const allOptions = getVisibleOptions.value
  return allOptions.find((opt) => `tree-option-${opt.id}` === id)
}

const focusOption = (option) => {
  const element = document.getElementById(`tree-option-${option.id}`)
  if (element) {
    // Update tabindex for proper focus management
    const allTreeItems = document.querySelectorAll('[role="treeitem"]')
    allTreeItems.forEach((item) => item.setAttribute('tabindex', '-1'))
    element.setAttribute('tabindex', '0')
    element.focus()
    focusedNode.value = option
  }
}

// Handle Arrow Key navigation (Left, Right, Up, Down)
const handleKeyDown = (event) => {
  // Always handle keyboard navigation, not just for child nodes
  const focusedElement = document.activeElement
  const focusedOptionId = focusedElement?.id
  const focusedOption = findOptionById(focusedOptionId)

  if (!focusedOption) return

  const visibleOptions = getVisibleOptions.value
  const currentIndex = visibleOptions.findIndex((opt) => opt === focusedOption)

  if (event.key === keyEvents.ARROW_DOWN) {
    // Navigate to the next visible option
    const nextOption = visibleOptions[currentIndex + 1]
    if (nextOption) {
      focusOption(nextOption)
    }
    event.preventDefault()
  } else if (event.key === keyEvents.ARROW_UP) {
    // Navigate to the previous visible option
    const prevOption = visibleOptions[currentIndex - 1]
    if (prevOption) {
      focusOption(prevOption)
    }
    event.preventDefault()
  } else if (event.key === keyEvents.ARROW_RIGHT) {
    // Expand the current option if it has children and is not expanded
    if ((focusedOption.children || []).length && !focusedOption.expanded) {
      toggleExpanded(focusedOption)
    }
    event.preventDefault()
  } else if (event.key === keyEvents.ARROW_LEFT) {
    // Collapse the current option if it has children and is expanded
    if ((focusedOption.children || []).length && focusedOption.expanded) {
      toggleExpanded(focusedOption)
    }
    event.preventDefault()
  } else if (event.key === keyEvents.ENTER || event.key === keyEvents.SPACE) {
    // Select the current option
    handleOptionClick(focusedOption)
    event.preventDefault()
  }
}
</script>

<style scoped>
.tree-option-item {
  outline: none;
}

.tree-option-item.disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.tree-list-children {
  margin-left: var(--level-margin);
}
</style>
