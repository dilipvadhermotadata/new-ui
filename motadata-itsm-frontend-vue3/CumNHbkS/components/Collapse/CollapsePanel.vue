<template>
  <a-collapse-panel
    :key="panelKey"
    :collapsible="collapsible"
    :force-render="forceRender"
    :header="header"
    :show-arrow="showArrow"
    v-bind="$attrs"
  >
    <template v-if="$slots.extra" #extra>
      <slot name="extra" />
    </template>
    <slot />
  </a-collapse-panel>
</template>

<script setup>
import { CollapsePanel as ACollapsePanel } from "ant-design-vue";

defineOptions({ name: "MCollapsePanel" });

const props = defineProps({
  collapsible: {
    type: String,
    // Match Vue 2 behavior: no default, header is clickable
  },
  forceRender: {
    type: Boolean,
    default: false,
  },
  header: {
    type: String,
  },
  showArrow: {
    type: Boolean,
    default: true,
  },
});

const panelKey = props.header || Math.random().toString();
</script>
