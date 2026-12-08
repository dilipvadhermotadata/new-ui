<template>
  <AuthPageShell :max-width="520">
    <div class="mfa-enroll-rebrand">
      <!-- <h2
        v-if="branding.loginScreenPreference === 'separate_login_screen'"
        class="auth-subtitle mfa-brand-name"
      >
        {{
          isCurrentLoginForPortal
            ? branding.customerPortalTitle
            : branding.technicianPortalTitle
        }}
      </h2>
      <h2 v-else class="auth-subtitle mfa-brand-name">
        {{ branding.name }}
      </h2> -->

      <MAlert v-if="authError" :closable="false" type="error" banner class="!mb-4">
        <div>{{ __t('invalid_credentials') }}</div>
      </MAlert>
      <MAlert
        v-if="route.query.message || resendMessage"
        :closable="false"
        type="success"
        banner
        class="!mb-4"
      >
        <div>{{ resendMessage || route.query.message }}</div>
      </MAlert>

      <!-- authentication steps start -->
      <template v-if="!(mfaRecoveryCode || []).length">
        <!-- Header -->
        <div class="mfa-header">
          <div class="mfa-icon-badge" aria-hidden="true">
            <MIcon name="shield-alt" />
          </div>
          <h1 class="auth-title mfa-title">Setup Two-factor Authentication</h1>
        </div>

        <p class="mfa-intro">
          Your administrator enabled the Two-factor Authentication. Two-factor Authentication
          improves the security of your account. In addition to your normal credentials, you'll also
          need to provide an authentication code when logging in.
          <br />
          <br />
          Please follow the next steps in order to configure the Two-factor Authentication.
        </p>

        <!-- Step 1 -->
        <div class="mfa-step-title">Step 1: Install Authenticator app</div>
        <div class="mfa-step-text">
          Install authenticator app on your phone. You can use any authentication app, but we
          recommend the following:
        </div>
        <div class="mfa-app-list">
          <div class="mfa-app-os">
            <div>Android:</div>
            <div>iOS:</div>
          </div>
          <div class="mfa-app-links">
            <div class="mfa-app-row">
              <a
                target="_blank"
                href="https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2"
              >
                Google Authenticator
              </a>
              <a
                target="_blank"
                href="https://play.google.com/store/apps/details?id=com.azure.authenticator"
              >
                Microsoft Authenticator
              </a>
              <a
                target="_blank"
                href="https://play.google.com/store/apps/details?id=com.authy.authy"
              >
                Authy
              </a>
              <a
                target="_blank"
                href="https://play.google.com/store/apps/details?id=com.duosecurity.duomobile"
              >
                Duo
              </a>
            </div>
            <div class="mfa-app-row">
              <a
                target="_blank"
                href="https://apps.apple.com/us/app/google-authenticator/id388497605"
              >
                Google Authenticator
              </a>
              <a
                target="_blank"
                href="https://apps.apple.com/us/app/microsoft-authenticator/id983156458"
              >
                Microsoft Authenticator
              </a>
              <a target="_blank" href="https://apps.apple.com/us/app/twilio-authy/id494168017">
                Authy
              </a>
              <a target="_blank" href="https://apps.apple.com/us/app/duo-mobile/id422663827">Duo</a>
            </div>
          </div>
        </div>

        <!-- Step 2 -->
        <div class="mfa-step-title">Step 2: Scan QR Code</div>
        <div class="mfa-step-text">
          In the app, choose to add an account and scan the following QR code.
        </div>
        <div v-if="qrimg" class="mfa-qr-frame">
          <!-- TFS-42935 M2: not lazy, the inline QR must render immediately -->
          <img :src="qrimg" alt="QR Code" />
        </div>
        <MCollapse :bordered="false" class="flex-1 size-small mfa-collapse" :accordion="false">
          <MCollapsePanel key="qrcode-string">
            <template v-slot:header>
              <a class="mb-0"> Can't scan the QR code? </a>
            </template>
            <div class="mfa-step-text mb-1">
              If you are unable to scan the QR code, enter the below time-based key manually.
            </div>
            <FlotoFormItem read-only :validation-label="__t('activation_code')">
              <MInput id="activation-code-input" :value="mfaDetails.mfaSecretCode">
                <template v-slot:addonAfter>
                  <MTooltip>
                    <template v-slot:trigger>
                      <div
                        class="cursor-pointer"
                        @mouseleave="mfaSecretCode = false"
                        @click="clickMfaSecretCode"
                      >
                        <MIcon name="copy" class="action-menu-icon current-color" />
                      </div>
                    </template>
                    {{ mfaSecretCode ? t('copied') : t('click_to_copy') }}
                  </MTooltip>
                </template>
              </MInput>
            </FlotoFormItem>
          </MCollapsePanel>
        </MCollapse>

        <!-- Step 3 -->
        <div class="mfa-step-title">Step 3: Confirm Setup</div>
        <FlotoForm id="enroll_form" name="enroll_form" layout="vertical" @submit="handleVarify">
          <PasswordInput
            id="password"
            v-model="password"
            always-visible
            :placeholder="t('authentication_code')"
            :validation-label="t('authentication_code')"
            autofocus
            rules="required"
            class="material-input"
          />
          <template v-slot:submit>
            <div class="auth-action-row auth-action-row--end">
              <FlotoLink
                :to="{ name: 'auth.login' }"
                variant="default"
                as-button
                class="auth-outline-btn"
              >
                {{ tc('cancel') }}
              </FlotoLink>
              <MButton
                type="submit"
                :loading="inProgress"
                class="rounded auth-submit-btn font-semibold md-text-base"
              >
                {{ tc('confirm_text') }}
              </MButton>
            </div>
          </template>
        </FlotoForm>
      </template>
      <!-- authentication steps end -->

      <!-- recovery code start -->
      <template v-else>
        <div class="mfa-header">
          <div class="mfa-icon-badge" aria-hidden="true">
            <MIcon name="shield-alt" />
          </div>
          <h1 class="auth-title mfa-title">Recovery Codes</h1>
        </div>
        <p class="mfa-intro">
          Recovery codes are used to access your account when you cannot receive codes from your
          authentication app.
          <br />
          We strongly recommend that you copy or download your recovery codes and keep them safe.
        </p>
        <div class="mfa-recovery-codes">
          <div v-for="chunkCode in mfaRecoveryCode" :key="chunkCode" class="mfa-recovery-row">
            <span v-for="code in chunkCode" :key="code" class="mfa-recovery-code">
              {{ code }}
            </span>
          </div>
        </div>
        <div class="auth-action-row auth-action-row--end">
          <MButton
            variant="default"
            :loading="processing"
            class="auth-outline-btn"
            @click="handleDownload"
          >
            Download
          </MButton>
          <MButton variant="default" class="auth-outline-btn" @click="handleCopy"> Copy </MButton>
          <MButton class="rounded auth-submit-btn font-semibold md-text-base" @click="handleLogout">
            Finish Setup
          </MButton>
        </div>
      </template>
      <!-- recovery code end -->
    </div>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Chunk from 'lodash/chunk'
