<template>
  <div class="w-full p-12">
    <div class="w-full mx-auto">
      <div class="mb-8 text-center">
        <h1 class="font-semibold text-neutral-darkest mb-2">
          {{ t('email_setup') }}
        </h1>
        <p class="text-base text-light m-0">
          {{ t('email_setup_description') }}
        </p>
      </div>

      <div
        class="rounded border border-solid border-neutral-light bg-gradient p-5 mb-4 flex items-center gap-2"
      >
        <p class="text-light">{{ t('email_setup_info') }}</p>
        <MButton type="transparent" size="small" variant="secondary" @click="openEmailDocs">
          {{ t('doc') }}
        </MButton>
      </div>

      <div class="bg-white border border-neutral-lighter rounded-lg">
        <FlotoScrollView ref="scrollViewRef" class="p-5 max-h-[calc(100vh-300px)]">
          <!-- Email Configuration Card - Show when config exists -->
          <EmailConfigCard
            v-if="hasExistingConfig && displayConfig"
            :config="displayConfig"
            @delete="handleDelete"
          />

          <!-- Email Setup Form - Show when no existing config -->
          <EmailConfigForm
            v-else
            ref="formRef"
            v-model="formData"
            :oauth-url="oauthUrl"
            :security-type-options="securityTypeOptions"
            :email-auth-type-options="emailAuthTypeOptions"
            @provider-change="onEmailProviderChange"
            @email-config-deleted="emit('email-config-deleted')"
          />

          <div v-if="showManualSaveButton" class="mt-6 flex justify-end">
            <MButton variant="primary" :loading="savingEmailConfig" @click="handleManualSave">
              {{ t('save') }}
            </MButton>
          </div>
        </FlotoScrollView>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { useOrganizationComputed, useOrganizationMethods } from '@/state/organization/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getEncryptedPassword } from '@/utils/password'
import { useI18n } from '@/composables/useI18n'
import { getTenantPrefrencesApi } from '@/modules/organization/tenant-prefrences-api'
import {
  createOutgoingEmailConfigApi,
  getOutgoingEmailConfigsApi,
  deleteOutgoingEmailConfigApi,
} from '@/modules/it-infrastructure/it-infrastructure-api'
import EmailConfigCard from './EmailConfigCard.vue'
import EmailConfigForm from './EmailConfigForm.vue'
import { useNotifications } from '@/composables/useNotifications'
import i18n, { loadModuleTranslations } from '@/i18n'

defineOptions({
  name: 'EmailSetupStep',
})

const emit = defineEmits([
  'next',
  'back',
  'email-config-deleted',
  'email-config-status-change',
  'email-config-saved',
])
const { t } = useI18n()

const { organization } = useOrganizationComputed()
const { fetchOrganization } = useOrganizationMethods()
const { tenantPrefrences } = usePreferenceComputed()
const { errorNotification, successNotification } = useNotifications()
// Form reference for validation
const formRef = ref(null)
const scrollViewRef = ref(null)

// Initial form data - single source of truth
const getInitialFormData = () => ({
  name: '',
  email: '',
  emailProvider: 'outlook',
  mapiConnectType: 'graph',
  code: null,
  outgoingEnabled: true,
  outgoing: {
    protocol: 'SMTP',
    senderName: '',
    replyToEmail: '',
    server: '',
    port: '',
  },
  securityType: '',
  emailAuthType: 'basic_auth',
  userName: '',
  password: '',
  clientId: '',
  clientSecret: '',
  authUrl: '',
  tokenUrl: '',
  scope: '',
  proxyConfigId: undefined,
  outgoingConfigId: null,
})

// Form data - matching Vue 2 structure with outgoing sections
let formData = reactive(getInitialFormData())

// OAuth URLs - using tenant preferences baseUrl like Vue 2
const oauthUrl = computed(() => {
  // Match Vue 2: ${this.tenantPrefrences.baseUrl.value}/oauth/callback
  const baseUrl = tenantPrefrences.value?.baseUrl?.value || window.location.origin
  return `${baseUrl}/oauth/callback`
})

// Pull from tenant preferences directly (first-time setup friendly)
const oauthEmailClientUrl = ref('')

// Options - matching Vue 2 structure
const securityTypeOptions = [
  { text: t('none'), key: 'none', value: 'none' },
  { text: t('tls'), key: 'tls', value: 'tls' },
  { text: t('ssl'), key: 'ssl', value: 'ssl' },
]

