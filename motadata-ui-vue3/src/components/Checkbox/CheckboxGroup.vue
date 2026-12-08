<template>
  <a-checkbox-group
    :defaultValue="defaultValue"
    :value="modelValue"
    :disabled="disabled"
    :options="options"
    :class="attrs.class"
    @change="handleChange"
  >
    <template #label="scope" v-if="$slots.default">
      <slot :option="scope.option" />
    </template>
    <slot />
  </a-checkbox-group>
</template>

<script setup>
import { useAttrs } from 'vue'
import { CheckboxGroup as ACheckboxGroup } from 'ant-design-vue'

defineOptions({
  name: 'MCheckboxGroup',
  inheritAttrs: false,
})

defineProps({
  defaultValue: Array,
  modelValue: Array,
  disabled: Boolean,
  options: Array,
})

const attrs = useAttrs()

const emit = defineEmits(['update:modelValue', 'change'])

const handleChange = (value) => {
  emit('update:modelValue', value)
  emit('change', value)
}
</script>
