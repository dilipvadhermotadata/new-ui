<template>
  <FlotoContentLoader :loading="loading">
    <FlotoScrollView>
      <MRow :gutter="0">
        <MCol :size="7">
          <FlotoForm layout="vertical" @submit="handleSubmit">
            <FlotoFormItem id="enable-two-factor" :label="__t('enable_two_factor_authentication')">
              <div class="flex items-center">
                <MSwitch
                  :checked="formData.enabled2fa"
                  :size="switchSize"
                  @change="formData.enabled2fa = $event"
                />
                <small
                  v-if="formData.enabled2fa"
                  id="two-factor-sso-warning"
                  class="text-secondary-orange pl-2"
                >
                  <MIcon name="exclamation-triangle" size="sm" />
                  {{ t('two_factor_authentication_not_supported_for_sso_login') }}
                </small>
              </div>
            </FlotoFormItem>
            <FlotoFormItem v-if="formData.enabled2fa" :label="t('authentication_type')">
              <MRadioGroup
                v-model="formData.twoFactorAuthenticationType"
                :options="[
                  { text: tc('email'), value: 'two_factor' },
                  {
                    text: t('authenticator_app'),
                    value: 'multi_factor',
                  },
                  { text: t('sms'), value: 'sms' },
                ]"
              />
            </FlotoFormItem>
            <FlotoFormItem
              v-if="formData.enabled2fa"
              id="apply-two-factor-to"
              :label="__t('apply_two_factor_authentication_to')"
            >
              <MRadioGroup
                v-model="formData.twoFactorApplicationScope"
                :options="[
                  { text: __t('all_users'), value: 'all_users' },
                  { text: __t('only_requesters'), value: 'only_requesters' },
                  { text: __t('only_technicians'), value: 'only_technicians' },
                ]"
                @change="handleResetUsers"
              />
            </FlotoFormItem>
            <FlotoFormItem
              v-if="formData.enabled2fa && formData.twoFactorApplicationScope"
              id="exclude-users-from-2fa"
              :label="__t('exclude_users')"
            >
              <component
                :is="
                  formData.twoFactorApplicationScope === 'only_technicians'
                    ? 'FlotoTechnicianPicker'
                    : 'FlotoRequesterPicker'
                "
                v-model="formData.excludedUsersFrom2fa"
                multiple
                as-input
                :placeholder="__t('exclude_users_from_2fa_description')"
              />
            </FlotoFormItem>
            <FlotoFormItem
              id="login-method"
              v-model="formData.loginMethod"
              :label="t('login_method')"
              required
            >
              <MRadioGroup v-model="formData.loginMethod" :options="loginMethodOptions" />
            </FlotoFormItem>
            <FlotoFormItem
              id="lock-user-account"
              :label="__t('lock_user_account_after_failed_login_attempts')"
            >
              <MSwitch
                :checked="formData.lockUserAccount"
                :size="switchSize"
                @change="formData.lockUserAccount = $event"
              />
            </FlotoFormItem>
            <FlotoFormItem
              v-if="formData.lockUserAccount"
              v-model="formData.loginAttempts"
              rules="max_value:5|min_value:3|nonzero"
              :label="__t('failed_login_attempts')"
              style="width: 350px"
            >
              <MInputGroup compact class="input-group-container">
                <div class="flex-1">
                  <MInputNumber
                    id="failed-login-attempts-input"
                    v-model="formData.loginAttempts"
                    type="number"
                    :min="3"
                    :max="5"
                    :precision="0"
                  />
                </div>
              </MInputGroup>
            </FlotoFormItem>
            <MRow>
              <MCol :size="6">
                <FlotoFormItem
                  v-model="formData.sessionIdleTimeOut"
                  id="session-idle-time"
                  :rules="sessionIdleRules"
                  :label="__t('session_idle_time')"
                  :validation-label="`${__t('session_idle_time')}`"
                  style="width: 350px"
                >
                  <FlotoEstimatedTimePicker
                    v-model="formData.sessionIdleTimeOut"
                    :time-unit="formData.sessionIdleTimeOutUnit"
                    :allowed-units="['days', 'hours', 'minutes']"
                    as-input
                    @update:time-unit="formData.sessionIdleTimeOutUnit = $event"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow>
              <MCol :size="6">
                <FlotoFormItem
                  v-model="formData.sessionTimeOut"
                  id="session-timeout"
                  :rules="sessionTimeoutRules"
                  :label="__t('session_timeout')"
                  :validation-label="`${__t('session_timeout')}`"
                  style="width: 350px"
                >
                  <FlotoEstimatedTimePicker
                    v-model="formData.sessionTimeOut"
                    :time-unit="formData.sessionTimeOutUnit"
                    :allowed-units="['days', 'hours', 'minutes']"
                    as-input
                    @update:time-unit="formData.sessionTimeOutUnit = $event"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <FlotoFormItem
              id="allow-concurrent-user-login"
              :label="__t('allow_concurrent_user_login')"
            >
              <MSwitch
                :checked="formData.disabledConcurrentLoggedIn"
                :size="switchSize"
                @change="formData.disabledConcurrentLoggedIn = $event"
              />
            </FlotoFormItem>
            <FlotoFormItem
              id="allow-login-with-google"
              :label="`${__tc('allow_login_with_google')}`"
            >
              <MSwitch
                :checked="formData.enabledGoogleLogin"
                :size="switchSize"
                @change="formData.enabledGoogleLogin = $event"
              />
            </FlotoFormItem>
            <MRow v-if="formData.enabledGoogleLogin">
              <MCol :size="6">
                <FlotoFormItem
                  id="google-web-client-id"
                  v-model="formData.googleWebClientId"
                  :label="__tc('google_web_client_id')"
                  :placeholder="__tc('google_web_client_id')"
                  rules="required"
                />
              </MCol>
            </MRow>
            <FlotoFormItem :label="t('enable_captcha')">
              <MSwitch
                :checked="formData.enableCaptcha"
                :size="switchSize"
                @change="formData.enableCaptcha = $event"
              />
            </FlotoFormItem>
            <FlotoFormItem
              v-if="formData.enableCaptcha"
              id="captcha-type"
              :label="t('captcha_type')"
            >
              <MRadioGroup v-model="formData.captchaType" :options="enableCaptchaOptions" />
            </FlotoFormItem>
            <MRow v-if="formData.enableCaptcha && formData.captchaType === 'online'">
              <MCol :size="6">
                <FlotoFormItem
                  id="site-input"
                  v-model="formData.site"
                  :label="__tc('site')"
                  :placeholder="__t('site')"
                  rules="required"
                />
              </MCol>
            </MRow>
            <MRow v-if="formData.enableCaptcha && formData.captchaType === 'online'">
              <MCol :size="6">
                <FlotoFormItem
                  id="secret-input"
                  v-model="formData.secret"
                  :label="__tc('secret')"
                  :placeholder="__t('secret')"
                  rules="required"
                />
              </MCol>
            </MRow>
            <MRow v-if="formData.enableCaptcha && formData.captchaType === 'online'">
              <MCol :size="6">
                <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
                  <ProxyServerPicker
                    v-model="formData.proxyConfigId"
                    as-input
                    searchable
                    :placeholder="t('proxy_server')"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <FlotoFormItem
              v-if="formData.enableCaptcha"
              id="enable-captch-for"
              :label="__t('enable_captcha_for')"
            >
              <MCheckboxGroup v-model="formData.captchaEnableModules">
                <div
                  v-for="option in captchaEnableModulesOptions()"
                  :key="option.value"
                  class="flex flex-col"
                >
                  <MCheckbox :value="option.value" class="my-1">
                    {{ option.text }}
                  </MCheckbox>
                </div>
              </MCheckboxGroup>
            </FlotoFormItem>
            <FlotoFormItem :label="t('enable_forgot_password')">
              <MSwitch
                :checked="formData.enabledForgotPassword"
                :size="switchSize"
                @change="formData.enabledForgotPassword = $event"
              />
            </FlotoFormItem>
            <MDivider />
            <template #submit>
              <div class="flex justify-end">
                <MButton id="update-btn" type="submit" :loading="processing">
                  {{ t('update') }}
                </MButton>
                <FlotoLink
                  id="cancel-btn"
                  :to="getModuleRoute('admin')"
                  as-button
                  variant="default"
                >
                  {{ t('cancel') }}
                </FlotoLink>
              </div>
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </FlotoScrollView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useUserSecurityConfigMethods } from '@/state/user-security-config/helpers'
import {
  getValidationRulesForSessionIdleTimeOutUnit,
  getValidationRulesForSessionTimeOutUnit,
} from './utils'
import { getUserSecurityApi, updateUserSecurityApi } from '../user-security-api'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'

