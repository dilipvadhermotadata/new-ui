<template>
  <a-auto-complete
    :allowClear="allowClear"
    :autoFocus="autoFocus"
    :backfill="backfill"
    :options="options"
    :defaultActiveFirstOption="defaultActiveFirstOption"
    :defaultValue="defaultValue"
    :disabled="disabled"
    :dropdownMatchSelectWidth="dropdownMatchSelectWidth"
    :dropdownStyle="dropdownStyle"
    :filterOption="filterOption"
    @change="handleValueChange"
    @search="emit('search', $event)"
    @dropdownVisibleChange="visibleChange"
    popupClassName="popupClassName"
    v-bind="attrs"
    ref="acRef"
  >
    <template #customOptions>
      <slot name="customOptions"></slot>
    </template>
    <AInput :placeholder="placeholder" @pressEnter="emit('pressEnter', $event)" />
  </a-auto-complete>
</template>
<script setup>
import { computed, useAttrs, ref, onMounted, nextTick } from 'vue'
import { AutoComplete as AAutoComplete, Input as AInput } from 'ant-design-vue'
import { useVisibility } from '../../composables/toggle'

defineOptions({
  name: 'MAutoComplete',
})
const props = defineProps({
  value: [String, Array],
  allowClear: { type: Boolean, default: true },
  autoFocus: { type: Boolean, default: false },
  backfill: { type: Boolean },
  dataSource: { type: Array, default: () => [] },
  defaultActiveFirstOption: { type: Boolean, default: true },
  defaultValue: { type: [String, Array] },
  disabled: { type: Boolean, default: false },
  filterOption: { type: [Function, Boolean] },
  placeholder: { type: String, default: 'Search...' },
  popupClassName: { type: String },
  dropdownMatchSelectWidth: { type: Boolean, default: true },
  dropdownStyle: { type: Object },
})
const {
  allowClear,
  options,
  defaultActiveFirstOption,
  defaultValue,
  disabled,
  filterOption,
  placeholder,
  dropdownMatchSelectWidth,
  dropdownStyle,
} = props

const emit = defineEmits(['change', 'search', 'pressEnter', 'visibleChange', 'show', 'hide'])

const { visibleChange } = useVisibility(props, emit)

const handleValueChange = (value) => {
  emit('change', value)
}
const attrs = computed(() => {
  const { onVisibleChange, onChange, onSearch, ...otherAttrs } = useAttrs()
  return otherAttrs
})

const acRef = ref(null);

const focus = () => {
    if(acRef.value){
        acRef.value.focus()
    }
}

onMounted(() => {
    if(props.autoFocus){
        // Try after delay
            setTimeout(() => {
                focus()
            }, 100)
    }
})

defineExpose({
    focus
})
</script>
