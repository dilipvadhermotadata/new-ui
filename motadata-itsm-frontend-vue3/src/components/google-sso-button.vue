<template>
  <div ref="googleSSOButtonRef">
    <MButton
      v-if="headerPage"
      id="sign-in-with-google-btn"
      type="button"
      :loading="processing"
      @click="triggerGoogleLogin"
    >
      {{ t('sign_in_with_google') }}
    </MButton>
    <div
      v-else
      id="sign-in-with-google-btn"
      block
      class="p-0 rounded sso-provider-btn font-semibold md-text-lg flex min-w-0"
      :loading="processing"
      @click="triggerGoogleLogin"
    >
      <div class="flex flex-1 items-center px-4 min-w-0 ellipsis">
        <div class="flex justify-start provider-img">
          <img src="/images/google-logo.png" height="22px" width="22px" />
        </div>
        <div class="justify-center pl-4 min-w-0 text-ellipsis">
          {{ t('sign_in_with_google') }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { googleSSOLoginApi } from '@modules/auth/auth-api'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'

// Constants
const API_JS_URL = 'https://accounts.google.com/gsi/client'
const MAX_BUTTON_WIDTH = 400

defineOptions({
  name: 'GoogleSSOButton',
})

// Props
const props = defineProps({
  googleWebClientId: { type: String, required: true },
  headerPage: { type: Boolean, default: false },
})

// Composables
const router = useRouter()
const { t } = useI18n()
const modulesStore = useModulesStore()

// Reactive data
const processing = ref(false)
const googleInitialized = ref(false) // Track if Google library is loaded

// Template refs
const googleSSOButtonRef = ref(null)
// Methods
const loadGoogleJs = () => {
  return new Promise((resolve) => {
    if (googleInitialized.value) {
      return resolve() // Avoid loading the script again
    }

    const scriptElement = document.createElement('script')
    scriptElement.type = 'application/javascript'
    scriptElement.src = API_JS_URL
    scriptElement.onload = () => {
      googleInitialized.value = true
      initializeGoogleSignIn()
      resolve()
    }
    document.body.appendChild(scriptElement)
  })
}

const initializeGoogleSignIn = () => {
  if (!window.google || !window.google.accounts || !window.google.accounts.id) {
    console.warn('Google Sign-In library not loaded yet')
    return
  }

  try {
    window.google.accounts.id.initialize({
      client_id: props.googleWebClientId,
      callback: handleCredentialResponse,
    })

    if (googleSSOButtonRef.value) {
      window.google.accounts.id.renderButton(
        googleSSOButtonRef.value, // target the button reference
        {
          theme: 'outline',
          size: 'large',
          // Keeps logo+label centered as a unit, matching the other SSO buttons.
          logo_alignment: 'center',
          // Stretch to the container so it lines up with the other SSO buttons.
          // Google caps this at 400px and rejects 0, hence the clamp.
          width: Math.min(
            googleSSOButtonRef.value.offsetWidth || MAX_BUTTON_WIDTH,
            MAX_BUTTON_WIDTH
          ),
        }
      )
    }
  } catch (error) {
    console.error('Failed to initialize Google Sign-In:', error)
  }
}

const handleCredentialResponse = (response) => {
  const idToken = response.credential
  processing.value = true

  // Now pass the idToken to your backend for verification
  googleSSOLoginApi(idToken)
    .then((data) => {
      processing.value = false
      router.replace(
        modulesStore.getModuleRoute('auth', 'login', {
          query: {
            mid: data.token,
            expires_in: data.expires_in,
          },
        })
      )
    })
    .catch(() => {
      processing.value = false
    })
}

const triggerGoogleLogin = () => {
  if (processing.value) {
    return
  }

  // Check if Google library is loaded
  if (!window.google || !window.google.accounts || !window.google.accounts.id) {
    console.warn('Google Sign-In library not loaded yet')
    return
  }

  try {
    // Trigger the sign-in flow (no need to reload scripts or initialize)
    window.google.accounts.id.prompt() // Opens the Google sign-in prompt
  } catch (error) {
    console.error('Failed to trigger Google Sign-In:', error)
  }
}

// Lifecycle
onMounted(() => {
  // Load Google Sign-In when the component is mounted
  loadGoogleJs()
})

onBeforeUnmount(() => {
  // Clean up Google Sign-In when the component is unmounted
  if (window.google && window.google.accounts && window.google.accounts.id) {
    window.google.accounts.id.cancel()
  }
})
</script>
<!-- <style lang="less" scoped>
.google-sso-btn {
  border-radius: 0.25rem;

  height: 46px;
  padding: 0;
  font-weight: 500;
  background-color: #4285f4 !important; /* nosemgrep: no-hardcoded-colors */
}

.google-img {
  background-color: var(--white-regular);
  border-radius: 2px;
}
</style>
<style lang="less">
.google-sso-btn {
  &.ant-btn-loading {
    display: flex;
    padding-left: 0 !important;

    & .anticon:not(:last-child) {
      position: absolute;
      top: 10px;
      right: 10px;
    }
  }
}
</style> -->
