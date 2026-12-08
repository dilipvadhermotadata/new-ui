<template>
  <component :is="asTable ? 'tbody' : 'div'" :class="{ 'flex flex-col': !asTable }">
    <template v-if="!asTable">
      <SortableList
        :model-value="value"
        :disabled="!sortable"
        item-key-prop="guid"
        v-bind="sortableProps"
        tag="div"
        @update="handleChangeOrder"
      >
        <template #item="{ item: currentItem }">
          <slot
            :item="currentItem"
            :index="value.indexOf(currentItem)"
            :is-first-item="value.indexOf(currentItem) === 0"
            :is-last-item="value.indexOf(currentItem) === value.length - 1"
            :total="value.length"
            :remove="() => removeItem(currentItem.guid)"
            :add="addItem"
            :update="(payload) => updateItem(payload, currentItem.guid)"
          >
            Please Provide item to render
          </slot>
        </template>
      </SortableList>
    </template>
    <template v-else>
      <template v-for="(currentItem, index) in value" :key="currentItem.guid">
        <slot
          :item="currentItem"
          :index="index"
          :is-first-item="index === 0"
          :is-last-item="index === value.length - 1"
          :total="value.length"
          :remove="() => removeItem(currentItem.guid)"
          :add="addItem"
          :update="(payload) => updateItem(payload, currentItem.guid)"
        >
          Please Provide item to render
        </slot>
      </template>
      <slot name="additional-rows"></slot>
    </template>
    <slot
      v-if="canAdd && !disabled && (maxItems ? maxItems > value.length : true)"
      name="add-item"
      :add="addItem"
    >
      <div class="mt-2">
        <MButton
          :aria-label="addBtnText"
          outline
          class="!flex justify-center"
          :size="buttonSize"
          @click="addItem"
        >
          <MIcon v-if="showIcon" class="mx-1" name="plus-circle" />
          {{ addBtnText }}
        </MButton>
      </div>
    </slot>
  </component>
</template>

<script setup>
import { computed } from 'vue'
import FindIndex from 'lodash/findIndex'
import { generateId } from '@/utils/id'
import SortableList from '@/components/sortable/sortable-list.vue'

defineOptions({
  name: 'MultipleFormItem',
})

const props = defineProps({
  disabled: { type: Boolean, default: false },
  modelValue: {
    type: [Array, String],
    default() {
      return []
    },
  },
  showIcon: { type: Boolean, default: true },
  addBtnText: { type: String, default: 'Add' },
  maxItems: { type: Number, default: undefined },
  buttonSize: { type: String, default: undefined },
  canAdd: { type: Boolean, default: true },
  asTable: { type: Boolean, default: false },
  sortable: { type: Boolean, default: false },
  sortableProps: {
    type: Object,
    default() {
      return {}
    },
  },
  sortKey: {
    type: String,
    default: 'order',
  },
  defaultData: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['update:modelValue', 'change', 'order-change'])

// Computed
const value = computed({
  get() {
    return props.modelValue || []
  },
  set(value) {
    emit('update:modelValue', value)
    emit('change', value)
  },
})

// Methods
const addItem = (payload = {}) => {
  if (props.maxItems && props.maxItems <= value.value.length) {
    return
  }
  const newItemOrder = value.value.length + 1
  const data = {
    ...payload,
    ...props.defaultData,
    ...(props.sortable ? { [props.sortKey]: newItemOrder } : {}),
  }
  const newValue = [...value.value, { guid: generateId(), ...data }]
  value.value = newValue
}

const removeItem = (guid) => {
  const newValue = value.value.filter((i) => guid !== i.guid)
  value.value = newValue
}

const updateItem = (updateValue, guid) => {
  const index = FindIndex(value.value, { guid })
  if (index !== -1) {
    const newValue = [
      ...value.value.slice(0, index),
      { ...value.value[index], ...updateValue },
      ...value.value.slice(index + 1),
    ]
    value.value = newValue
  }
}

const handleChangeOrder = ($event) => {
  const sortKey = props.sortKey
  const newValue = $event.items.map((i, index) => ({
    ...i,
    [sortKey]: index + 1,
  }))
  value.value = newValue
  emit('order-change', newValue)
}
</script>
