<template>
  <slot
    :activeItem="currentActiveItem"
    :editingItem="currentEditingItem"
    :activateItem="markItemAsActive"
    :resetActiveItem="resetActiveItem"
    :hideForm="hideForm"
    :create="showForm"
    :edit="editItem"
    :submitForm="handleSubmit"
    :remove="deleteItem"
    :processing="processing"
    :setProcessing="setProcessing"
    :resetForm="resetForm"
  />
</template>

<script setup>
import { ref, defineProps, defineEmits, defineExpose } from 'vue'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({
  name: 'FlotoCrud',
})

// props
const props = defineProps({
  pageSize: {
    type: Number,
    default: 25,
  },
  updateFn: {
    type: Function,
    default: null,
  },
  createFn: {
    type: Function,
    default: null,
  },
  deleteFn: {
    type: Function,
    default: null,
  },
  getFn: {
    type: Function,
    default: null,
  },
  defaultItem: {
    type: Object,
    default() {
      return {}
    },
  },
})

// emits
const emit = defineEmits(['form-hide'])

// refs
const currentActiveItem = ref(null)
const currentEditingItem = ref(null)
const processing = ref(false)

// methods
const showForm = (item = {}) => {
  currentEditingItem.value = CloneDeep(Object.assign({}, props.defaultItem, item))
}
const hideForm = () => {
  emit('form-hide')
  currentEditingItem.value = null
}

const handleSubmit = (item) => {
  if (!item) {
    throw new Error(
      'item is missing when form is submitted, please pass updated item to the submit function'
    )
  }
  if (item.id) {
    if (props.updateFn) {
      processing.value = true
      return props
        .updateFn(item)
        .then((data) => {
          hideForm()
          return data
        })
        .finally(() => (processing.value = false))
    } else {
      throw new Error('update function is missing')
    }
  } else {
    if (props.createFn) {
      processing.value = true
      return props
        .createFn(item)
        .then((data) => {
          hideForm()
          return data
        })
        .finally(() => (processing.value = false))
    } else {
      throw new Error('create function is missing')
    }
  }
}

const deleteItem = (item) => {
  if (props.deleteFn) {
    return props.deleteFn(item).then((data) => {
      if (currentActiveItem.value && currentActiveItem.value.id === item.id) {
        currentActiveItem.value = null
      }
      if (currentEditingItem.value && currentEditingItem.value.id === item.id) {
        currentEditingItem.value = null
      }
      return data
    })
  } else {
    throw new Error('delete function is missing')
  }
}

const editItem = (item) => {
  if (!item) {
    throw new Error('editing item is missing')
  }
  if (props.getFn) {
    return props.getFn(item).then((data) => {
      showForm(data)
    })
  } else {
    showForm(item)
  }
}

const markItemAsActive = (item) => {
  if (!item) {
    throw new Error('item to mark active is missing')
  }
  currentActiveItem.value = item
}

const resetActiveItem = () => {
  currentActiveItem.value = null
}

const getCurrentActiveItem = () => {
  return currentActiveItem.value
}

const setProcessing = (value) => {
  processing.value = value
}

const resetForm = (item = {}) => {
  currentEditingItem.value = CloneDeep(Object.assign({}, props.defaultItem, item))
}

defineExpose({
  getCurrentActiveItem,
  resetActiveItem,
  showForm,
  editItem,
  markItemAsActive,
})
</script>