defineOptions({ name: 'UserSecurity' })

const { t, tc, __t, __tc } = useI18n()
const { getModuleRoute } = useModules()
const { fetchUserSecurityConfigs } = useUserSecurityConfigMethods()

const switchSize = 'small'
const enableCaptchaOptions = [
  { text: __t('online'), value: 'online' },
  { text: __t('offline'), value: 'offline' },
]
const captchaEnableModulesOptions = () => [
  {
    text: tc('guest_user_request_creation_form'),
    value: 'guest_user_request_creation_form',
  },
  { text: tc('page_login'), value: 'sign_in_form' },
  {
    text: tc('page_requester_self_register'),
    value: 'requester_sign_up_form',
  },
  { text: tc('page_forgot_password'), value: 'forgot_password_form' },
]
const loginMethodOptions = [
  { text: t('email_only'), value: 'email_only' },
  { text: t('logon_name_only'), value: 'logon_name_only' },
  {
    text: t('both_email_and_logon_name'),
    value: 'both',
  },
]

const loading = ref(true)
const processing = ref(false)
const formData = reactive({})

const sessionIdleRules = computed(() => ({
  required: true,
  nonzero: true,
  ...getValidationRulesForSessionIdleTimeOutUnit(formData.sessionIdleTimeOutUnit),
}))
const sessionTimeoutRules = computed(() => ({
  required: true,
  nonzero: true,
  ...getValidationRulesForSessionTimeOutUnit(formData.sessionTimeOutUnit),
}))

getUserSecurityApi().then((data) => {
  Object.assign(formData, data)
  loading.value = false
})

function handleResetUsers() {
  formData.excludedUsersFrom2fa = []
}

function handleSubmit() {
  processing.value = true
  updateUserSecurityApi({ ...formData })
    .then((data) => {
      Object.assign(formData, data)
      fetchUserSecurityConfigs()
    })
    .finally(() => (processing.value = false))
}
</script>
