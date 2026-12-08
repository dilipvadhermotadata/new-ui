<template>
  <span>
    <slot :close="hide" :open="show" :toggle="toggle" name="trigger">
      <m-button @click="show">Open Drawer</m-button>
    </slot>
    <a-drawer
      :closable="props.closable"
      :destroyOnClose="true"
      :height="props.height"
      :placement="props.placement"
      :open="props.open"
      :width="props.width"
      :push="props.push"
      v-bind="$attrs"
      @close="hide"
      v-on="attrs"
    >
      <template #title>
        <slot name="title">
          <h4 class="mb-0">Drawer Heading</h4>
        </slot>
      </template>
      <template #footer v-if="$slots.footer">
        <slot name="footer"> </slot>
      </template>
      <template #extra v-if="$slots.extra">
        <slot name="extra"> </slot>
      </template>
      <slot />
    </a-drawer>
  </span>
</template>
 
<script setup>
import { useAttrs } from "vue";
import { Drawer as ADrawer } from "ant-design-vue";
 
import MButton from "../Button";
import { useVisibility } from "../../composables/toggle";
 
defineOptions({
  name: "MDrawer",
});
const props = defineProps({
  defaultOpen: {
    type: Boolean,
    default: false,
  },
  open: {
    type: Boolean,
    default: undefined,
  },
  placement: {
    type: String,
    default: "right",
  },
  closable: {
    type: Boolean,
    default: true,
  },
  width: {
    type: [String, Number],
    default: "45%",
  },
  height: {
    type: [String, Number],
    default: 180,
  },
  // Prevent nested drawers from pushing their parent by default
  push: {
    type: [Boolean, Object],
    default: false,
  },
});
 
const attrs = useAttrs();
const emit = defineEmits(["change", "update", "show", "hide", "toggle", "visibleChange"]);
const {  show, hide, toggle } = useVisibility(props, emit);
</script>