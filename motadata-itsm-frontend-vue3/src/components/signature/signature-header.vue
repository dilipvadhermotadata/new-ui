<template>
  <div class="signature-header">
    <MRow :gutter="0" class="flex items-center">
      <MCol class="flex flex-col min-w-0 mx-1">
        <h5 class="m-0 mb-2 overflow-hidden text-ellipsis" style="max-width: calc(100vw - 650px)">
          <MTooltip>
            <template #trigger>
              <span>{{ signatureRequest.subject }}</span>
            </template>
            {{ signatureRequest.subject }}
          </MTooltip>
        </h5>
        <small class="text-neutral-light flex items-center">
          <FlotoUserDrawer
            :disabled="disabled"
            show-avatar
            :user-id="signatureRequest.createdById"
          />
          <FlotoDotSeparator class="mx-1" />
          <MIcon name="lucide-clock" size="lg" class="text-primary mx-1" />
          <small class="text-neutral">
            {{ datetime(signatureRequest.createdTime) }}
          </small>
        </small>
      </MCol>
      <MCol class="flex items-center justify-end gap-2 ml-1 mr-2">
        <MTooltip>
          <template #trigger>
            <!-- Same treatment the approval header's comment button gets: in the
                 v2 detail, `.detail-v2-root .ant-collapse-header button` levels
                 it to a bare 26px icon against the status chip. -->
            <MButton
              variant="neutral-lighter"
              class="p-0 flex items-center"
              :disabled="!signatureRequest.id || downloading"
              @click.stop.prevent="handleDownload"
            >
              <MIcon
                :name="downloading ? 'spinner-third' : 'lucide-download'"
                :class="{ 'fa-spin': downloading }"
              />
            </MButton>
          </template>
          {{ t('download') }}
        </MTooltip>
        <SignatureStatusIcon :status="props.signatureRequest.digitalSignatureStatus" />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import SignatureStatusIcon from './signature-status-icon.vue'
import datetime from '@/filters/datetime'
import { downloadSignerApi } from '@/modules/digital-signature/digital-signature-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'SignatureHeader' })

const props = defineProps({
  signatureRequest: { type: Object, required: true },
  // Read-only surfaces (support portal, closed records) — forwarded to the
  // owner's user drawer so it renders as plain text instead of a link.
  disabled: { type: Boolean, default: false },
})

const { t } = useI18n()
const downloading = ref(false)

async function handleDownload() {
  if (!props.signatureRequest.id || downloading.value) return
  downloading.value = true
  try {
    await downloadSignerApi(props.signatureRequest.id)
  } finally {
    downloading.value = false
  }
}
</script>
