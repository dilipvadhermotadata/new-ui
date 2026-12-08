<template>
  <!-- Standalone Attachments rail panel (asset, purchase, contracts). Rails that
       stack the card with others render AttachmentsCard directly. -->
  <FlotoScrollView class="sidebar-v2-panel-scroll" suppress-x>
    <div class="sidebar-v2-panel-stack">
      <AttachmentsCard :resource="resource" :disabled="disabled" :update-api="updateApi" />
    </div>
  </FlotoScrollView>
</template>

<script setup>
import AttachmentsCard from '@/components/attachments/attachments-card.vue'

defineOptions({ name: 'PanelAttachments' })

defineProps({
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
})
</script>
