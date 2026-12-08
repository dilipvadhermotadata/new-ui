<template>
  <a-slider
    v-bind="$attrs"
    :disabled="props.disabled"
    :min="props.min"
    :max="props.max"
    :dots="props.dots"
    :step="props.step"
    :value="props.modelValue"
    @update:value="handleUpdateModelValue"
  >
    <template
      v-for="(_, slotName) in $slots"
      :key="slotName"
      #[slotName]="slotProps"
    >
      <slot :name="slotName" v-bind="slotProps" />
    </template>
  </a-slider>
</template>

<script setup>
import { Slider as ASlider } from "ant-design-vue";

defineOptions({
  name: "MSlider",
});

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
  modelValue: {
    type: Number,
    default: 0,
  },
  min: {
    type: Number,
    default: 0,
  },
  max: {
    type: Number,
    default: 10,
  },
  dots: {
    type: Boolean,
    default: false,
  },
  step: {
    type: Number,
    default: 1,
  },
});

const emit = defineEmits(["update:modelValue", "change"]);

const handleUpdateModelValue = (value) => {
  emit("update:modelValue", value);
};

// const handleChange = (value) => {
//   emit('change', value)
// }
</script>

<style scoped>
.code-box-demo .ant-slider {
  margin-bottom: 16px;
}
</style>
