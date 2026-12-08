<template>
  <FlotoContentLoader :loading="state.loading" skeleton="form">
    <FlotoScrollView>
      <!-- Horizontal gutter is the admin shell's (16px on the page root); pb-4 only keeps the last
           card off the bottom edge. Card padding is spelled pl-*/pr-*, never px-*, which
           admin-ui.less flattens to 0 inside the shell. -->
      <div class="flex flex-col flex-1 pb-4">
        <div class="flex flex-wrap justify-end gap-2 mb-3">
          <MButton variant="default" :shadow="false" @click="state.isAuditDrawerOpen = true">
            <MIcon name="history" />
            {{ t('view_audit_log') }}
          </MButton>
          <MButton variant="primary" :shadow="false" @click="state.isUploadModalOpen = true">
            <MIcon name="upload" />
            {{ t('upload_certificate') }}
          </MButton>
        </div>

        <SslCertificateEmptyState v-if="!state.certificate" />
        <SslCertificateDetail
          v-else
          :certificate="state.certificate"
          :applied-to="state.appliedTo"
          :retrying-service-type="state.retryingServiceType"
          @open-expiry-alerts="state.isExpiryAlertsOpen = true"
          @retry="handleRetry"
        />
      </div>
    </FlotoScrollView>

    <SslCertificateUploadModal v-model:open="state.isUploadModalOpen" @applied="handleApplied" />

    <SslCertificateApplyStatusModal
      v-model:open="state.isApplyStatusModalOpen"
      :apply-uuid="state.activeApplyUuid"
      @completed="handleApplyStatusCompleted"
    />

    <SslExpiryAlertsModal
      v-if="state.certificate"
      v-model:open="state.isExpiryAlertsOpen"
      :certificate="state.certificate"
      @updated="handleAlertsUpdated"
    />

    <SslAuditLogDrawer v-model:open="state.isAuditDrawerOpen" />
  </FlotoContentLoader>
</template>

<script setup>
import { reactive, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getSslCertificateApi, retrySslCertificateApi } from '../../ssl-certificate-api'
import SslCertificateEmptyState from './ssl-certificate-empty-state.vue'
import SslCertificateDetail from './ssl-certificate-detail.vue'
import SslCertificateUploadModal from './ssl-certificate-upload-modal.vue'
import SslCertificateApplyStatusModal from './ssl-certificate-apply-status-modal.vue'
import SslExpiryAlertsModal from './ssl-expiry-alerts-modal.vue'
import SslAuditLogDrawer from './ssl-audit-log-drawer.vue'

defineOptions({ name: 'SslCertificateTab' })

const { t } = useI18n()

const state = reactive({
  loading: true,
  certificate: null,
  appliedTo: [],
  isUploadModalOpen: false,
  isApplyStatusModalOpen: false,
  activeApplyUuid: '',
  isExpiryAlertsOpen: false,
  isAuditDrawerOpen: false,
  retryingServiceType: '',
})

// showSkeleton only on the first load. A post-apply refresh must NOT toggle `state.loading`: the
// FlotoContentLoader skeleton replaces this whole subtree — including the apply-status modal — so
// flipping it unmounts the modal and remounts it with `open`/`applyUuid` still set, which restarts
// polling, hits the still-cached `success`, re-emits `completed`, and refreshes again: an endless
// reload loop. Background refreshes update the data in place with the modal left mounted.
function refresh({ showSkeleton = false } = {}) {
  if (showSkeleton) {
    state.loading = true
  }
  return getSslCertificateApi()
    .then((data) => {
      state.certificate = data.certificate
      state.appliedTo = data.appliedTo
    })
    .finally(() => {
      if (showSkeleton) {
        state.loading = false
      }
    })
}

function handleApplied(applyStatus) {
  state.activeApplyUuid = applyStatus.applyUuid
  state.isApplyStatusModalOpen = true
}

function handleApplyStatusCompleted() {
  refresh()
}

function handleAlertsUpdated(updated) {
  state.certificate = updated
}

function handleRetry(serviceType) {
  state.retryingServiceType = serviceType
  retrySslCertificateApi(serviceType)
    .then((applyStatus) => {
      state.activeApplyUuid = applyStatus.applyUuid
      state.isApplyStatusModalOpen = true
    })
    .finally(() => {
      state.retryingServiceType = ''
    })
}

onMounted(() => refresh({ showSkeleton: true }))
</script>
