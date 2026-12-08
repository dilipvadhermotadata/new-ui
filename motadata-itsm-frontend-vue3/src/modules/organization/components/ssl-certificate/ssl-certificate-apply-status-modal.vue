<template>
  <MModal
    :open="open"
    :width="520"
    centered
    :closable="phase !== 'applying'"
    :mask-closable="false"
    @cancel="handleClose"
    @hide="handleClose"
  >
    <template #title>
      {{ phase === 'applying' ? t('applying_certificate_to_services') : resultTitle }}
    </template>

    <div v-if="!status" class="flex items-center gap-2 text-neutral">
      <MIcon name="spinner" spin />
      {{ t('starting') }}
    </div>

    <template v-else>
      <div class="flex flex-col gap-2 mb-3">
        <div
          v-for="service in displayedServices"
          :key="service.serviceType"
          class="flex items-center justify-between border border-neutral-lighter rounded px-3 py-2"
        >
          <span>{{ serviceTypeLabel(service.serviceType) }}</span>
          <MTag :closable="false" :style="serviceStatusTagStyle(service.status)">
            <MIcon
              :name="serviceStatusIcon(service.status)"
              :spin="service.status === 'applying'"
              size="sm"
            />
            <span class="ml-1">{{ serviceStatusLabel(service.status) }}</span>
          </MTag>
        </div>
      </div>

      <MAlert v-if="status.state === 'failed'" type="error" banner :closable="false">
        {{ t('ssl_certificate_apply_failed') }}
      </MAlert>
      <MAlert v-else-if="status.state === 'partial'" type="warning" banner :closable="false">
        {{ t('ssl_certificate_apply_partial') }}
      </MAlert>
      <MAlert v-else-if="status.state === 'success'" type="success" banner :closable="false">
        {{ t('ssl_certificate_applied_successfully') }}
      </MAlert>
    </template>

    <MAlert v-if="expired" type="info" banner :closable="false" class="mt-2">
      {{ t('ssl_certificate_apply_status_expired') }}
    </MAlert>
    <MAlert v-if="pollError" type="error" banner :closable="false" class="mt-2">
      {{ t('unable_to_check_apply_status') }}
    </MAlert>

    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <MButton v-if="phase === 'applying'" variant="default" disabled>
          {{ t('please_wait') }}
        </MButton>
        <MButton v-else variant="primary" @click="handleClose">
          {{ t('close') }}
        </MButton>
      </div>
    </template>
  </MModal>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { colors } from '@/utils/color'
import { useSslCertificateApplyStatusPoll } from '../../composables/useSslCertificateApplyStatusPoll'
import { useSslCertificateDisplay } from '../../composables/useSslCertificateDisplay'

defineOptions({ name: 'SslCertificateApplyStatusModal' })

const props = defineProps({
  open: { type: Boolean, default: false },
  applyUuid: { type: String, default: '' },
})

const emit = defineEmits(['update:open', 'completed'])

const { t, tc } = useI18n()
const { serviceTypeLabel, tagStyle } = useSslCertificateDisplay()

const { status, polling, expired, pollError, start, reset } = useSslCertificateApplyStatusPoll()

// polling flips false the instant the composable hits a terminal state (overall !== 'applying',
// an expired/null body, or too many consecutive request failures) — that's exactly the
// applying/result split this modal needs.
const phase = computed(() => (polling.value ? 'applying' : 'result'))

const resultTitle = computed(() => {
  if (expired.value || pollError.value) {
    return t('apply_status')
  }
  if (status.value?.state === 'failed') {
    return t('ssl_certificate_apply_failed')
  }
  if (status.value?.state === 'partial') {
    return t('ssl_certificate_apply_partial')
  }
  return t('ssl_certificate_applied_successfully')
})

// A finished run has no in-flight services. If a terminal snapshot still shows a service
// 'applying'/'pending' — a backend torn-write between the per-service update and the overall
// state flip — don't spin that row forever: overall 'success' means every member is live.
const displayedServices = computed(() => {
  const services = status.value?.services || []
  if (status.value?.state !== 'success') {
    return services
  }
  return services.map((service) =>
    service.status === 'applying' || service.status === 'pending'
      ? { ...service, status: 'active' }
      : service
  )
})

function serviceStatusLabel(serviceStatus) {
  if (serviceStatus === 'active') return tc('success')
  if (serviceStatus === 'failed') return tc('failed')
  if (serviceStatus === 'applying') return t('applying')
  return t('pending')
}

function serviceStatusIcon(serviceStatus) {
  if (serviceStatus === 'active') return 'check-circle'
  if (serviceStatus === 'failed') return 'exclamation-triangle'
  if (serviceStatus === 'applying') return 'spinner'
  return 'dot-circle'
}

function serviceStatusTagStyle(serviceStatus) {
  if (serviceStatus === 'active') return tagStyle(colors.success)
  if (serviceStatus === 'failed') return tagStyle(colors.error)
  if (serviceStatus === 'applying') return tagStyle(colors.warning)
  return tagStyle(colors['neutral-light'])
}

function handleClose() {
  if (phase.value === 'applying') {
    return
  }
  emit('update:open', false)
}

watch(
  () => [props.open, props.applyUuid],
  ([isOpen, applyUuid]) => {
    if (isOpen && applyUuid) {
      reset()
      start(applyUuid)
    }
  },
  { immediate: true }
)

watch(polling, (isPolling, wasPolling) => {
  if (wasPolling && !isPolling) {
    emit('completed', status.value)
  }
})
</script>
