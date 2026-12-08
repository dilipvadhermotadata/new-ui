<template>
  <MModal
    :open="open"
    :width="step === 'select' ? 640 : 760"
    centered
    closable
    :mask-closable="false"
    @cancel="handleCancel"
    @hide="handleCancel"
  >
    <template #title>
      {{ step === 'select' ? t('upload_certificate') : t('upload_certificate_preview') }}
    </template>

    <MAlert v-if="generalErrors.length" type="error" banner :closable="false" class="mb-3">
      <div v-for="(message, index) in generalErrors" :key="index">{{ message }}</div>
    </MAlert>

    <FlotoForm
      v-show="step === 'select'"
      ref="formRef"
      layout="vertical"
      :show-notification="false"
      @submit="handleValidate"
    >
      <FlotoFormItem
        ref="importFileFieldRef"
        v-model="importFiles"
        :label="t('import_certificate')"
        :validation-label="t('import_certificate')"
        rules="required"
      >
        <FlotoAttachment
          v-model="importFiles"
          drag-drop
          local-only
          ignore-preference-validation
          :multiple="false"
          :max-files="1"
          :allowed-extensions="IMPORT_EXTENSIONS"
          :dropzone-hint="t('supported_formats_crt_pfx')"
        />
      </FlotoFormItem>

      <template v-if="importFile && !isPfx">
        <FlotoFormItem
          ref="keyFileFieldRef"
          v-model="keyFiles"
          :label="t('server_key')"
          :validation-label="t('server_key')"
          rules="required"
        >
          <FlotoAttachment
            v-model="keyFiles"
            drag-drop
            local-only
            ignore-preference-validation
            :multiple="false"
            :max-files="1"
            :allowed-extensions="KEY_EXTENSIONS"
            :dropzone-hint="t('supported_format_key')"
          />
        </FlotoFormItem>

        <FlotoFormItem
          ref="intermediateFieldRef"
          v-model="intermediateFiles"
          :label="intermediateLabel"
        >
          <FlotoAttachment
            v-model="intermediateFiles"
            drag-drop
            local-only
            ignore-preference-validation
            :allowed-extensions="CHAIN_EXTENSIONS"
            :dropzone-hint="t('supported_formats_chain')"
          />
        </FlotoFormItem>
      </template>

      <PasswordInput
        v-if="importFile && isPfx"
        v-model="password"
        :enabled-encryption="false"
        :label="t('pfx_password')"
        :validation-label="t('pfx_password')"
        :placeholder="t('pfx_password_placeholder')"
        rules="required"
      />
      <div v-if="importFile && isPfx" class="text-neutral-light text-xs -mt-2 mb-2">
        {{ t('password_never_stored_hint') }}
      </div>

      <template #submit><span /></template>
    </FlotoForm>

    <template v-if="step === 'preview'">
      <div class="bg-gradient bordered border-neutral-light rounded pt-4 px-4 mb-4">
        <SslCertificateFacts :certificate="validationResult.preview" />
      </div>

      <!-- All warnings/notices grouped together, between the facts and the apply-to info. -->
      <MAlert
        v-if="validationResult.hostnameMismatchWarning"
        type="warning"
        banner
        :closable="false"
        class="!mb-3"
      >
        {{ validationResult.hostnameMismatchWarning.userMessage }}
      </MAlert>

      <MAlert
        v-for="warning in validationResult.otherWarnings"
        :key="warning.code"
        type="info"
        banner
        :closable="false"
        class="mb-3"
      >
        {{ warning.userMessage }}
      </MAlert>

      <MAlert type="info" banner :closable="false" class="mt-4">
        <div v-if="validationResult.targets.length" class="flex flex-wrap items-center gap-2">
          <span class="font-medium">{{ t('certificate_will_be_applied_to') }}</span>
          <MTag v-for="target in validationResult.targets" :key="target" :closable="false">
            {{ serviceTypeLabel(target) }}
          </MTag>
        </div>
        <div class="text-xs mt-1">{{ t('unreachable_services_skipped_note') }}</div>
      </MAlert>
    </template>

    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <template v-if="step === 'select'">
          <MButton variant="default" @click="handleCancel">{{ t('cancel') }}</MButton>
          <MButton variant="primary" :loading="validating" @click="handleSubmit">
            {{ t('validate') }}
          </MButton>
        </template>
        <template v-else>
          <MButton variant="default" @click="step = 'select'">{{ t('back') }}</MButton>
          <MButton variant="primary" :loading="applying" @click="handleConfirmAndApply">
            {{ t('confirm_and_apply') }}
          </MButton>
        </template>
      </div>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useSslCertificateDisplay } from '../../composables/useSslCertificateDisplay'
