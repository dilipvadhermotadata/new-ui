<template>
  <div v-if="!loading && hasCaptcha">
    <div v-if="captchaConfig.captchaType === 'offline'">
      <FlotoFormItem
        ref="captachInput"
        :model-value="modelValue.captcha || ''"
        :placeholder="tc('captcha')"
        :validation-label="tc('captcha')"
        rules="required"
        @update:model-value="handleChange"
      >
        <template #before-input>
          <div class="flex flex-1 items-center">
            <img
              alt="captcha"
              class="mb-2"
              :src="`data:image/png;base64,${offlineCaptcha.captchaImage}`"
            />
            <MTooltip>
              <template v-slot:trigger>
                <MIcon
                  name="sync"
                  class="ml-2 cursor-pointer text-neutral-light"
                  @click="generateCaptcha"
                />
              </template>
              {{ t('refresh_captcha') }}
            </MTooltip>
          </div>
        </template>
      </FlotoFormItem>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useUserSecurityConfigMethods } from '@state/user-security-config/helpers'
import { isCaptchaEnabled } from './utils'
import { load } from 'recaptcha-v3'
import { gerateCaptchaApi } from './api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'Captcha',
})

// Props
const props = defineProps({
  action: { type: String, required: true },
  modelValue: {
    type: [Object],
    default() {
      return {}
    },
  },
  autoFocus: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'is-offline-captcha'])

// Composables
const { fetchUserSecurityConfigs } = useUserSecurityConfigMethods()
const { t, tc } = useI18n()

// Reactive data
const captchaConfig = ref({})
const offlineCaptcha = ref({})
const loading = ref(true)
const recaptcha = ref(undefined)
const hasCaptcha = ref(false)

// Template refs
const captachInput = ref(null)

// Methods
const getCaptchaConfig = async () => {
  try {
    const data = await fetchUserSecurityConfigs()
    captchaConfig.value = data
    return data
  } catch (error) {
    throw error
  }
}

const init = async (config) => {
  if (config.captchaType === 'online' && config.site) {
    try {
      const recaptchaInstance = await load(config.site, {
        autoHideBadge: false,
        explicitRenderParameters: {
          badge: 'bottomright',
        },
      })

      loading.value = false
      recaptcha.value = recaptchaInstance
      recaptchaInstance.showBadge()

      const token = await recaptchaInstance.execute(props.action)
      emit('update:modelValue', { token })
    } catch (error) {
      loading.value = false
    }
  }
}

const generateCaptcha = async () => {
  try {
    const data = await gerateCaptchaApi()
    loading.value = false
    offlineCaptcha.value = data

    emit('update:modelValue', {
      captcha: '',
      token: data.token,
    })
    emit('is-offline-captcha', true)

    await nextTick()
    captachFocus()
  } catch (error) {
    loading.value = false
  }
}

const handleChange = (change) => {
  emit('update:modelValue', {
    captcha: change,
    token: offlineCaptcha.value.token,
  })
}

const captachFocus = () => {
  if (props.autoFocus && captachInput.value) {
    captachInput.value.focus()
  }
}

// Lifecycle
onMounted(async () => {
  try {
    const data = await getCaptchaConfig()
    const hasCaptchaEnabled = isCaptchaEnabled(data, props.action)
    hasCaptcha.value = hasCaptchaEnabled

    if (hasCaptchaEnabled) {
      if (data.captchaType !== 'online') {
        await generateCaptcha()
      } else {
        await init(data)
      }
    } else {
      loading.value = false
    }
  } catch (error) {
    loading.value = false
  }
})

onBeforeUnmount(() => {
  if (recaptcha.value) {
    recaptcha.value.hideBadge()
  }
})

// For parents that render the captcha outside their FlotoForm, where form validation can't reach it
defineExpose({
  validate: () => captachInput.value?.validate(),
})
</script>