const emailAuthTypeOptions = computed(() => [
  { text: t('basic_auth'), value: 'basic_auth' },
  { text: t('oauth'), value: 'oauth' },
])

const senderNameAutoValue = ref('')
const replyToAutoValue = ref('')
const senderNameTouched = ref(false)
const replyToTouched = ref(false)

watch(
  () => formData.outgoing.senderName,
  (newValue) => {
    if (senderNameTouched.value) {
      return
    }
    if (newValue !== senderNameAutoValue.value) {
      senderNameTouched.value = true
    }
  }
)

watch(
  () => formData.outgoing.replyToEmail,
  (newValue) => {
    if (replyToTouched.value) {
      return
    }
    if (newValue !== replyToAutoValue.value) {
      replyToTouched.value = true
    }
  }
)

// State
const processing = ref(false)
const configsLoaded = ref(false)
const outgoingConfig = ref(null)
const savingEmailConfig = ref(false)
// Computed: Check if we have existing configuration to display
const hasExistingConfig = computed(() => {
  if (!configsLoaded.value) return false
  return !!outgoingConfig.value
})

// Computed: Get display config for card
const displayConfig = computed(() => {
  const primary = outgoingConfig.value
  if (!primary) return null

  return {
    name: primary.name || '—',
    email: primary.email || '—',
    emailProvider: primary.emailProvider || 'other',
    mapiConnectType: primary.mapiConnectType || null,
    outgoing: {
      protocol: primary.protocol?.toUpperCase() || '—',
      server: primary.server || '—',
      port: primary.port || '—',
      senderName: primary.senderName || '—',
      replyToEmail: primary.replyToEmail || '—',
      enabled: primary.enabled,
      authenticationNeeded: primary.authenticationNeeded,
    },
    securityType: primary.securityType || '—',
    emailAuthType: primary.emailAuthType || '—',
    outgoingConfigId: primary.id || null,
  }
})

// MAPI sign-in distinguishes Graph API from Exchange Web Services by protocol,
// mirroring the admin outgoing-email-config-form contract
const oauthProtocol = computed(() => {
  if (formData.emailProvider === 'outlook') {
    return formData.mapiConnectType === 'ews' ? 'mapi' : 'mapi_graph'
  }
  return (formData.outgoing.protocol || 'SMTP').toLowerCase()
})

// Methods
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const getCode = async () => {
  const oauthCode = localStorage.getItem('app:oauth.code')
  if (!oauthCode) {
    await wait(2000)
    return getCode()
  }
  return oauthCode
}

// Internal function to trigger OAuth flow
const ensureActivationCode = async () => {
  if (organization.value?.agentActivationCode) {
    return organization.value.agentActivationCode
  }
  try {
    await fetchOrganization({ force: true })
  } catch (error) {
    errorNotification({
      message: t('error'),
      description: error?.message || t('error'),
      key: 'email-setup-activation-error',
    })
  }
  return organization.value?.agentActivationCode || ''
}

const ensureOauthClientUrl = async () => {
  if (oauthEmailClientUrl.value?.trim()) {
    return oauthEmailClientUrl.value
  }
  try {
    const prefs = await getTenantPrefrencesApi()
    oauthEmailClientUrl.value = prefs?.oauthEmailClientUrl || ''
  } catch (error) {
    errorNotification({
      message: t('error'),
      description: error?.message || t('error'),
      key: 'email-setup-oauth-url-error',
    })
  }
  return oauthEmailClientUrl.value
}