import PasswordInput from '@components/password-input.vue'
import { useSupportPortalConfigComputed } from '@state/support-portal-config/helpers'
import { useAuthComputed, useAuthMethods } from '@state/auth/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useBrandingStore } from '@state/branding'
import { useCurrentModule } from '@composables/useCurrentModule'
import { useI18n } from '@/composables/useI18n'
import { generateQrCodeForAssetUsingQrData } from '@utils/qrcode'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { getDecryptedPassword } from '@utils/password'
import { getEnrollMfaApi, validateMultiFactorAuthApi } from '@src/modules/auth/auth-api'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import { attachmentDownloadApi } from '@data/attachment'
import { portalSegment } from '@utils/portal-path'

defineOptions({
  name: 'MultiFactoreAuthEnroll',
})
// Router and route
const router = useRouter()
const route = useRoute()

// Stores and composables
const brandingStore = useBrandingStore()
const currentModule = useCurrentModule()
const { __t, t, tc } = useI18n()

// State from composables
const supportPortalConfig = useSupportPortalConfigComputed()
const { twoFactorAuthToken } = useAuthComputed()
const { setTwoFactorAuthToken } = useAuthMethods()

// Reactive data
const processing = ref(false)
const isCurrentLoginForPortal = ref(route.query.portal)
const authError = ref(null)
const inProgress = ref(false)
const resendMessage = ref(null)
const mfaDetails = ref({})
const qrimg = ref(null)
const password = ref('')
const mfaSecretCode = ref(false)
const copyText = ref('')
const mfaRecoveryCode = ref([])

