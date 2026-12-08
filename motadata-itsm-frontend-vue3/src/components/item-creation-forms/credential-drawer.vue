<template>
  <FlotoAnchorLink :aria-label="t('create_credentials')" @click="trigger">
    <slot>
      <span> {{ t('create_credentials') }} </span>
    </slot>
    <FlotoDrawerForm
      ref="drawerRef"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleCreateCredential"
    >
      <template #header>
        <div class="flex flex-col">
          <span>{{ t('create_credentials') }}</span>
          <span class="text-sm font-normal text-neutral-light mt-1">
            {{ t('learn_how_to_configure_credentials') }}
            <a
              id="credential-drawer-docs-link"
              :href="CREDENTIALS_DOCS_URL"
              target="_blank"
              rel="noopener noreferrer"
              class="text-primary"
            >
              {{ t('credential_configuration_guide') }}
              <span class="ml-1"><MIcon name="external-link" size="20px" /></span>
            </a>
          </span>
        </div>
      </template>
      <CredentialsForm
        :form-data="formData"
        :reset-form="resetForm"
        :oauth-url="oauthUrl"
        :scope="scope"
      />
      <template #actions="{ submit, hide, processing, validate, validateSilently }">
        <TestConnectionBtn
          v-if="!isSaasApplication && TEST_CONNECTION_TYPES.includes(formData.discoveryType)"
          :validate="validate"
          :validate-silently="validateSilently"
          :test-connection="testConnection"
          :item="formData"
          :credential-type="formData.discoveryType"
          :processing="testProcessing"
          class="mx-1"
        />
        <MButton
          class="mx-1"
          :loading="submitProcessing"
          @click="handleSubmit(formData, submit, resetForm, processing, validate)"
        >
          {{ t('save') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useNotifications } from '@/composables/useNotifications'
import {
  createCredentialsApi,
  testCredentialsApi,
} from '@/modules/asset-management/api/credentials-api'
import TestConnectionBtn from '@/modules/asset-management/components/discovery-component/test-connection-btn.vue'
import CredentialsForm from '@/modules/asset-management/components/discovery-component/credentials-form.vue'
import {
  TEST_CONNECTION_TYPES,
  CREDENTIALS_DOCS_URL,
} from '@/modules/asset-management/helpers/credentials-config'

defineOptions({ name: 'CredentialDrawer' })

const { t } = useI18n()
const { isSaasApplication } = useLicenseComputed()
const { tenantPrefrences } = usePreferenceComputed()
const { errorNotification, successNotification } = useNotifications()

const emit = defineEmits(['refresh'])

const scope = 'https://www.googleapis.com/auth/admin.directory.device.chromeos.readonly'
const defaultData = {
  discoveryType: 'wmi',
  securityLevel: 'private_authentication',
}

const isDrawerOpen = ref(false)
const submitProcessing = ref(false)
const formData = ref({})
const testProcessing = ref(false)
const drawerRef = ref(null)

const oauthUrl = computed(() => {
  return `${tenantPrefrences.value?.baseUrl?.value || ''}/oauth/callback`
})

const trigger = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  formData.value = { ...defaultData }
}

const wait = (ms) => {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const getCode = async () => {
  const oauthCode = localStorage.getItem('app:oauth.code')
  if (!oauthCode) {
    await wait(2000)
    return getCode()
  }
  return oauthCode
}

const handleSubmit = async (item, submitFn, resetFormFn, processing, validate) => {
  if (item.discoveryType === 'oauth') {
    validate().then(() => {
      localStorage.removeItem('app:oauth.code')
      submitProcessing.value = true
      let updatedData = item
      const urlScope = encodeURIComponent(updatedData.scope)
      const oauthUrlWindow = window.open(
        `${updatedData.authUrl}?client_id=${updatedData.clientId}&redirect_uri=${oauthUrl.value}&scope=${urlScope}&response_type=code&access_type=offline&prompt=consent`,
        '_blank'
      )
      getCode()
        .then((oauthCode) => {
          updatedData = {
            ...updatedData,
            code: oauthCode,
          }
          resetFormFn(updatedData)
          if (oauthCode && typeof oauthCode === 'string') {
            oauthUrlWindow.close()
          }
          submitFn()
        })
        .finally(() => {
          submitProcessing.value = false
        })
    })
  } else {
    submitFn()
  }
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const handleCreateCredential = () => {
  submitProcessing.value = true
  return createCredentialsApi(formData.value)
    .then((createdCredential) => {
      submitProcessing.value = false
      isDrawerOpen.value = false
      // TFS-40290: emit the newly-created credential so the parent scan form
      // can auto-select it in the credential dropdown.
      emit('refresh', createdCredential)
    })
    .finally(() => {
      submitProcessing.value = false
    })
}

const resetForm = (data) => {
  formData.value = { ...data }
}

const testFn = (data) => {
  return testCredentialsApi(data).then((response) => {
    if (!response.discovered) {
      errorNotification({
        message: t('no_data_message'),
        description: response.errorMsg || '---',
      })
    } else if (response.discovered) {
      successNotification({
        message: t('connection_success'),
      })
    }
  })
}

const testConnection = (data) => {
  testProcessing.value = true
  testFn({
    credentialRest: data.item,
    ipAddress: data.ipAddress,
    pollerId: data.pollerId,
  }).finally(() => (testProcessing.value = false))
}
</script>