const triggerOAuthFlow = async (emailProvider) => {
  const clientUrl = await ensureOauthClientUrl()
  if (emailProvider === 'other' || !clientUrl) {
    return
  }

  try {
    processing.value = true
    localStorage.removeItem('app:oauth.code')

    const activationCode = await ensureActivationCode()
    if (!activationCode) {
      errorNotification({
        message: t('error'),
        description: 'Activation code missing. Please try again.',
        key: 'activation_code_missing',
      })
      return
    }

    const url = clientUrl.replace('{email_provider}', emailProvider)
    const encryptedActivation = getEncryptedPassword(activationCode)
    const r = btoa(encryptedActivation)
    const protocol = oauthProtocol.value

    const emailProviderUrl = `${url}?configType=outgoing&redirect_uri=${encodeURIComponent(
      oauthUrl.value
    )}&protocol=${protocol}&activationCode=${encodeURIComponent(
      activationCode
    )}&r=${encodeURIComponent(r)}`

    const oauthUrlWindow = window.open(emailProviderUrl, '_blank')
    const code = await getCode()

    if (code && typeof code === 'string') {
      oauthUrlWindow?.close()
      formData.code = code

      successNotification({
        message: t('success'),
        description: t('microsoft_oauth_configured_successfully'),
        key: 'microsoft_oauth_success',
      })

      await autoSaveProviderConfig(emailProvider)

      if (formData.email) {
        const emailParts = formData.email.split('@')
        if (!senderNameTouched.value) {
          const derivedName = emailParts[0] || formData.email
          senderNameAutoValue.value = derivedName
          formData.outgoing.senderName = derivedName
        }
        if (!replyToTouched.value) {
          replyToAutoValue.value = formData.email
          formData.outgoing.replyToEmail = formData.email
        }
      }
    }
  } catch (error) {
    errorNotification({
      message: t('error'),
      description: error?.message || t('error'),
      key: 'email-setup-oauth-error',
    })
  } finally {
    processing.value = false
  }
}

// Handler called directly from EmailProviderPicker component (user-initiated)
const onEmailProviderChange = async (emailProvider, mapiConnectType) => {
  formData.emailProvider = emailProvider
  formData.mapiConnectType = emailProvider === 'other' ? null : mapiConnectType || 'graph'

  if (emailProvider === 'other') {
    formData.emailAuthType = 'basic_auth'
    return
  }

  await triggerOAuthFlow(emailProvider)
}

// Reset form data to initial state
const resetFormData = () => {
  Object.assign(formData, getInitialFormData())
}

const handleDelete = async () => {
  try {
    processing.value = true

    if (outgoingConfig.value?.id) {
      await deleteOutgoingEmailConfigApi(outgoingConfig.value.id)
    }

    // Reset configs - form will show automatically
    outgoingConfig.value = null
    configsLoaded.value = false

    // Reset form data to initial state
    resetFormData()

    emit('email-config-deleted')
    localStorage.removeItem('app:oauth.code')
  } catch (error) {
    errorNotification({
      message: t('error'),
      description: error?.message || t('error'),
      key: 'email-config-delete-error',
    })
    throw error
  } finally {
    processing.value = false
  }
}

const openEmailDocs = () => {
  window.open(
    'https://docs.motadata.com/serviceops-docs/admin-section/support-channels/emails/',
    '_blank',
    'noopener'
  )
}

// Validate form - triggers FlotoForm validation
const validateForm = async () => {
  // If form is not visible (existing config card shown), skip validation
  if (hasExistingConfig.value) {
    return true
  }

  // Check if at least one email configuration is enabled (for "other" provider)
  // Validate using FlotoForm if available
  if (formRef.value && typeof formRef.value.validate === 'function') {
    try {
      await formRef.value.validate()
      return true
    } catch (error) {
      // Validation failed - error is already shown by FlotoForm
      return false
    }
  }

  return true
}

// Load existing email configurations - get first element from both APIs
const loadExistingConfigs = async () => {
  try {
    outgoingConfig.value = null

    const outgoingResponse = await getOutgoingEmailConfigsApi()
    const firstOutgoing = outgoingResponse.items?.[0]
    if (firstOutgoing) {
      outgoingConfig.value = firstOutgoing
    }

    configsLoaded.value = true
  } catch (error) {
    errorNotification({
      message: t('error'),
      description: error?.message || t('error'),
      key: 'email-config-load-error',
    })
    configsLoaded.value = true
  }
}

