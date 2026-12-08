<template>
  <div class="custom-signup">
    <div v-html="pageContent"></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useUserSecurityConfigMethods } from '@state/user-security-config/helpers'
import { useSupportPortalConfigMethods } from '@state/support-portal-config/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { useModulesStore } from '@state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { registerApi } from '@modules/auth/auth-api'
import { gerateCaptchaApi } from '@components/captcha/api'
import { isCaptchaEnabled } from '@components/captcha/utils'
import { load } from 'recaptcha-v3'
import {
  elementIDs,
  onRequesterSelfSignupFormSubmit,
  showFormItems,
  onElementClick,
  createCaptchaImage,
  onRefreshButtonClick,
  hideFormItems,
} from '@/js/static-page-script'

defineOptions({
  name: 'CustomSignup',
})

const props = defineProps({
  pageContent: { type: String, default: undefined },
})

const router = useRouter()
const modulesStore = useModulesStore()
const { t, __t } = useI18n()
const { successNotification, errorNotification } = useNotifications()
const { fetchUserSecurityConfigs } = useUserSecurityConfigMethods()
const { fetchConfigs } = useSupportPortalConfigMethods()
const { tenantPrefrences } = usePreferenceComputed()
const { fetchTenantPreferences } = usePreferenceMethods()

const action = ref('selfSignupFormCaptcha')
const recaptcha = ref(undefined)
const captcha = ref({
  captcha: '',
  token: null,
})

const usePassword = computed(() => {
  return tenantPrefrences.value.showPassword
})

const getCaptchaConfig = () => {
  return fetchUserSecurityConfigs()
}

const init = (config) => {
  if (config.captchaType === 'online' && config.site) {
    load(config.site, {
      autoHideBadge: false,
      explicitRenderParameters: {
        badge: 'bottomright',
      },
    }).then((instance) => {
      recaptcha.value = instance
      instance.showBadge()
      instance.execute(action.value).then((token) => {
        captcha.value.token = token
      })
    })
  }
}

const generateCaptcha = (rewalk) => {
  gerateCaptchaApi().then((data) => {
    const imageSrc = `data:image/png;base64,${data.captchaImage}`
    createCaptchaImage(imageSrc)
    onRefreshButtonClick().then(() => {
      generateCaptcha(true)
    })
    if (rewalk) {
      rewalkSubmitFunction()
    }
    captcha.value = { captcha: '', token: data.token }
  })
}

const rewalkSubmitFunction = async () => {
  // Wait for the v-html-injected form (submit_btn / cancel_btn) to be patched
  // into the DOM before wiring handlers onto it.
  await nextTick()

  const rejectFn = (e) => {
    errorNotification({
      message: t('error'),
      description: e?.response?.data?.userMessage || t('something_went_wrong'),
    })
    generateCaptcha()
  }

  const captchaData = {
    ...(captcha.value.token ? { token: captcha.value.token } : {}),
    ...(captcha.value.captcha ? { captcha: captcha.value.captcha } : {}),
  }

  onRequesterSelfSignupFormSubmit(registerApi, rejectFn, captchaData)
    .then((data) => {
      successNotification({
        message: t('success'),
        description: __t('registered_successfully', {
          email: data.email,
        }),
      })
      router.push(modulesStore.getRoute('login'))
    })
    .catch((e) => e)
  if (usePassword.value) {
    showFormItems([elementIDs.PASSWORD, elementIDs.CONFIRM_PASSWORD])
  }
  onElementClick(elementIDs.CANCEL_BUTTON).then(() => {
    router.push(modulesStore.getModuleRoute('support-portal'))
  })
}

fetchTenantPreferences().catch((e) => {
  errorNotification({
    message: t('error'),
    description: e?.response?.data?.userMessage || t('something_went_wrong'),
  })
})
fetchConfigs()
  .then((data) => {
    if (!data.allowSelfRegistration) {
      router.push(modulesStore.getModuleRoute('support-portal'))
    }
  })
  .catch((e) => {
    errorNotification({
      message: t('error'),
      description: e?.response?.data?.userMessage || t('something_went_wrong'),
    })
  })

onMounted(() => {
  getCaptchaConfig()
    .then((data) => {
      const hasCaptcha = isCaptchaEnabled(data, action.value)
      if (hasCaptcha) {
        if (data.captchaType !== 'online') {
          generateCaptcha()
        } else {
          init(data)
          hideFormItems([elementIDs.CAPTCHA, elementIDs.REFRESH_BTN])
        }
      } else {
        hideFormItems([elementIDs.CAPTCHA, elementIDs.REFRESH_BTN])
      }
    })
    .catch((e) => {
      // On a config failure fall back to hiding the offline-captcha elements so
      // the form is still usable rather than left in a half-rendered state.
      hideFormItems([elementIDs.CAPTCHA, elementIDs.REFRESH_BTN])
      errorNotification({
        message: t('error'),
        description: e?.response?.data?.userMessage || t('something_went_wrong'),
      })
    })
  // Initial wiring of the submit + cancel handlers. generateCaptcha re-invokes
  // rewalkSubmitFunction after every offline-captcha refresh so the freshly
  // issued token is picked up; the re-arm is intentional, not a double-bind.
  rewalkSubmitFunction()
})

onBeforeUnmount(() => {
  recaptcha.value && recaptcha.value.hideBadge()
})
</script>

<style lang="less">
// stylelint-disable-next-line
.custom-signup {
  // stylelint-disable-next-line
  input#password {
    display: none;
  }
  // stylelint-disable-next-line
  input#confirm_password {
    display: none;
  }
}
</style>
