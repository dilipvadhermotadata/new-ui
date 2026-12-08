<template>
  <a-collapse
    :accordion="accordion"
    :bordered="bordered"
    :default-active-key="defaultActiveKey"
    :destroy-inactive-panel="destroyInactivePanel"
    v-bind="$attrs"
  >
    <template
      v-for="(_, name) in $slots"
      :key="name"
      v-if="name !== 'default' && name !== 'expandIcon'"
      #[name]="slotData"
    >
      <slot :name="name" v-bind="slotData" />
    </template>
    <template #expandIcon="slotData">
      <slot name="expandIcon" v-bind="slotData">
        <MIcon name="chevron-right" size="md" :rotate="slotData.isActive ? '90' : undefined" />
      </slot>
    </template>
    <slot />
  </a-collapse>
</template>

<script setup>
import { Collapse as ACollapse } from 'ant-design-vue'
import MIcon from '../Icon/Icon.vue'

defineOptions({ name: 'MCollapse' })

defineProps({
  accordion: { type: Boolean, default: true },
  bordered: { type: Boolean, default: true },
  destroyInactivePanel: { type: Boolean, default: false },
  defaultActiveKey: { type: [String, Array] },
})
</script>
