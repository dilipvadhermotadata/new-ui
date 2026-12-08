<template>
  <MMenu class="dropdown-picker-menu">
    <!-- Directories like Assignee run to 1k+ entries. Rendering them all costs ~13 DOM
         nodes each plus an Ant Menu ResizeObserver per row, so window them instead. -->
    <DynamicScroller
      v-if="isVirtualized"
      :items="scrollerItems"
      :min-item-size="34"
      key-field="_vkey"
      :emit-update="false"
      class="dropdown-values-scroller"
    >
      <template #default="{ item, index, active }">
        <DynamicScrollerItem
          :item="item"
          :active="active"
          :size-dependencies="[item.text || item.name || item.label]"
          :data-index="index"
        >
          <div class="ant-menu-item min-w-0">
            <DropdownValueRow
              :option="item"
              :checked="isItemChecked(optionValue(item))"
              :selection-component="selectionComponent"
              :event="event"
              @toggle="toggleItem"
            />
          </div>
        </DynamicScrollerItem>
      </template>
    </DynamicScroller>

    <template v-else>
      <MMenuItem
        v-for="option in optionsComputed"
        :key="`${option.key || option.id || option.value}`"
        class="min-w-0"
      >
        <DropdownValueRow
          :option="option"
          :checked="isItemChecked(optionValue(option))"
          :selection-component="selectionComponent"
          :event="event"
          @toggle="toggleItem"
        />
      </MMenuItem>
    </template>

    <MMenuItem v-if="optionsComputed.length === 0" class="cursor-default">
      <FlotoNoData :col-size="8" />
    </MMenuItem>
  </MMenu>
</template>

<script setup>
import { computed, watch } from 'vue'
import DropdownValueRow from './dropdown-value-row.vue'

defineOptions({
  name: 'DropdownValues',
})

// Below this the plain menu is cheaper than a scroll viewport, and every list
// this small already renders instantly.
const VIRTUALIZE_THRESHOLD = 50

// Props
const props = defineProps({
  modelValue: { type: [Array, String, Boolean], default: undefined },
  options: { type: Array, required: true },
  singleValueSelection: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// Computed
const optionsComputed = computed(() => {
  if (props.singleValueSelection) {
    return props.options.filter((o) => o.singleValueSelection)
  }
  return props.options.filter((o) => !o.singleValueSelection)
})

const isVirtualized = computed(() => optionsComputed.value.length > VIRTUALIZE_THRESHOLD)

// DynamicScroller needs one stable key field, but options carry key, id or value.
const scrollerItems = computed(() =>
  optionsComputed.value.map((option, index) => ({
    ...option,
    _vkey: `${optionValue(option) ?? index}`,
  }))
)

const selectionComponent = computed(() => {
  if (props.singleValueSelection) {
    return 'MRadio'
  }
  return 'MCheckbox'
})

const event = computed(() => {
  if (props.singleValueSelection) {
    return 'click'
  }
  return 'change'
})

// Watchers
watch(
  () => props.singleValueSelection,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      emit('update:modelValue', undefined)
      emit('change', undefined)
    }
  }
)

// Methods
function optionValue(option) {
  if ('key' in option) return option.key
  if ('id' in option) return option.id
  return option.value
}

const isItemChecked = (v) => {
  if (props.singleValueSelection) {
    return props.modelValue === v
  }
  return (props.modelValue || []).includes(v)
}

const toggleItem = (v) => {
  if (props.singleValueSelection) {
    emit('update:modelValue', v)
    emit('change', v)
  } else {
    if ((props.modelValue || []).includes(v)) {
      const newValue = (props.modelValue || []).filter((value) => value !== v)
      emit('update:modelValue', newValue)
      emit('change', newValue)
    } else {
      const newValue = [...(props.modelValue || []), v]
      emit('update:modelValue', newValue)
      emit('change', newValue)
    }
  }
}
</script>

<style scoped>
/* The popup caps at 40vh and the operator + search header above us takes ~72px.
   Subtracting it keeps the popup on one scrollbar instead of nesting two. */
.dropdown-values-scroller {
  height: calc(40vh - 5.5rem);
  min-height: 180px;
  min-width: 300px;
}
</style>
