<template>
  <a-col
    :class="{ 'auto-size': autoSize, 'fixed-size': size }"
    :lg="lg ? lg * 2 : undefined"
    :md="md ? md * 2 : undefined"
    :offset="offset ? offset * 2 : undefined"
    :order="order"
    :pull="pull ? pull * 2 : undefined"
    :push="push ? push * 2 : undefined"
    :sm="sm ? sm * 2 : undefined"
    :span="size ? size * 2 : undefined"
    :xl="xl ? xl * 2 : undefined"
    :xs="xs ? xs * 2 : undefined"
    :xxl="xxl ? xxl * 2 : undefined"
    class="col"
    :flex="autoSize ? 'auto' : undefined"
    v-bind="$attrs"
  >
    <slot />
  </a-col>
</template>

<script setup>
import { Col as ACol } from "ant-design-vue";
defineOptions({
  name: "MCol"
});
const props = defineProps({
  size: {
    required: false,
    type: Number
  },
  push: {
    required: false,
    type: Number
  },
  pull: {
    type: Number,
    required: false
  },
  order: {
    type: Number,
    required: false
  },
  offset: {
    type: Number,
    required: false
  },
  xs: {
    type: [Number, Object],
    required: false
  },
  sm: {
    type: [Number, Object],
    required: false
  },
  md: {
    type: [Number, Object],
    required: false
  },
  lg: {
    type: [Number, Object],
    required: false
  },
  xl: {
    type: [Number, Object],
    required: false
  },
  xxl: {
    type: [Number, Object],
    required: false
  },
  autoSize: {
    type: Boolean,
    default: false
  }
});

const { size, push, pull, order, offset, xs, sm, md, lg, xl, xxl, autoSize } =
  props;
</script>
<style scoped lang="less">
.col {
  flex-grow: 1;
  &.auto-size,
  &.fixed-size {
    flex-grow: unset;
  }
}
</style>
