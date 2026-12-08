<template>
  <MCheckboxGroup :model-value="selectedColumns" class="w-full">
    <RecycleScroller
      v-if="currentColumns.length > VIRTUALIZE_THRESHOLD"
      :items="currentColumns"
      :item-size="36"
      key-field="key"
      :emit-update="false"
      class="value-selection-scroller w-full"
    >
      <template #default="{ item }">
        <MRow :id="item.key" class="p-1 w-full">
          <MCol :span="24" class="!w-full">
            <MCheckbox
              :disabled="disabled || isCheckboxDisabled(item.key)"
              :value="item.key"
              @change="handleChange($event, item.key)"
            >
              <span class="value-row-text" :title="item.text">{{ item.text }}</span>
            </MCheckbox>
          </MCol>
        </MRow>
      </template>
    </RecycleScroller>
    <TransitionGroup v-else name="placeholder" tag="div" class="w-full">
      <MRow
        v-for="(column, index) in currentColumns"
        :id="column.key"
        :key="column.key"
        class="p-1 w-full"
        :class="{
          // 'bg-neutral-lightest': index % 2 === 0,
          'my-2': index !== 0 && index !== currentColumns.length - 1,
        }"
      >
        <MCol :span="24" class="!w-full">
          <MCheckbox
            :disabled="disabled || isCheckboxDisabled(column.key)"
            :value="column.key"
            @change="handleChange($event, column.key)"
          >
            {{ column.text }}
          </MCheckbox>
        </MCol>
      </MRow>
    </TransitionGroup>
  </MCheckboxGroup>
</template>

<script setup>
import { computed } from 'vue'
import { searchList } from '@/utils/arr'
import Uniq from 'lodash/uniq'

defineOptions({
  name: 'ColumnSelectionList',
})

// ponytail: below this, plain render is cheaper than a virtual scroller
const VIRTUALIZE_THRESHOLD = 100

// Props
const props = defineProps({
  modelValue: { type: Array, default: undefined },
  columns: { type: Array, required: true },
  query: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  collapsibleColumnSelection: { type: Boolean, default: false },
  allColumns: { type: Array, default: undefined },
  maxSelection: { type: Number, default: undefined },
})

// Emits
const emit = defineEmits(['update:model-value'])

// Computed
const currentColumns = computed(() => {
  if (!props.query || props.collapsibleColumnSelection) {
    return props.columns
  }
  return searchList(props.columns, props.query, 'text')
})

const columnKeys = computed(() => {
  if (props.allColumns) {
    return props.allColumns.map(({ key }) => key)
  }
  return props.columns.map(({ key }) => key)
})

const selectedColumns = computed({
  get() {
    // never undefined — an undefined value makes ant's checkbox group uncontrolled,
    // so it retains stale internal checks (e.g. excluded lists with no bound model)
    return props.modelValue || []
  },
  set(value) {
    emit('update:model-value', Uniq(value))
  },
})

// Methods
const isCheckboxDisabled = (key) => {
  if (props.maxSelection === undefined) return false
  const selected = props.modelValue || []
  if (selected.indexOf(key) !== -1) return false
  return selected.length >= props.maxSelection
}

const handleChange = (isChecked, key) => {
  if (isChecked) {
    if (isCheckboxDisabled(key)) return
    selectedColumns.value = [...(props.modelValue || []), key]
  } else {
    selectedColumns.value = selectedColumns.value.filter((c) => c !== key)
  }
}
</script>

<style scoped>
.value-selection-scroller {
  max-height: calc(100vh - 320px);
  min-height: 30vh;
  overflow-y: auto;
}
/* fixed 36px rows need single-line text; title attr keeps long names readable */
.value-row-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}
</style>
