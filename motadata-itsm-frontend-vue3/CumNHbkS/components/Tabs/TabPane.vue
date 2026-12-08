<template>
  <a-tab-pane :force-render="props.forceRender" :tab="props.tab">
    <slot />
  </a-tab-pane>
</template>

<script setup>
import { TabPane as ATabPane } from 'ant-design-vue'

defineOptions({
  name: 'MTabPane',
})

const props = defineProps({
  forceRender: {
    type: Boolean,
    default: false,
  },
  tab: {
    type: String,
  },
})

</script>
