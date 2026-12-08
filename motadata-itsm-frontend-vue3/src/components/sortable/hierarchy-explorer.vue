<template>
  <div class="flex flex-col hierarchy-explorer">
    <div v-if="!addAtBottom" class="mb-4">
      <slot name="add-action" :add="handleAddItem" />
    </div>
    <slot name="before-list" />
    <NestedSortableList
      :model-value="data"
      :sortable="sortable"
      :max-level="maxLevel"
      :allow-drop="allowDrop"
      :update-children="handleChildrenChange"
      v-bind="$attrs"
      @change="handleItemsUpdated"
      @move="(event, parent) => emit('move', event, parent)"
      @add="(event, parent) => emit('add', event, parent)"
      @remove="(event, parent) => emit('remove', event, parent)"
    >
      <template #item="{ item, canAdd, updateChildren, replaceChildren, toggle, parent }">
        <div
          class="hierarchy-item flex items-center min-w-0"
          :class="{ 'cursor-move': sortable, 'mb-2': useMargin }"
        >
          <div
            class="title-container flex flex-1 items-center min-w-0"
            :class="{
              'with-bg': useBg,
              seperator: useSeparator,
              'active-item': activeItem && activeItem.id === item.id,
            }"
          >
            <div
              class="cursor-pointer font-semibold text-color"
              :class="{
                invisible: (item.children || []).length === 0,
                'bg-transparent': (item.children || []).length > 0 && !useBg,
                hidden: removeExpandIcon,
              }"
              size="lg"
              @click="toggle"
            >
              <MIcon
                class="mx-1"
                :name="`chevron-${item.expanded ? 'down' : isRtl ? 'left' : 'right'}`"
              />
            </div>
            <slot
              :item="item"
              :can-add="canAdd"
              :toggle="toggle"
              :parent="parent"
              :update="($event) => updateItem($event, parent, replaceChildren)"
              :add-children="($event) => handleAddChildren($event, item, replaceChildren)"
              :remove="
                () => handleRemove(item, parent, (children) => replaceChildren(children, parent))
              "
            />
          </div>
          <div class="ml-1">
            <slot
              name="item-add-action"
              :item="item"
              :can-add="canAdd"
              :add-children="($event) => handleAddChildren($event, item, replaceChildren)"
            />
          </div>
        </div>
      </template>
      <template v-if="$slots['item-footer']" #item-footer="footerSlotData">
        <slot name="item-footer" v-bind="footerSlotData" />
      </template>
    </NestedSortableList>
    <slot name="after-list" />
    <div v-if="addAtBottom" class="mt-4">
      <slot name="add-action" :add="handleAddItem" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import SortBy from 'lodash/sortBy'
import Omit from 'lodash/omit'
import FindIndex from 'lodash/findIndex'
import NestedSortableList from '@/components/sortable/nested-sortable-list.vue'
import { useAuthComputed } from '@/state/auth/helpers'

defineOptions({
  name: 'HierarchyExplorer',
})

const props = defineProps({
  sortable: { type: Boolean, default: true },
  useBg: { type: Boolean, default: true },
  useMargin: { type: Boolean, default: true },
  activeItem: { type: Object, default: undefined },
  containerClasses: { type: String, default: undefined },
  useSeparator: { type: Boolean, default: false },
  addAtBottom: { type: Boolean, default: false },
  defaultValue: { type: Array, required: true },
  addFn: { type: Function, default: undefined },
  removeFn: { type: Function, default: undefined },
  bulkUpdateFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  maxLevel: { type: Number, default: 3 },
  removeExpandIcon: { type: Boolean, default: false },
  syncData: { type: Boolean, default: true },
  notifyParent: { type: Boolean, default: false },
  modelValue: { type: Array, default: () => [] },
  allowDrop: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'change', 'move', 'add', 'remove'])

const { isRtl } = useAuthComputed()

const formData = ref(props.defaultValue)

watch(
  () => props.defaultValue,
  (newValue) => {
    if (!props.notifyParent) {
      formData.value = newValue
    }
  }
)

const data = computed({
  get() {
    if (props.notifyParent) {
      return props.modelValue
    }
    return formData.value
  },
  set(value) {
    if (props.notifyParent) {
      emit('update:modelValue', value)
      emit('change', value)
    } else {
      formData.value = value
    }
  },
})

const handleItemsUpdated = (event) => {
  const { items } = event
  if (props.notifyParent) {
    return
  }
  if (!props.bulkUpdateFn) {
    throw new Error('Bulk update function is not provided')
  }
  props.bulkUpdateFn(items).then((response) => {
    if (props.notifyParent) {
      return (data.value = response)
    }
    data.value = items
  })
}

const handleAddItem = (itemData) => {
  if (!props.addFn) {
    throw new Error('Add function is not provided')
  }
  return props.addFn(itemData).then((responseData) => {
    data.value = SortBy([...data.value, ...responseData], 'order')
  })
}

const handleAddChildren = (children, item, updateChildrenFn) => {
  if (!props.addFn) {
    throw new Error('Add function is not provided')
  }
  return props.addFn(children, item).then((responseData) => {
    const allChildren = SortBy([...responseData, ...(item.children || [])], 'order')
    updateChildrenFn(allChildren)
  })
}

const handleRemove = (item, parent, updateChildrenFn) => {
  if (!props.removeFn) {
    throw new Error('Remove function is not provided')
  }
  return props.removeFn(item).then(() => {
    if (parent) {
      updateChildrenFn(parent.children.filter((c) => c.id !== item.id))
    } else {
      // root level item removed
      data.value = data.value.filter((c) => c.id !== item.id)
    }
  })
}

const handleChildrenChange = (children, parent) => {
  if (!props.bulkUpdateFn) {
    throw new Error('Bulk update function is not provider')
  }
  return props.bulkUpdateFn(children, parent).then((response) => {
    if (props.notifyParent) {
      data.value = response
    }
  })
}

const updateItem = (item, parent, updateChildrenFn) => {
  if (!props.updateFn) {
    throw new Error('Update function is not provider')
  }
  // pass `data` for latest data when sync-data is false
  return props.updateFn(item, data.value).then((responseData) => {
    if (props.syncData) {
      if (parent) {
        const childrenIndex = FindIndex(parent.children, { id: item.id })
        const updatedChildren = [
          ...parent.children.slice(0, childrenIndex),
          {
            ...parent.children[childrenIndex],
            ...Omit(responseData, ['children']),
          },
          ...parent.children.slice(childrenIndex + 1),
        ]
        updateChildrenFn(updatedChildren, parent)
      } else {
        const index = FindIndex(data.value, { id: item.id })
        data.value = [
          ...data.value.slice(0, index),
          { ...data.value[index], ...Omit(responseData, ['children']) },
          ...data.value.slice(index + 1),
        ]
      }
    }
  })
}
</script>

<style lang="less" scoped>
.text-color {
  color: var(--page-text-color);
}
</style>
