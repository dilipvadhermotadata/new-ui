<template>
  <a-select
    :getPopupContainer="getContainer"
    :allowClear="props.allowClear"
    :autoClearSearchValue="props.autoClearSearchValue"
    :autoFocus="props.autoFocus"
    :defaultActiveFirstOption="props.defaultActiveFirstOption"
    :defaultValue="props.defaultValue"
    :disabled="props.disabled"
    :dropdownClassName="withOverlayClass(props.dropdownClassName)"
    :dropdownMatchSelectWidth="props.dropdownMatchSelectWidth"
    :dropdownStyle="props.dropdownStyle"
    :filterOption="props.filterOption"
    :firstActiveValue="props.firstActiveValue"
    :labelInValue="props.labelInValue"
    :loading="props.loading"
    :maxTagCount="props.maxTagCount"
    :mode="props.mode"
    :open="isOpen"
    :optionFilterProp="props.optionFilterProp"
    :optionLabelProp="props.optionLabelProp"
    :placeholder="props.placeholder"
    :showArrow="props.showArrow"
    :showSearch="props.showSearch"
    :size="props.size"
    :tokenSeparators="props.tokenSeparators"
    @blur="$emit('blur', $event)"
    @deselect="handleDeselect"
    @dropdownVisibleChange="visibleChange"
    @focus="$emit('focus', $emit)"
    @inputKeydown="$emit('inputKeydown', $event)"
    @mouseenter="$emit('mouseenter', $event)"
    @mouseleave="$emit('mouseleave', $event)"
    @popupScroll="$emit('popupScroll', $event)"
    @search="handleSearch"
    @select="handleSelect"
    v-model:value="innerValue"
    v-bind="$attrs"
  >
    <slot>
      <template v-if="options.length">
        <a-select-option
          :key="option.key || option.value || option.id"
          :label="option.text || option.label || option.title || option.name"
          :value="option.value || option.key || option.id"
          :disabled="option.disabled"
          v-for="option in options"
        >
          <slot name="option" :option="option">
            {{ option.text || option.label || option.title || option.name }}
          </slot>
        </a-select-option>
      </template>
    </slot>
    <template #suffixIcon>
      <slot name="suffixIcon">
        <MIcon name="chevron-down" v-if="!loading" class="text-neutral-light" />
        <MIcon name="spinner-third" class="fa-spin text-neutral-light" v-else />
      </slot>
    </template>
    <template #removeIcon>
      <slot name="removeIcon">
        <MIcon name="times" size="lg" class="text-neutral-light" />
      </slot>
    </template>
    <template #clearIcon>
      <slot name="clearIcon">
        <MIcon name="times-circle"   />
      </slot>
    </template>
    <template #menuItemSelectedIcon>
    </template>
    <template #notFoundContent>
      <slot name="notFoundContent">
        <MNoData size="small" />
      </slot>
    </template>
    <template #dropdownRender="scope" v-if="$slots.dropdownRender">
      <slot name="dropdownRender" v-bind="scope" />
    </template>
  </a-select>
</template>

<script setup>
import { Select as ASelect, SelectOption as ASelectOption } from 'ant-design-vue'

import { MNoData } from '../Data'
import { useVisibility } from '../../composables/toggle'
import { withOverlayClass } from '../../composables/overlayClass'
import { computed } from 'vue'

defineOptions({ name: 'MSelect' })

const emit = defineEmits(['update:value','change', 'deselect', 'search', 'select', 'blur', 'focus', 'inputKeydown', 'mouseenter', 'mouseleave', 'popupScroll','visibleChange','show','hide'])

const props = defineProps({
  value: {},
  allowClear: {
    type: Boolean,
    default: true
  },
  autoClearSearchValue: {
    type: Boolean,
    default: true
  },
  autoFocus: {
    type: Boolean,
    default: false
  },
  defaultActiveFirstOption: {
    type: Boolean,
    default: true
  },
  defaultValue: {},
  disabled: {
    type: Boolean,
    default: false
  },
  dropdownClassName: {
    type: String
  },
  dropdownMatchSelectWidth: {
    type: Boolean,
    default: true
  },
  dropdownStyle: {
    type: Object
  },
  filterOption: {
    type: [Boolean, Function],
    default: (input, option) =>
      option
        ? (option.text || option.label || option.title || option.name || '')
          .toLowerCase()
          .indexOf((input || '').toLowerCase()) >= 0
        : true
  },
  firstActiveValue: {
    type: [String, Array]
  },
  labelInValue: {
    type: Boolean
  },
  maxTagCount: {
    type: Number
  },
  mode: {
    type: String,
    default: 'default'
  },
  optionFilterProp: {
    type: String,
    default: 'label'
  },
  optionLabelProp: {
    type: String,
    default: 'label'
  },
  placeholder: {
    type: String,
    default: 'Select...'
  },
  showSearch: {
    type: Boolean,
    default: false
  },
  showArrow: {
    type: Boolean,
    default: true
  },
  size: {
    type: String,
    default: 'default'
  },
  tokenSeparators: {
    type: Array
  },
  options: {
    type: Array
  },
  loading: {
    type: Boolean,
    default: false
  },
  getPopupContainer: {
    type: Function
  }
})
const { isOpen,visibleChange } = useVisibility(props, emit)


const innerValue = computed({
  get() {
    return props.value
  },
  set(newValue) {
    emit('update:value', newValue)
    emit('change', newValue)
  }
})

const getContainer = () => {
  const element = props.getPopupContainer
    ? props.getPopupContainer()
    : document.querySelector('.__panel')
  return element || document.body
}

const handleDeselect = (value, option) => {
  emit('deselect', value, option)
}

const handleSearch = (value) => {
  emit('search', value)
}

const handleSelect = (value, option) => {
  emit('select', value, option)
}
</script>
