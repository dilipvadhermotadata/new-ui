<template>
  <component
    v-model:value="computedValue"
    :defaultValue="defaultValue"
    :is="inputComponent"
    :type="type"
    @change="handleChange"
    @pressEnter="handleEnter"
    @search="handleSearch"
    ref="inputBox"
    v-bind="attrs"
  >
    <template #addonAfter v-if="$slots.addonAfter">
      <slot name="addonAfter" />
    </template>
    <template #addonBefore v-if="$slots.addonBefore">
      <slot name="addonBefore" />
    </template>
    <template #prefix v-if="$slots.prefix">
      <slot name="prefix" />
    </template>
    <template #suffix v-if="$slots.suffix">
      <slot name="suffix" />
    </template>
    <template #enterButton v-if="$slots.enterButton">
      <slot name="enterButton">
        <m-icon name="search" />
      </slot>
    </template>
    <template v-for="(slotData, name) in $slots">
      <template v-if="$slots[name]">
        <slot :name="name" v-bind="slotData" />
      </template>
    </template>
  </component>
</template>

<script setup>
import { computed, ref, useAttrs, onMounted, nextTick } from "vue";

import { Input as AInput } from "ant-design-vue";
import MInputSearch from "./InputSearch.vue";
import MInputNumber from "./InputNumber.vue";
defineOptions({
  name: "MInput",
});

const props = defineProps({
  modelValue: {},
  value: {}, // Also accept 'value' prop for backward compatibility
  type: {
    type: String,
    default: "text",
  },
  defaultValue: {
    type: String,
  },
  autoFocus: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["update:modelValue", "change", "search", "enterKey"]);
const inputBox = ref(null);

const computedValue = computed({
  get() {
    return props.modelValue !== undefined ? props.modelValue : props.value;
  },
  set(value) {
    emit("update:modelValue", value);
  },
});

const handleChange = (e) => {
  const v = e && e.target ? e.target.value : e;
  emit("change", v);
};

const handleSearch = (value) => {
  emit("search", value);
};

const handleEnter = (e) => {
  if (props.type === "search") {
    e.preventDefault();
    e.stopPropagation();
    handleSearch(e.target.value);
  }
  emit("enterKey", e);
};

const focus = (options) => {
  if (inputBox.value) {
    inputBox.value.focus(options);
  }
};

const inputComponent = computed(() => {
  if (props.type === "search") return MInputSearch;
  if (props.type === "textarea") return AInput.TextArea;
  if (props.type === "number") return MInputNumber;
  if (props.type === "datetime") return "m-date-picker"; // globally registered elsewhere
  return AInput;
});

const $attrs = useAttrs();

const attrs = computed(() => {
  const attrs = { ...$attrs };
  // Remove value from attrs since we're using v-model:value
  delete attrs.value;
  delete attrs.modelValue;
  return attrs;
});

onMounted(() => {
  if (props.autoFocus) {
    // Try after a small delay (animation/visibility)
    setTimeout(() => {
      focus();
    }, 100);
  }
});

defineExpose({
  focus,
}); // Expose focus method
</script>
