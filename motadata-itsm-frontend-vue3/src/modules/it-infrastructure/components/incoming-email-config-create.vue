<template>
  <FlotoContentLoader :loading="loading" class="flex flex-col">
    <IncomingEmailConfigForm
      v-if="!loading"
      ref="incomingFormRef"
      :oauth-url="getOauthUrl"
      :oauth-email-client-url="oauthEmailClientUrl"
      :default-value="defaultIncomingEmailConfigData"
      :processing="processing"
      :back-route="backRoute"
      @processing="processing = $event"
      @save="handleSubmit"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import CloneDeep from 'lodash/cloneDeep'
import { getTenantPrefrencesApi } from '@modules/organization/tenant-prefrences-api'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useModules } from '@/composables/useModules'
import { useWorkflowPickerDataLoader } from '@/components/workflow/composables/useWorkflowPickerDataLoader'
import Constants from '@constants'
import { defaultIncomingEmailConfig } from '@/data/it-infrastructure'
import { createIncomingEmailConfigApi } from '../it-infrastructure-api'
import IncomingEmailConfigForm from './incoming-email-config-form.vue'

defineOptions({ name: 'IncomingEmailConfigCreate' })

const props = defineProps({
  parentId: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
})

const router = useRouter()
const { getModuleRoute } = useModules()
const { tenantPrefrences } = usePreferenceComputed()
const { ensurePickerData } = useWorkflowPickerDataLoader()

// Pre-load picker data
ensurePickerData(['category', 'technicianGroup', 'company'], Constants.REQUEST)

const defaultIncomingEmailConfigData = CloneDeep(defaultIncomingEmailConfig)
const loading = ref(false)
const processing = ref(false)
const oauthEmailClientUrl = ref('')
const incomingFormRef = ref(null)

const backRoute = computed(() => {
  return getModuleRoute('it-infrastructure', 'email-server-config', {
    query: { tab: 'incoming' },
  })
})

const getOauthUrl = computed(() => {
  return `${tenantPrefrences.value.baseUrl.value}/oauth/callback`
})

// created() equivalent
getTenantPrefrences()

function getTenantPrefrences() {
  getTenantPrefrencesApi().then((data) => {
    oauthEmailClientUrl.value = data.oauthEmailClientUrl
    loading.value = false
  })
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function getCode() {
  const oauthCode = localStorage.getItem('app:oauth.code')
  if (!oauthCode) {
    await wait(2000)
    return getCode()
  }
  return oauthCode
}

async function handleSubmit(data) {
  if (data.emailProvider !== 'other') {
    handleCreate(data)
    return
  }
  if (data.emailAuthType === 'basic_auth') {
    handleCreate(data)
  } else if (data.emailAuthType === 'oauth') {
    localStorage.removeItem('app:oauth.code')
    processing.value = true
    let updatedData = data
    const urlScope = encodeURIComponent(updatedData.scope)
    const oauthUrlWindow = window.open(
      `${updatedData.authUrl}?client_id=${updatedData.clientId}&redirect_uri=${getOauthUrl.value}&scope=${urlScope}&response_type=code&access_type=offline&prompt=select_account`,
      '_blank'
    )
    getCode()
      .then((oauthCode) => {
        updatedData = {
          ...updatedData,
          code: oauthCode,
        }
        if (oauthCode && typeof oauthCode === 'string') {
          oauthUrlWindow.close()
        }
        handleCreate(updatedData)
      })
      .finally(() => {
        processing.value = false
      })
  }
}

function handleCreate(data) {
  processing.value = true
  return createIncomingEmailConfigApi(data)
    .then(() => {
      localStorage.removeItem('app:oauth.code')
      router.push(backRoute.value)
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
