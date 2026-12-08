<template>
  <FlotoContentLoader :loading="loading" class="flex flex-col">
    <IncomingEmailConfigForm
      v-if="defaultValue.id"
      ref="incomingFormRef"
      :oauth-url="getOauthUrl"
      :oauth-email-client-url="oauthEmailClientUrl"
      :default-value="defaultValue"
      :processing="processing"
      :back-route="backRoute"
      @processing="processing = $event"
      @save="handleSubmit"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useModules } from '@/composables/useModules'
import { useWorkflowPickerDataLoader } from '@/components/workflow/composables/useWorkflowPickerDataLoader'
import Constants from '@constants'
import { getTenantPrefrencesApi } from '@modules/organization/tenant-prefrences-api'
import { updateIncomingEmailConfigApi, getIncomingEmailConfigApi } from '../it-infrastructure-api'
import IncomingEmailConfigForm from './incoming-email-config-form.vue'

defineOptions({ name: 'EditIncomingEmailConfig' })

const router = useRouter()
const route = useRoute()
const { getModuleRoute } = useModules()
const { tenantPrefrences } = usePreferenceComputed()
const { ensurePickerData } = useWorkflowPickerDataLoader()

// Pre-load picker data
ensurePickerData(['category', 'technicianGroup', 'company'], Constants.REQUEST)

const loading = ref(true)
const processing = ref(false)
const defaultValue = ref({})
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
getTenantPrefrences().then(() => {
  getIncomingEmailConfig(route.params.id)
})

function getTenantPrefrences() {
  return getTenantPrefrencesApi().then((data) => {
    oauthEmailClientUrl.value = data.oauthEmailClientUrl
    return data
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

function getIncomingEmailConfig(id) {
  return getIncomingEmailConfigApi(id).then(
    (response) => {
      defaultValue.value = response
      loading.value = false
    },
    () => router.replace({ name: '404' })
  )
}

async function handleSubmit(data) {
  if (data.emailProvider !== 'other') {
    handleUpdate(data)
    return
  }
  if (data.emailAuthType === 'basic_auth') {
    handleUpdate(data)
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
        handleUpdate(updatedData)
      })
      .finally(() => {
        processing.value = false
      })
  }
}

function handleUpdate(data) {
  processing.value = true
  return updateIncomingEmailConfigApi(data)
    .then(() => {
      localStorage.removeItem('app:oauth.code')
      router.push(backRoute.value)
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
