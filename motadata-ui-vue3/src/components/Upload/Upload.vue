<template>
  <a-upload
    :accept="props.accept"
    :action="props.action"
    :beforeUpload="props.beforeUpload"
    :customRequest="props.customRequest"
    :data="props.data"
    :directory="props.directory"
    :disabled="props.disabled"
    :headers="props.headers"
    :listType="props.listType"
    :multiple="props.multiple"
    :name="props.name"
    :openFileDialogOnClick="props.openFileDialogOnClick"
    :remove="handleRemove"
    :showUploadList="props.showUploadList"
    :withCredentials="props.withCredentials"
    @change="handleChange"
    @preview="handlePreview"
    v-bind="attrs"
  >
    <slot />
  </a-upload>
</template>

<script setup>
import { Upload as AUpload } from 'ant-design-vue'
import { computed } from 'vue'

defineOptions({
  name: 'MUpload',
  inheritAttrs: false,
})

const props = defineProps({
  accept: String,
  action: [String, Function],
  directory: Boolean,
  beforeUpload: Function,
  customRequest: Function,
  data: [Object, Function],
  defaultFileList: Array,
  disabled: Boolean,
  headers: Object,
  listType: {
    type: String,
    default: 'text',
  },
  multiple: {
    type: Boolean,
    default: false,
  },
  name: String,
  showUploadList: {
    type: [Boolean, Object],
    default: true,
  },
  withCredentials: Boolean,
  openFileDialogOnClick: {
    type: Boolean,
    default: true,
  },
  remove: Function,
  fileList: Array,
  confirmBeforeRemove: {
    type: Boolean,
    default: false,
  },
})


const emit = defineEmits(['change', 'preview', 'remove'])

const attrs = computed(() => {
  const attrs = {}
  if ((props.fileList || []).length) {
    attrs.fileList = props.fileList
  }
  if ((props.defaultFileList || []).length) {
    attrs.defaultFileList = props.defaultFileList
  }
  return attrs
})

const handleChange = (result) => {
  emit('change', result)
}

const handlePreview = (file) => {
  emit('preview', file)
}

const handleRemove = (file) => {
  emit('remove', file)
  return true
}
</script>
