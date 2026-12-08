<template>
  <div class="flex flex-col">
    <div class="bg-gradient bordered border-neutral-light rounded overflow-hidden mb-4">
      <div class="flex flex-wrap items-center justify-between gap-2 pt-4 pl-4 pr-4 pb-2">
        <h6 class="mb-0">{{ t('ssl_certificate_details') }}</h6>
        <MButton variant="default" :shadow="false" @click="$emit('open-expiry-alerts')">
          <MIcon name="bell" />
          {{ t('expiry_alerts') }}
        </MButton>
      </div>
      <div class="pt-2 pl-4 pr-4">
        <SslCertificateFacts :certificate="certificate" />
      </div>
    </div>

    <!-- Table sits on a flat surface (bg-page) rather than the gradient wash, with a header divider. -->
    <div class="bg-page bordered border-neutral-light rounded overflow-hidden">
      <div
        class="flex flex-wrap items-center justify-between gap-2 py-2.5 pl-4 pr-4 border-b border-neutral-light"
      >
        <h6 class="mb-0">{{ t('applied_to_application_service') }}</h6>
      </div>
      <div class="pl-4 pr-4 pt-2 pb-4">
        <SslCertificateAppliedToTable
          :applied-to="appliedTo"
          :retrying="retryingServiceType"
          @retry="$emit('retry', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import SslCertificateFacts from './ssl-certificate-facts.vue'
import SslCertificateAppliedToTable from './ssl-certificate-applied-to-table.vue'

defineOptions({ name: 'SslCertificateDetail' })

defineProps({
  certificate: { type: Object, required: true },
  appliedTo: { type: Array, default: () => [] },
  retryingServiceType: { type: String, default: '' },
})

defineEmits(['retry', 'open-expiry-alerts'])

const { t } = useI18n()
</script>
