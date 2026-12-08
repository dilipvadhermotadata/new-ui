<template>
  <a-tabs
    v-bind="attrs"
    :variant="props.variant"
    :default-active="props.defaultActive"
    :animated="props.animated"
    :size="props.size"
    :tab-bar-style="props.tabBarStyle"
    :tabPosition="props.position"
    :type="props.type"
    :tab-bar-gutter="props.tabBarGutter"
    @change="handleChange"
  >
    <slot />
  </a-tabs>
</template>

<script setup>
import { Tabs as ATabs } from 'ant-design-vue'

import { computed, useAttrs } from 'vue'

defineOptions({
  name: 'MTab',
})

const props = defineProps({
  variant: {
    type: String,
    default: '',
  },
  value: {
    type: [String, Number],
  },
  defaultActive: {
    type: String,
  },
  animated: {
    type: Boolean,
    default: false,
  },
  size: {
    type: String,
    default: 'default',
  },
  tabBarStyle: {
    type: Object,
  },
  position: {
    type: String,
    default: 'top',
  },
  type: {
    type: String,
    default: 'line',
  },
  tabBarGutter: {
    type: Number,
  },
})


const emit = defineEmits(['change'])

const handleChange = (tab) => {
  emit('change', tab)
}

const attrs = computed(() => {
  const { ...attrs } = useAttrs()
  if (props.value || props.defaultActive) {
    attrs.activeKey = props.value || props.defaultActive
  }
  return attrs
})
</script>
