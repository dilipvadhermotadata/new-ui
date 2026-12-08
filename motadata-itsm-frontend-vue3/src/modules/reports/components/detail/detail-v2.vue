<template>
  <FlotoFixedView class="detail-v2-root">
    <slot name="header">
      <HeaderV2 :resource="resource" :module-name="moduleName">
        <template #before-title>
          <slot name="before-title" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <slot name="primary-row">
      <PrimaryRowV2 :resource="resource" />
    </slot>

    <!-- No tab bar or sidebar: a report has one body, its result. -->
    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <slot />
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'ReportDetailV2' })

defineProps({
  resource: { type: Object, required: true },
  /** The reported-on module (request, asset_hardware, …). */
  moduleName: { type: String, required: true },
})

// Same handle the tabbed detail pages keep on this column. They feed it to
// MAffix for a sticky tab bar; a report has no tabs, so it is exposed instead
// for anything that needs to scroll the body.
const leftScrollRef = ref(null)

defineExpose({ leftScrollRef })
</script>
