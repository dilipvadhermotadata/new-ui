<template>
  <div
    class="flex flex-1 flex-col items-center justify-center py-12 pl-4 pr-4 text-center bg-gradient bordered border-neutral-light rounded"
  >
    <span
      class="inline-flex items-center justify-center w-16 h-16 mb-4 bg-neutral-lightest rounded-full"
    >
      <MIcon name="lock" size="2x" class="text-neutral-light" />
    </span>
    <h5 class="mb-1">{{ t('no_ssl_certificate_uploaded') }}</h5>
    <p class="text-neutral-light text-sm mb-0">
      {{ t('upload_certificate_to_secure_web_console') }}
    </p>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'SslCertificateEmptyState' })

const { t } = useI18n()
</script>