import { validateSslCertificateApi, applySslCertificateApi } from '../../ssl-certificate-api'
import PasswordInput from '@components/password-input.vue'
import SslCertificateFacts from './ssl-certificate-facts.vue'

defineOptions({ name: 'SslCertificateUploadModal' })

const IMPORT_EXTENSIONS = ['crt', 'pfx']
const KEY_EXTENSIONS = ['key']
const CHAIN_EXTENSIONS = ['crt', 'pem', 'cer']

const props = defineProps({
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['update:open', 'applied'])

const { t } = useI18n()
const { serviceTypeLabel } = useSslCertificateDisplay()

const step = ref('select')
const importFiles = ref([])
const keyFiles = ref([])
const intermediateFiles = ref([])
const password = ref('')

const validating = ref(false)
const applying = ref(false)
const generalErrors = ref([])
const validationResult = ref(null)
const validationToken = ref(null)

const formRef = ref(null)
const importFileFieldRef = ref(null)
const keyFileFieldRef = ref(null)
const intermediateFieldRef = ref(null)

const importFile = computed(() => importFiles.value[0] || null)

const isPfx = computed(() => (importFile.value?.name || '').toLowerCase().endsWith('.pfx'))

const intermediateLabel = computed(() => `${t('intermediate_certificate')} (${t('optional')})`)

function resetState() {
  step.value = 'select'
  importFiles.value = []
  keyFiles.value = []
  intermediateFiles.value = []
  password.value = ''
  generalErrors.value = []
  validationResult.value = null
  validationToken.value = null
  validating.value = false
  applying.value = false
}

function applyFieldErrors(fieldErrors) {
  const refMap = {
    importFile: importFileFieldRef,
    keyFile: keyFileFieldRef,
    intermediateFiles: intermediateFieldRef,
  }
  Object.entries(fieldErrors).forEach(([field, message]) => {
    const fieldRef = refMap[field]
    if (fieldRef?.value) {
      fieldRef.value.addError(message)
    } else {
      // The passphrase input has no inline error surface, so fold its error into the banner.
      generalErrors.value = [...generalErrors.value, message]
    }
  })
}

function handleSubmit() {
  formRef.value?.submit()
}

function handleValidate() {
  generalErrors.value = []
  validating.value = true
  validateSslCertificateApi({
    importFile: importFile.value,
    keyFile: isPfx.value ? null : keyFiles.value[0] || null,
    intermediateFiles: isPfx.value ? [] : intermediateFiles.value,
    password: isPfx.value ? password.value : '',
  })
    .then((result) => {
      if (!result.valid) {
        generalErrors.value = result.generalErrors || []
        applyFieldErrors(result.fieldErrors)
        return
      }
      validationResult.value = result
      validationToken.value = result.validationToken
      step.value = 'preview'
    })
    .finally(() => {
      validating.value = false
    })
}

// An expired/reused token rejects with a real error here — send the admin back to
// upload so they re-validate against a fresh token (the decrypted key is only ever
// held in memory and is gone once the token is spent).
function handleConfirmAndApply() {
  if (!validationToken.value) {
    return
  }
  applying.value = true
  applySslCertificateApi(validationToken.value)
    .then((applyStatus) => {
      emit('applied', applyStatus)
      emit('update:open', false)
    })
    .catch(() => {
      step.value = 'select'
      validationToken.value = null
      validationResult.value = null
    })
    .finally(() => {
      applying.value = false
    })
}

function handleCancel() {
  emit('update:open', false)
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      resetState()
    }
  }
)
</script>
