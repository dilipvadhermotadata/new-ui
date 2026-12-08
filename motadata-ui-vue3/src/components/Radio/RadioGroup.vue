<template>
  <a-radio-group
    :id="$attrs.id"
    :class="[$attrs.class, { 'radio-segmented': variant === 'white', 'radio-segmented-block': block }]"
    :buttonStyle="variant === 'white' ? 'outline' : buttonStyle"
    :defaultValue="defaultValue"
    :disabled="disabled"
    :name="name"
    :size="size"
    v-model:value="innerValue"
    @change="handleChange"
  >
    <slot>
      <template v-if="options">
        <component
          :is="asButton ? ARadioButton : ARadio"
          :key="String(option.key || option.value)"
          :label="option.text || option.label || option.title"
          :value="option.value"
          :disabled="option.disabled"
          v-for="option in options"
        >
          <slot name="option" :option="option">
            {{ option.text || option.label || option.title }}
          </slot>
        </component>
      </template>
    </slot>
  </a-radio-group>
</template>

<script setup>
import { Radio } from 'ant-design-vue'
import { computed } from 'vue'
const ARadioGroup = Radio.Group
const ARadio = Radio
const ARadioButton = Radio.Button
defineOptions({
  name: 'MRadioGroup',
  inheritAttrs: false,
})
const props = defineProps({
  asButton: {
    type: Boolean,
    default: false
  },
  block: {
    type: Boolean,
    default: false
  },
  variant: {
    type: String,
    default: undefined
  },
  disabled: {
    type: Boolean,
    default: false
  },
  defaultValue: {},
  options: {
    type: Array
  },
  name: {
    type: String
  },
  size: {
    type: String,
    default: 'default'
  },
  buttonStyle: {
    type: String,
    default: 'solid'
  },
  modelValue: {
    default: undefined
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

const innerValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const handleChange = (event) => {
  emit('change', event)
}
</script>