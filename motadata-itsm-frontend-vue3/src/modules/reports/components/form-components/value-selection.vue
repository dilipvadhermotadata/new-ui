<template>
  <MRow>
    <MCol>
      <slot name="before-content" />
      <MCheckbox
        class="!my-2"
        :checked="availableValues.length === selectedValues.length"
        @change="handleSelectAll($event)"
      >
        <div class="ml-1">
          {{ t('select_all') }}
        </div>
      </MCheckbox>
      <h5 class="text-primary">
        {{ t(`reportModule.selected_${type}`) }}
      </h5>
      <VirtualSortableList
        :model-value="selectedValues"
        tag="div"
        handle=".drag-handle"
        :disabled="sortable === false || disabled"
        class="ant-dropdown-menu"
        style="box-shadow: none"
        @update:model-value="handleOrderChange"
      >
        <template #item="{ item }">
          <div :id="item" :key="item" class="ant-dropdown-menu-item scroll-dropdown-menu-item">
            <MIcon
              v-if="sortable && !disabled"
              name="arrows"
              class="cursor-move drag-handle mr-2"
            />
            <MCheckbox
              :disabled="selectedValues.length === 1 || disabled"
              checked
              @change="changeSelectedValue($event, item)"
            >
              {{ findName(item) ? findName(item) : '' }}
              <span v-if="!findName(item)" class="md-text-base font-light text-neutral-light">
                {{ t(`reportModule.deleted_${type}`) }}
              </span>
            </MCheckbox>
          </div>
        </template>
      </VirtualSortableList>
      <MDivider class="!my-2" />
      <h5 class="text-primary">
        {{ t(`reportModule.excluded_${type}`) }}
      </h5>
      <MInput v-model="query" auto-focus class="search-box !my-4" :placeholder="t('search')">
        <template #prefix>
          <MIcon name="search" />
        </template>
      </MInput>
      <div class="w-full">
        <ColumnSelectionList
          :columns="remainingValues"
          :disabled="disabled"
          :query="query"
          @update:model-value="changeSelectedValue(true, $event[0])"
        />
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import VirtualSortableList from '@components/sortable/virtual-sortable-list.vue'
import ColumnSelectionList from './column-selection-list.vue'

defineOptions({ name: 'ValueSelection' })

const { t } = useI18n()

const props = defineProps({
  availableValues: { type: Array, required: true },
  disabled: { type: Boolean, default: false },
  modelValue: { type: Array, default: undefined },
  sortable: { type: Boolean, default: false },
  type: { type: String, default: 'values' },
})

const emit = defineEmits(['update:model-value'])

const query = ref('')

const selectedValues = computed({
  get() {
    if ((props.modelValue || []).length) {
      return props.modelValue
    }
    return props.availableValues.map((c) => c.key)
  },
  set(v) {
    emit('update:model-value', v)
  },
})

// O(1) name lookup — findName runs twice per selected row, so a plain .find()
// was O(n²) and the main cause of the drawer freeze on large lists.
const nameByKey = computed(() => {
  const map = new Map()
  for (const c of props.availableValues) map.set(c.key, c.text)
  return map
})

const remainingValues = computed(() => {
  const selected = new Set(selectedValues.value)
  return props.availableValues.filter((c) => !selected.has(c.key))
})

function findName(key) {
  return nameByKey.value.get(key)
}

function handleOrderChange(items) {
  selectedValues.value = items
}

function changeSelectedValue(isSelected, value) {
  if (isSelected) {
    selectedValues.value = [...selectedValues.value, value]
  } else {
    selectedValues.value = selectedValues.value.filter((c) => c !== value)
  }
}

function handleSelectAll(isSelected) {
  if (isSelected) {
    selectedValues.value = props.availableValues.map((c) => c.key)
  } else {
    selectedValues.value = props.availableValues.slice(0, 1).map((c) => c.key)
  }
}
</script>

<style scoped>
.ant-dropdown-menu-item:hover {
  background: unset;
}
</style>
