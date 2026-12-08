<template>
  <AuthPageShell :max-width="520">
    <div class="user-consent-page">
      <!-- Header -->
      <div class="auth-header">
        <h2 class="auth-title portal-type">
          {{ branding.name }}
        </h2>
      </div>

      <FlotoForm layout="vertical" @submit="handleContinue">
        <FlotoFormItem rules="required" v-model="aggreed">
          <div class="consent-text">
            <MCheckbox v-model="aggreed" :checked="aggreed" class="consent-checkbox" />
            <span>
              By proceeding, you confirm that you have read and agreed to our
              <a
                :href="
                  concentDetails.consentType === 'url'
                    ? concentDetails.consentURL
                    : `/api/public/download/file/${
                        (concentDetails.consentAttachment || {} || {}).refFileName
                      }?isViewOnly=true${getToken}`
                "
                target="_blank"
                class="consent-link"
              >
                Privacy Policy.
              </a>
              Your personal data will be processed in line with the terms outlined in the policy.
              Please review it carefully before continuing.
            </span>
          </div>
        </FlotoFormItem>
        <template v-slot:submit>
          <div class="auth-submit-row">
            <MButton
              id="update-btn"
              block
              :disabled="!aggreed"
              type="submit"
              class="rounded auth-submit-btn font-semibold md-text-base"
              :loading="processing"
            >
              {{ tc('continue') }}
            </MButton>
            <MButton
              id="cancel-btn"
              block
              type="button"
              variant="default"
              class="rounded consent-cancel-btn font-semibold md-text-base"
              @click="performLogout"
            >
              {{ tc('cancel') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </div>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import moment from 'moment'
import emitter from '@utils/emitter'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import { getUserConsentApi } from '@modules/organization/privacy-setting-api'
import { updateUserProfileApi } from '@modules/users/users-api'
import { useAuthComputed, useAuthMethods } from '@state/auth/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { useBrandingComputed } from '@state/branding/helpers'
import { useModulesStore } from '@state/modulesStore'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'UserConsent',
})

// Router
const router = useRouter()

// Stores and composables
const modulesStore = useModulesStore()
const { __t, tc } = useI18n()

// Auth
const authComputed = useAuthComputed()
const authMethods = useAuthMethods()
const { loggedIn, accessToken, publicAccessToken, user } = authComputed
const { logout } = authMethods

// Preferences
const preferenceComputed = usePreferenceComputed()
const { isSetupCompleted } = preferenceComputed
const preferenceMethods = usePreferenceMethods()
const { fetchPreferences } = preferenceMethods

// License
const licenseComputed = useLicenseComputed()
const { mspPortal } = licenseComputed

// Branding
const brandingComputed = useBrandingComputed()
const { branding, motadataCompanyLogo } = brandingComputed

// Reactive data
const concentDetails = ref({})
const aggreed = ref(false)
const processing = ref(false)

// Computed properties
const companyLogo = computed(() => {
  return motadataCompanyLogo.value || '/images/default-logo.png'
})

const getToken = computed(() => {
  return `&mid=${loggedIn.value ? accessToken.value : publicAccessToken.value}`
})

// Methods
const getUserConsent = async () => {
  try {
    const data = await getUserConsentApi()
    concentDetails.value = data

    if (!loggedIn.value) {
      return router.replace(modulesStore.getModuleRoute('support-portal'))
    }

    if (!data.enabled) {
      return redirectToApplication()
    }

    if (data.enabled && !data.enforceConsentOnUpdate && user.value.consentAcceptedTime > 0) {
      return redirectToApplication()
    }

    if (
      data.enabled &&
      data.enforceConsentOnUpdate &&
      user.value.consentAcceptedTime > 0 &&
      user.value.consentAcceptedTime > data.consentPolicyLastUpdatedOn
    ) {
      return redirectToApplication()
    }

    return data
  } catch (error) {}
}

const handleContinue = async () => {
  if (aggreed.value) {
    processing.value = true
    try {
      await updateUserProfileApi(
        user.value.userType,
        { id: user.value.id, consentAcceptedTime: moment().valueOf() },
        undefined,
        false
      )
      processing.value = false
      return redirectToApplication()
    } catch (error) {
      processing.value = false
    }
  }
}

const performLogout = () => {
  const currentUser = user.value
  logout()
  emitter.emit('auth:logout', currentUser)
  router.replace(modulesStore.getModuleRoute('support-portal'))
}

const redirectToApplication = async () => {
  if (!loggedIn.value) {
    return router.replace(modulesStore.getModuleRoute('support-portal'))
  }

  try {
    await fetchPreferences()
  } catch (error) {}

  const isProductSetupRedirection = !isSetupCompleted.value && user.value.superAdminRole

  if (mspPortal.value) {
    return router.replace(modulesStore.getModuleRoute('support-portal'))
  }

  if (user.value.userType === 'requester') {
    return router.replace(modulesStore.getModuleRoute('support-portal'))
  } else {
    if (isProductSetupRedirection) {
      return router.replace(modulesStore.getModuleRoute('product-setup'))
    }
    router.replace(modulesStore.getModuleRoute('dashboard'))
  }
}

// Lifecycle
onMounted(() => {
  getUserConsent()
})

// Set page title (Vue 3 equivalent of page() method)
// This would typically be handled by a meta plugin or router meta
document.title = __t('user_consent')
</script>
