<template>
  <FlotoAnchorLink :aria-label="t('remote_desktop')" @click="triggerAction">
    <MIcon name="desktop" class="action-menu-icon" />
    <span class="ml-1 action-menu-text">
      {{ t('remote_desktop') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <FlotoContentLoader :loading="loading">
        <MRow>
          <MCol :size="12" class="!flex">
            <MCol :size="2" class="icon-container">
              <MIcon name="desktop" class="w-full text-primary" size="2x" />
            </MCol>
            <MCol :size="10" class="!flex items-center">
              {{ t('confirm_remote_desktop') }}
            </MCol>
          </MCol>
          <MCol v-if="rdpConfig.reasonRequired">
            <FlotoForm ref="reasonForm">
              <FlotoFormItem
                v-model="reason"
                :placeholder="t('enter_reason')"
                :label="t('enter_reason')"
                :validation-label="t('reason')"
                type="textarea"
                :rows="2"
                rules="required|min:1|max:100"
              />
              <template v-slot:submit><span /></template>
            </FlotoForm>
          </MCol>
        </MRow>
      </FlotoContentLoader>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, watch } from 'vue'
import { getRdpConfigurationApi } from '@modules/asset-management/api/rdp-configuration-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'RemoteDesktop',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  handleRemoteDasktopAction: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger', 'done'])

const { t } = useI18n()

const showModal = ref(false)
const loading = ref(true)
const processing = ref(false)
const reason = ref('')
const rdpConfig = ref({})
const reasonForm = ref(null)

watch(showModal, (val) => {
  if (val) {
    reason.value = ''
    getRdpConfiguration()
  }
})

const getRdpConfiguration = () => {
  getRdpConfigurationApi()
    .then((res) => {
      loading.value = false
      rdpConfig.value = res
    })
    .catch(() => {
      loading.value = false
    })
}

const handleConfirmAction = () => {
  const executeAction = () => {
    emit('done')
    if (props.handleRemoteDasktopAction) {
      processing.value = true
      props
        .handleRemoteDasktopAction(reason.value || undefined)
        .then(() => {
          showModal.value = false
        })
        .finally(() => {
          showModal.value = false
          processing.value = false
        })
    } else {
      showModal.value = false
    }
  }

  // Check if reasonForm ref exists before validating
  if (rdpConfig.value.reasonRequired && reasonForm.value) {
    reasonForm.value.validate().then(() => {
      executeAction()
    })
  } else {
    // If no reasonForm, directly execute the action
    executeAction()
  }
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
  }, 400)
}
</script>

<style lang="less">
.reason-form-item {
  label {
    line-height: 24px !important;
  }
}
</style>
