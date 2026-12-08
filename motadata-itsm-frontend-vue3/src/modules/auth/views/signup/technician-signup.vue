<template>
  <MRow
    v-if="!loading"
    align="center"
    justify="center"
    class="h-100 main-signup-layout"
    :gutter="0"
  >
    <Background />
    <MCol :xxl="6" :xl="6" auto-size class="signup-layout-card">
      <MCard class="rounded-lg card-shadow" :bordered="false">
        <MRow :gutter="0">
          <MCol :size="6" class="flex flex-col justify-start px-2 signup-form">
            <div class="flex flex-col justify-between h-full">
              <div class="mb-10 flex flex-col">
                <div class="text-left max-w-36 mt-2 mb-0 flex">
                  <FlotoLink :to="homeRoute">
                    <img loading="lazy" :src="companyLogo" height="50" />
                  </FlotoLink>
                </div>
              </div>
              <div class="flex flex-col h-full flex-1 min-h-0 justify-center">
                <h2 class="text-neutral-darkest m-0 font-semibold !mb-2 portal-type">
                  {{ t('signup') }}
                </h2>
                <h6 class="text-neutral m-0 md-text-xs flex justify-start !font-normal !mb-8">
                  <span
                    >{{ t('sign_up_to_continue_to_our') }}
                    {{ branding.technicianPortalTitle || 'Technician Portal' }}
                  </span>
                </h6>

                <MAlert
                  v-if="error"
                  :closable="false"
                  type="error"
                  :show-icon="true"
                  banner
                  class="!mb-4"
                >
                  <div class="!mx-3">{{ error }}</div>
                </MAlert>

                <FlotoForm
                  id="technician_signup_form"
                  name="technician_signup_form"
                  layout="vertical"
                  @submit="handleSignup"
                >
                  <FlotoFormItem
                    id="name"
                    v-model="name"
                    name="name"
                    auto-focus
                    :validation-label="t('name')"
                    :placeholder="t('name')"
                    input-class=""
                    class="material-input input-item"
                    rules="required"
                    readonly
                  >
                    <template v-slot:prefix>
                      <MIcon name="user" />
                    </template>
                  </FlotoFormItem>

                  <FlotoFormItem
                    id="email"
                    v-model="email"
                    :placeholder="t('email')"
                    :validation-label="t('email')"
                    rules="required|email"
                    input-class=""
                    class="material-input input-item"
                    readonly
                  >
                    <template v-slot:prefix>
                      <MIcon name="envelope" />
                    </template>
                  </FlotoFormItem>

                  <template #submit>
                    <MRow class="!mb-8 !mt-5">
                      <MCol class="flex">
                        <MButton
                          id="technician-signup-btn"
                          :loading="inProgress"
                          type="submit"
                          class="w-full rounded submit-btn font-semibold md-text-base"
                        >
                          {{ t('signup') }}
                        </MButton>
                        <FlotoLink
                          as-button
                          variant="default"
                          class="w-full ml-4 rounded submit-btn font-semibold md-text-base"
                          :to="{ name: 'auth.login' }"
                        >
                          {{ t('cancel') }}
                        </FlotoLink>
                      </MCol>
                    </MRow>
                  </template>
                </FlotoForm>
              </div>
            </div>
          </MCol>
          <MCol :size="6" auto-size class="px-2 mainSignup">
            <div class="flex flex-1 px-2 py-4 items-center justify-center h-full">
              <img loading="lazy" src="/images/login-signup.svg" style="max-height: 90%" />
            </div>
          </MCol>
        </MRow>
      </MCard>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Background from '@modules/auth/components/bg.vue'
import { useBrandingStore } from '@state/branding'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { technicianSignupApi } from '@modules/auth/auth-api'
import { getDecryptedPassword } from '@utils/password'

// Reactive data
const email = ref('')
const name = ref('')
const inProgress = ref(false)
const loading = ref(true)
const error = ref(null)

// Router
const router = useRouter()
const route = useRoute()

// Stores and composables
const brandingStore = useBrandingStore()
const { t } = useI18n()
const { successNotification, errorNotification } = useNotifications()

// Computed properties
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
      technicianPortalTitle: 'Technician Portal',
    }
  )
})

const companyLogo = computed(() => {
  return brandingStore.logo || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

// Methods
const getUarTokenFromQuery = () => {
  return route.query.uarToken || route.query.uartoken || ''
}

const decryptToken = (token) => {
  try {
    // First decrypt using the decryption algorithm
    const decrypted = getDecryptedPassword(token)

    // Parse JSON to get name, email, and password
    const tokenData = JSON.parse(decrypted)
    return tokenData
  } catch (error) {
    console.error('Error decrypting token:', error)
    throw new Error('Invalid token format', { cause: error })
  }
}

const handleSignup = async () => {
  const uarToken = getUarTokenFromQuery()
  if (!uarToken) {
    error.value = t('invalid_token') || 'Invalid token'
    return
  }

  inProgress.value = true
  error.value = null

  try {
    // Call technician signup API with name/email payload and uarToken as param
    await technicianSignupApi(
      {
        name: name.value.trim(),
        email: email.value.trim(),
      },
      uarToken
    )

    // Show success notification
    successNotification({
      message: t('success'),
      description:
        t('registered_successfully', {
          email: email.value.trim(),
        }) || 'Registration successful',
    })

    // Redirect to login page
    router.push({ name: 'auth.login' })
  } catch (err) {
    // Show error notification
    errorNotification({
      message: t('error'),
      description:
        err.response?.data?.userMessage ||
        err.message ||
        t('registration_failed') ||
        'Registration failed',
    })
    error.value =
      err.response?.data?.userMessage ||
      err.message ||
      t('registration_failed') ||
      'Registration failed'
  } finally {
    inProgress.value = false
  }
}

// Lifecycle
onMounted(async () => {
  // Set page title
  document.title = t('register') || 'Register'

  // Get uarToken from query string
  const uarToken = getUarTokenFromQuery()
  if (!uarToken) {
    error.value = t('invalid_token') || 'Invalid or missing token'
    loading.value = false
    return
  }

  try {
    const token = route.query.token
    // Decrypt token to get name, email, and password
    const tokenData = decryptToken(token)

    // Set name and email from decrypted token
    if (tokenData.name) {
      name.value = tokenData.name
    }
    if (tokenData.email) {
      email.value = tokenData.email
    }
    // Password is not needed in the form, it's handled by the backend

    loading.value = false
  } catch (err) {
    console.error('Error processing token:', err)
    error.value = t('invalid_token') || 'Invalid token format'
    loading.value = false
  }
})
</script>

<style scoped>
.signup-page {
  min-height: 100vh;
}

.main-signup-layout {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
}

.signup-layout-card {
  max-width: 82vw;
  margin: 2rem auto;
}

.card-shadow {
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.submit-btn {
  height: 40px;
  font-weight: 500 !important;
  font-size: 16px !important;
  border-radius: 8px !important;
}

.signup-form {
  min-height: 400px;
}
</style>
