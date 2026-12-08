<template>
  <FlotoDownloadLink :file-name="`${resource.name}.pdf`" :url="printUrl" allow-background-download>
    <template #default="{ downloading }">
      <div id="action-menu-child">
        <MIcon v-if="!downloading" name="print" class="action-menu-icon" />
        <span class="ml-1 action-menu-text">
          {{ t('print') }}
        </span>
      </div>
    </template>
  </FlotoDownloadLink>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthComputed } from '@/state/auth'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
})

const { accessToken } = useAuthComputed()
const { t } = useI18n()

const printUrl = computed(() => {
  if (accessToken.value) {
    return `/analytics/download/print/template/${props.moduleName}/${[props.resource.id]}?templateId=${props.resource.printTemplateId}`
  }
  return undefined
})
</script>
