<template>
  <!-- A report is named, not numbered: no id pill, as in the prototype.
       `module-name` is the report's own module, not the reported-on one: it scopes
       prev/next, and reports keep no list page state — so no arrows, as in the
       reference, rather than stepping through the reported module's records. -->
  <DetailHeaderV2
    hide-pill
    :resource="resource"
    :module-name="Constants.REPORT"
    route-name="reports"
    route-action="preview"
    :route-params="{ moduleName }"
    :title-text="resource.name"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import Constants from '@constants'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'ReportDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  /** The reported-on module (request, asset_hardware, …). */
  moduleName: { type: String, required: true },
})
</script>
