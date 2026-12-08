<template>
  <SortableList
    :model-value="modelValue"
    :child-key="childKey"
    :disabled="!sortable"
    :class="{
      'sortable-list': level === 1,
      'sortable-list-child': level !== 1,
    }"
    :group-name="`sortable-${level}`"
    :allow-drop="allowDrop"
    ghost-class="test"
    chosen-class="test"
    filter=".not-draggable"
    v-bind="$attrs"
    @update="handleItemsUpdated"
    @add="handleAddItem"
    @remove="handleRemoveItem"
  >
    <template #item="{ item, updateItem }">
      <slot
        name="item"
        :item="item"
        :update-children="(children) => handleChildrenChange(children, item)"
        :replace-children="(children) => handleChildrenReplace(children, item)"
        :update-item="updateItem"
        :toggle="() => handleItemExpand(item)"
        :can-add="level < maxLevel"
        :level="level"
        :parent="parent"
      >
        {{ item.name }}
      </slot>
      <NestedSortableList
        v-show="item.expanded && level < maxLevel"
        :model-value="item.children || []"
        :max-level="maxLevel"
        :sortable="sortable"
        :style="{ paddingLeft: `${levelMargin}px` }"
        :level="level + 1"
        :level-margin="levelMargin"
        :parent="item"
        :update-children="updateChildren"
        :allow-drop="allowDrop"
        v-bind="$attrs"
        @change="handleChildrenChange($event.items, item)"
        @move="(...args) => emit('move', ...args)"
        @add="(...args) => emit('add', ...args)"
        @remove="(...args) => emit('remove', ...args)"
      >
        <template #item="childSlotData">
          <slot
            name="item"
            v-bind="childSlotData"
            :toggle="() => handleItemExpand(childSlotData.item)"
            :update-children="(children) => handleChildrenChange(children, childSlotData.item)"
            :replace-children="
              (children, passedParent) => {
                handleChildrenReplace(children, passedParent || childSlotData.item)
              }
            "
          >
            {{ childSlotData.item.name }}
          </slot>
        </template>
        <template v-if="$slots['item-footer']" #item-footer="footerSlotData">
          <slot name="item-footer" v-bind="footerSlotData" />
        </template>
      </NestedSortableList>
      <!-- After the children, so a parent's own actions can close off its group. -->
      <slot name="item-footer" :item="item" :level="level" />
    </template>
  </SortableList>
</template>

<script setup>
import { nextTick } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import SortableList from './sortable-list.vue'

defineOptions({
  name: 'NestedSortableList',
})

const props = defineProps({
  sortable: { type: Boolean, required: true },
  modelValue: { type: Array, required: true },
  childKey: { type: String, default: 'children' },
  maxLevel: { type: Number, default: 3 },
  level: { type: Number, default: 1 },
  levelMargin: { type: Number, default: 30 },
  parent: { type: Object, default: undefined },
  updateChildren: { type: Function, required: true },
  allowDrop: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'move', 'add', 'remove'])

const handleItemsUpdated = ({ items, updatedItems }) => {
  emit('change', { items, updatedItems, parent: props.parent })
  emit('move', { items, updatedItems, parent: props.parent })
}

const handleAddItem = (event) => {
  const { item, index } = event
  const newData = [...props.modelValue.slice(0, index), item, ...props.modelValue.slice(index)]
  emit('change', { items: newData, parent: props.parent })
  emit('add', event, props.parent)
}

const handleRemoveItem = (event) => {
  const { item } = event
  const newData = props.modelValue.filter((i) => i.guid !== item.guid)
  emit('change', { items: newData, parent: props.parent })
  emit('remove', event, props.parent)
}

const handleChildrenReplace = (children, parent) => {
  parent.expanded = true
  parent.children = children
  nextTick()
}

const handleChildrenChange = (children, parent) => {
  const currentChildren = CloneDeep(parent.children)
  handleChildrenReplace(children, parent)
  props.updateChildren(children, parent).catch(() => {
    handleChildrenReplace(currentChildren, parent)
  })
}

const handleItemExpand = (item) => {
  item.expanded = !item.expanded
  nextTick()
}
</script>
