<template>
  <div>
    <MRow class="my-5 items-center" :gutter="0">
      <MCol :size="12">
        <BaselineAttributeComponent v-model="resource.rules" disabled hide-attribute-drawer />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import BaselineAttributeComponent from '@/components/baseline-attribute-component/baseline-attribute-component.vue'

defineOptions({ name: 'AttributeTableRow' })

defineProps({
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})
</script>
