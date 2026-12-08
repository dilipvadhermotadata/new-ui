<template>
  <form :class="formClass" @submit.prevent="handleSubmitted">
    <slot />
    <slot :reset="reset" name="submit">
      <m-row justify="end">
        <m-col auto-size>
          <m-button :loading="loading" class="mx-1" type="submit">
            {{ submitText }}
          </m-button>
          <slot name="reset">
            <m-button @click="reset" v-if="allowReset" variant="default">
              {{ resetText }}
            </m-button>
          </slot>
        </m-col>
      </m-row>
    </slot>
  </form>
</template>
<script setup>

import { provide, computed } from "vue";
import { Col as MCol } from "ant-design-vue";
import { Row as MRow } from "ant-design-vue";
defineOptions({
  name: "MForm",
});
const props = defineProps({
  prefixCls: {
    type: String,
    default: "ant-form",
  },
  hideRequiredMark: {
    type: Boolean,
  },
  layout: {
    type: String,
    default: "vertical",
  },
  submitText: {
    type: String,
    default: "Submit",
  },
  allowReset: {
    type: Boolean,
  },
  loading: {
    type: Boolean,
  },
  resetText: {
    type: String,
  },
});

const emit = defineEmits(["submit", "reset"]);

provide("parentForm", {
  layout: props.layout,
});

const formClass = computed(() => [
  `${props.prefixCls}`,
  `${props.prefixCls}-${props.layout}`,
]);

const handleSubmitted = (e) => {
  e.stopPropagation();
  e.stopImmediatePropagation();
  emit("submit", e);
};

const reset = () => {
  emit("reset");
};

</script>