// Computed properties
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
      loginScreenPreference: 'combined_login_screen',
      customerPortalTitle: 'Customer Portal',
      technicianPortalTitle: 'Technician Portal',
    }
  )
})

const companyLogo = computed(() => {
  return brandingStore.logo || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

// Methods
const enrollMfa = () => {
  const encryptedToken = twoFactorAuthToken.value
  const decryptedToken = atob(encryptedToken)
  const tokenJson = JSON.parse(decryptedToken)
  if (Object.keys(tokenJson).length) {
    return getEnrollMfaApi(tokenJson.access_token).then((mfaData) => {
      const mfaDetailsData = {
        ...mfaData,
        mfaSecretCode: getDecryptedPassword(mfaData.mfaSecretCode),
        mfaQrCode: getDecryptedPassword(mfaData.mfaQrCode),
      }
      mfaDetails.value = mfaDetailsData
      if (mfaDetailsData.mfaQrCode) {
        generateQrCodeForAssetUsingQrData(mfaDetailsData.mfaQrCode).then((qrcodeStr) => {
          qrimg.value = qrcodeStr
        })
      }
    })
  }
}
const handleLogout = () => {
  setTwoFactorAuthToken(null)
  router.push({ name: 'auth.login' })
}

const handleVarify = () => {
  inProgress.value = true
  const encryptedToken = twoFactorAuthToken.value
  const decryptedToken = atob(encryptedToken)
  const tokenJson = JSON.parse(decryptedToken)
  validateMultiFactorAuthApi(tokenJson.access_token, password.value)
    .then((data) => {
      inProgress.value = false
      if (!data.mfaRecoveryCode) {
        handleLogout()
        return
      }
      const recoveryCodes = data.mfaRecoveryCode
      mfaRecoveryCode.value = Chunk(
        recoveryCodes.map((i) => getDecryptedPassword(i)),
        2
      )
      const text = recoveryCodes.map((i) => getDecryptedPassword(i))
      const copyTextValue = text.reduce((result, code) => {
        return `${result ? `${result}\n${code}` : `${code}`}`
      }, '')
      copyText.value = copyTextValue
    })
    .finally(() => {
      inProgress.value = false
    })
}
const clickMfaSecretCode = () => {
  copyToClipboard(mfaDetails.value.mfaSecretCode)
  mfaSecretCode.value = true
}

const handleDownload = () => {
  const encryptedToken = twoFactorAuthToken.value
  const decryptedToken = atob(encryptedToken)
  const tokenJson = JSON.parse(decryptedToken)
  processing.value = true
  return attachmentDownloadApi(
    `analytics/${portalSegment()}download/user/mfarecoverycode`,
    'Recovery_Codes.pdf',
    undefined,
    {
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
      },
    }
  ).then(() => {
    processing.value = false
  })
}

const handleCopy = () => {
  // const text = [
  //   'sEfJ9Ye9',
  //   'PC1zO6Dk',
  //   'BloyEld1',
  //   'eLNBa1pb',
  //   'Xke5WYH7',
  //   'zU9lxj00',
  //   'gQv5J8QY',
  //   'IkFEBaWE',
  //   'Yiiv7tlk',
  //   'w0sg7g6Y',
  // ]
  // // recoveryCodes.map((i) => getDecryptedPassword(i))
  // const copyText = text.reduce((result, code) => {
  //   return `${result ? `${result}\n${code}` : `${code}`}`
  // }, '')
  copyToClipboard(copyText.value)
  // navigator.clipboard.writeText(copyText.value)
}

// Initialize on mount
onMounted(() => {
  // Set page title - equivalent to page() function in Vue 2
  document.title = __t('login')
  enrollMfa()
})
</script>
