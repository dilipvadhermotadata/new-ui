<template>
  <a-input-search
    :default-value="defaultValue"
    ref="inputRef"
    @change="handleChange"
    @press-enter="handleEnter"
    @search="handleSearch"
    v-bind="attrs"
  >
    <template #enterButton v-if="$slots.default">
      <slot name="enterButton">
        <m-icon name="search" />
      </slot>
    </template>
  </a-input-search>
</template>

<script setup>
import { ref, computed, useAttrs } from 'vue'
import { MIcon } from '../'
import { InputSearch as AInputSearch } from 'ant-design-vue'

defineOptions({
  name: 'MInputSearch',
})
const props = defineProps({
  modelValue: {
    type: [String, Object, Array],
  },
  type: {
    type: String,
    default: 'text',
  },
  defaultValue: {
    type: String,
  },
})

const emit = defineEmits(['update:modelValue', 'search', 'enterKey'])

const inputRef = ref(null)

const handleChange = (e) => {
  emit('update:modelValue', e.target.value)
}

const handleSearch = (value) => {
  emit('search', value)
}

const handleEnter = (e) => {
  if (props.type === 'search') {
    e.preventDefault()
    e.stopPropagation()
    handleSearch(e.target.value)
  }
  emit('enterKey', e)
}

const focus = () => {
  inputRef.value.focus()
}
defineExpose({ focus })

const $attrs = useAttrs()

const attrs = computed(() => {
  const allAttrs = { ...$attrs }
  if (props.modelValue) {
    allAttrs.value = props.modelValue
  }
  return allAttrs
})

</script>
