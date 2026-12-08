<template>
  <VueDraggable
    :model-value="modelValue"
    :group="{ name: groupName, put: putFn }"
    :animation="150"
    :fallback-on-body="true"
    :swap-threshold="0.65"
    :ghost-class="ghostClass"
    :disabled="disabled"
    :chosen-class="chosenClass"
    :clone="keepIdentity"
    :tag="tag"
    @update="handleMove"
    @add="handleAdd"
    @remove="handleRemove"
    @start="handleDragStart"
    @end="handleDragEnd"
  >
    <component
      :is="tag === 'tbody' ? 'tr' : tag == 'div' ? 'div' : 'li'"
      v-for="(element, index) in modelValue"
      :id="`column-selection-${element.name || element.text || element.label}`"
      :key="element[itemKeyProp] || element.id || element.guid || element.key"
      :class="tag === 'tbody' ? '' : 'sortable-item'"
    >
      <slot :item="element" :index="index" name="item" :update-item="handleUpdateItem" />
    </component>
  </VueDraggable>
</template>

<script setup>
import { nextTick } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import FindIndex from 'lodash/findIndex'
import { VueDraggable } from 'vue-draggable-plus'
import { move } from '@utils/arr'

const props = defineProps({
  disabled: { type: Boolean, default: false },
  modelValue: { type: Array, required: true },
  childKey: { type: String, default: 'children' },
  groupName: { type: String, default: 'sortable' },
  ghostClass: { type: String, default: undefined },
  chosenClass: { type: String, default: undefined },
  tag: { type: String, default: 'ul' },
  allowDrop: { type: Boolean, default: true },
  itemKeyProp: { type: String, default: 'id' },
})

const emit = defineEmits([
  'update:modelValue',
  'change',
  'update',
  'add',
  'remove',
  'drag-start',
  'drag-end',
])

const putFn = () => {
  if (props.allowDrop) {
    return true
  }
  return false
}

// vue-draggable-plus deep-clones dragged items by default; vuedraggable handed over
// the original object, and consumers rely on that identity.
const keepIdentity = (element) => element

const handleMove = ({ oldDraggableIndex: oldIndex, newDraggableIndex: newIndex, data: item }) => {
  const newData = move(CloneDeep(props.modelValue), oldIndex, newIndex)
  const updatedData = newData.slice(Math.min(oldIndex, newIndex), Math.max(newIndex, oldIndex) + 1)
  emit('update:modelValue', newData)
  emit('change', newData)
  emit('update', {
    items: newData,
    updatedItems: updatedData,
    oldData: props.modelValue,
    index: newIndex,
    item,
  })
}

const handleAdd = ({ clonedData, newDraggableIndex }) => {
  emit('add', { item: clonedData, index: newDraggableIndex })
}

const handleRemove = ({ data, oldDraggableIndex }) => {
  nextTick(() => {
    emit('remove', { item: data, index: oldDraggableIndex })
  })
}

const handleDragStart = ($event) => {
  emit('drag-start', $event)
}

const handleDragEnd = ($event) => {
  emit('drag-end', $event)
}

const handleUpdateItem = (item) => {
  const index = FindIndex(props.modelValue, { guid: item.guid })
  const updatedItems = [
    ...props.modelValue.slice(0, index),
    item,
    ...props.modelValue.slice(index + 1),
  ]
  emit('update:modelValue', updatedItems)
  emit('change', updatedItems)
  emit('update', { items: updatedItems, updatedItems: [item] })
}
</script>

<style lang="less">
ul.sortable-list {
  padding: 0;
  margin: 0;
  list-style: none;
}
</style>
