<template>
  <a-tree-select
    :allowClear="props.allowClear"
    :getPopupContainer="getContainer"
    :disabled="props.disabled"
    :popupClassName="withOverlayClass(props.dropdownClassName)"
    :dropdownMatchSelectWidth="props.dropdownMatchSelectWidth"
    :dropdownStyle="props.dropdownStyle"
    :filterTreeNode="props.filterTreeNode"
    :labelInValue="labelInValue"
    :loadData="loadData"
    :multiple="multiple"
    :placeholder="placeholder"
    :showCheckedStrategy="strategy"
    :showSearch="showSearch"
    :size="size"
    :treeCheckable="treeCheckable"
    :treeData="options"
    :treeNodeFilterProp="treeNodeFilterProp"
    :treeNodeLabelProp="treeNodeLabelProp"
    :value="modelValue"
    @change="onChange"
  >
    <template #suffixIcon>
      <slot name="suffixIcon">
        <MIcon name="chevron-down" class="text-neutral-light" />
      </slot>
    </template>
    <template #clearIcon>
      <slot name="clearIcon">
        <MIcon name="times-circle"   />
      </slot>
    </template>
  </a-tree-select>
</template>

<script setup>
import { TreeSelect as ATreeSelect } from 'ant-design-vue'
import { withOverlayClass } from '../../composables/overlayClass'

defineOptions({
  name: 'MTreeSelect',
})

const props = defineProps({
  modelValue: {
    type: [String, Array, Number],
  },
  options: {
    required: true,
    type: Array,
  },
  allowClear: {
    type: Boolean,
    default: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  dropdownClassName: {
    type: String,
  },
  dropdownMatchSelectWidth: {
    type: Boolean,
    default: false,
  },
  dropdownStyle: {
    type: Object,
  },
  filterTreeNode: {
    type: [Boolean, Function],
  },
  labelInValue: {
    type: Boolean,
  },
  loadData: {
    type: Function,
  },
  multiple: {
    type: Boolean,
  },
  treeCheckable: {
    type: Boolean,
  },
  placeholder: {
    type: String,
    default: 'Select',
  },
  showSearch: {
    type: Boolean,
    default: true,
  },
  size: {
    type: String,
  },
  treeNodeLabelProp: {
    type: String,
    default: 'label',
  },
  treeNodeFilterProp: {
    type: String,
    default: 'label',
  },
  getPopupContainer: {
    type: Function,
  },
})

const emit = defineEmits(['change'])

const strategy = ATreeSelect.SHOW_ALL

const getContainer = () => {
  const element = props.getPopupContainer ? props.getPopupContainer() : document.querySelector('.__panel')
  return element || document.body
}

const onChange = (value) => {
  emit('change', value)
}
</script>