// Save email configuration - called from parent component on Next
const saveEmailConfig = async () => {
  // If existing config is present, skip save API and just proceed to next page
  if (hasExistingConfig.value) {
    return { skipped: true, existing: true }
  }

  // Validate form first - this will check checkboxes and show error if needed
  const isValid = await validateForm()
  if (!isValid) {
    return false
  }

  // if (formData.emailProvider === 'outlook' && !formData.code) {
  //   throw new Error(t('please_complete_microsoft_oauth_authentication'))
  // }

  const results = {}
  const emailFilter = { allowEmails: [], allowDomains: [], ignoreEmails: [], ignoreDomains: [] }
  savingEmailConfig.value = true

  try {
    if (formData.emailProvider === 'outlook') {
      // Microsoft/Outlook: Only outgoing API
      // Set emailAuthType to null for Microsoft/Outlook
      const outlookData = {
        ...formData,
        emailAuthType: null,
        protocol: 'mapi',
        mapiConnectType: formData.mapiConnectType || 'graph',
        replyToEmail: formData.email,
        enabled: true,
        primary: true,
        emailFilter,
      }
      results.outgoing = await createOutgoingEmailConfigApi(outlookData)
    } else if (formData.emailProvider === 'other') {
      const outgoingData = {
        ...formData,
        protocol: (formData.outgoing.protocol || 'SMTP').toLowerCase(),
        senderName: formData.outgoing.senderName || formData.email.split('@')[0],
        replyToEmail: formData.outgoing.replyToEmail || formData.email,
        port: formData.outgoing.port || '',
        server: formData.outgoing.server || '',
        enabled: true,
        primary: true,
        authenticationNeeded: true,
        emailFilter,
      }
      results.outgoing = await createOutgoingEmailConfigApi(outgoingData)
    }

    if (results.outgoing) {
      outgoingConfig.value = results.outgoing
      configsLoaded.value = true
      emit('email-config-saved', results)
      await scrollToTop()
    }

    return results
  } catch (error) {
    errorNotification({
      message: t('error'),
      description: error?.message || t('error'),
      key: 'email-config-save-error',
    })
    throw error
  } finally {
    savingEmailConfig.value = false
  }
}

const autoSaveProviderConfig = async (provider) => {
  if (provider !== 'outlook') {
    return
  }

  try {
    await saveEmailConfig()
  } catch (error) {
    // Errors already surfaced via notification handler in saveEmailConfig
  }
}

const showManualSaveButton = computed(() => {
  return !hasExistingConfig.value && formData.emailProvider === 'other'
})

const handleManualSave = async () => {
  if (savingEmailConfig.value) {
    return
  }
  try {
    const result = await saveEmailConfig()
    if (result === false) {
      return
    }
    successNotification({
      message: t('success'),
      description: t('saved_successfully', {
        resource: t('email_configuration'),
      }),
      key: 'email-config-save-success',
    })
  } catch (error) {
    // saveEmailConfig already reports the error via notification
  }
}

const getScrollElement = () => {
  if (!scrollViewRef.value) {
    return null
  }

  const el = scrollViewRef.value.$el || scrollViewRef.value
  if (!el) {
    return null
  }

  return el.querySelector?.('.ps-container') || el
}

const scrollToTop = async () => {
  await nextTick()
  const container = getScrollElement()
  if (!container) {
    return
  }

  if (typeof container.scrollTo === 'function') {
    container.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  } else {
    container.scrollTop = 0
  }
}

// Expose methods to parent component
defineExpose({
  saveEmailConfig,
  validateForm,
  loadExistingConfigs,
  hasEmailConfig: hasExistingConfig,
})

watch(
  hasExistingConfig,
  (value) => {
    emit('email-config-status-change', value)
  },
  { immediate: true }
)

// Watch email changes to auto-populate senderName and replyToEmail
watch(
  () => formData.email,
  (newEmail) => {
    if (!newEmail) {
      if (!senderNameTouched.value) {
        senderNameAutoValue.value = ''
        formData.outgoing.senderName = ''
      }
      if (!replyToTouched.value) {
        replyToAutoValue.value = ''
        formData.outgoing.replyToEmail = ''
      }
      return
    }

    const emailParts = newEmail.split('@')
    if (!senderNameTouched.value) {
      const derivedName = emailParts[0] || newEmail
      senderNameAutoValue.value = derivedName
      formData.outgoing.senderName = derivedName
    }
    if (!replyToTouched.value) {
      replyToAutoValue.value = newEmail
      formData.outgoing.replyToEmail = newEmail
    }
  }
)

// Watch email provider changes to reload existing configs

// Initialize component on mount
onMounted(async () => {
  // Load IT infrastructure module translations for email configuration
  const currentLocale = i18n.global.locale.value || 'en'
  await loadModuleTranslations('it-infrastructure-module', currentLocale)

  // Fetch tenant preferences and load configs in parallel
  const [preferencesResult] = await Promise.allSettled([
    getTenantPrefrencesApi(),
    loadExistingConfigs(),
  ])

  if (preferencesResult.status === 'fulfilled') {
    oauthEmailClientUrl.value = preferencesResult.value?.oauthEmailClientUrl || ''
  }
})
</script>

<style lang="less" scoped>
// No custom styles - using Tailwind utility classes
</style>
