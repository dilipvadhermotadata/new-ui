<template>
  <ACheckableTag
    :checked="checked"
    @change="handleChange"
    v-bind="passthroughAttrs"
  >
    <slot />
  </ACheckableTag>
</template>

<script setup>
import { CheckableTag as ACheckableTag } from 'ant-design-vue'
import { useAttrs, computed, toRefs } from 'vue'

defineOptions({
  name: 'MCheckableTag',
  inheritAttrs: false,
})

const props = defineProps({
  checked: {
    type: Boolean,
    default: true,
  },
  variant: {
    type: String,
    default: undefined,
  },
})

toRefs(props);

const emit = defineEmits(['update:checked', 'change'])

function handleChange(val) {
  emit('update:checked', val)
  emit('change', val)
}

const attrs = useAttrs()
const passthroughAttrs = computed(() => {
  const out = {}
  for (const k in attrs) {
    if (k === 'onUpdate:checked') continue
    out[k] = attrs[k]
  }
  return out
})
</script>


