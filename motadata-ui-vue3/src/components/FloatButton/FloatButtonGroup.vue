<template>
  <div v-if="backdrop && open" class="m-float-btn-backdrop" />
  <AFloatButtonGroup
    v-bind="$attrs"
    class="m-float-btn-group"
    :open="open"
    @update:open="open = $event"
  >
    <template v-for="(_, name) in $slots" #[name]="scope">
      <slot :name="name" v-bind="scope || {}" />
    </template>
  </AFloatButtonGroup>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { FloatButtonGroup as AFloatButtonGroup } from 'ant-design-vue'

defineOptions({
  name: 'MFloatButtonGroup',
  inheritAttrs: false,
})

defineProps({
  // dims the page behind an open menu; a click on it closes the menu via Ant's outside-click
  backdrop: {
    type: Boolean,
    default: false,
  },
})

const open = defineModel('open', { type: Boolean, default: false })

const handleKeydown = (e) => {
  if (e.key === 'Escape' && open.value) open.value = false
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>
