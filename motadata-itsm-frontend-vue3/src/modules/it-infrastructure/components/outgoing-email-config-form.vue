<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0 px-4">
        <FlotoPageHeader
          use-divider
          :use-padding="false"
          :back-link="backRoute"
          :title="
            formData.id
              ? t('edit_module', { module: t('outgoing_email_server') })
              : t('add_module', { module: t('outgoing_email_server') })
          "
        >
          <template v-slot:after-title>
            <div class="inline-flex justify-end">
              <MButton id="create-update-sla-btn" :loading="processing" @click="submitForm">
                {{ t(formData.id ? 'update' : 'save') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="backRoute" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoPageHeader>
      </div>
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <FlotoForm ref="outgoingFormRef" @submit="handleSubmit">
            <div class="flex flex-col gap-4 w-2/3 px-4 pt-2 pb-4">
              <SectionCard
                :title="__t('basic_information')"
                :description="__t('identify_this_mail_server')"
              >
                <MRow :gutter="12">
                  <MCol :size="6">
                    <FlotoFormItem
                      id="name-input"
                      v-model="formData.name"
                      auto-focus
                      rules="required|short_text"
                      :class="{ '!mb-0 !pb-0': formData.protocol === 'mapi' }"
                      :label="t('name')"
                      :placeholder="t('name')"
                    />
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem
                      id="email-input"
                      v-model="formData.email"
                      :rules="{
                        required: true,
                        email: formData.emailProvider !== 'other',
                      }"
                      :class="{ '!mb-0 !pb-0': formData.protocol === 'mapi' }"
                      :label="__t('email_address')"
                      :placeholder="__t('email_address')"
                    />
                    <div
                      class="text-[11px] text-neutral-light"
                      :class="formData.protocol === 'mapi' ? 'mt-1 mb-0' : '-mt-2 mb-3'"
                    >
                      {{ __t('define_how_serviceops_sends_emails') }}
                    </div>
                  </MCol>
                  <MCol v-if="formData.protocol !== 'mapi'" :size="6">
                    <FlotoFormItem
                      id="sender-name-input"
                      v-model="formData.senderName"
                      rules="required"
                      class="!mb-0 !pb-0"
                      :label="__t('sender_name')"
                      :placeholder="__t('sender_name')"
                    />
                  </MCol>
                </MRow>
              </SectionCard>

              <SectionCard
                :title="__t('connection_method')"
                :description="__t('choose_provider_mail_server_description')"
              >
                <FlotoFormItem
                  id="protocol-picker"
                  :label="__t('protocol')"
                  rules="required"
                  :model-value="formData.protocol"
                  class="!mb-4"
                >
                  <MRadioGroup
                    v-model="formData.protocol"
                    as-button
                    :options="protocolOptionsList"
                    :disabled="Boolean(formData.id)"
                  />
                </FlotoFormItem>
                <template v-if="formData.protocol === 'mapi'">
                  <FlotoFormItem
                    id="email-connection-type-input"
                    :model-value="formData.mapiConnectType"
                    :label="tc('email_connection_type')"
                    rules="required"
                  >
                    <MRadioGroup
                      v-model="formData.mapiConnectType"
                      as-button
                      :options="emailConnectionTypeOptions"
                    />
                  </FlotoFormItem>
                  <div
                    v-if="formData.mapiConnectType === 'graph'"
                    class="text-[11px] text-neutral-light -mt-2 mb-3"
                  >
                    {{ t('email_connection_type_info_graph_api') }}
                  </div>
                </template>
                <FlotoFormItem
                  rules="required"
                  :label="__tc('email_provider')"
                  :model-value="formData.emailProvider"
                  class="!mb-0 !pb-0"
                >
                  <RadioCard
                    :model-value="formData.emailProvider"
                    :options="providerOptions"
                    :disabled="Boolean(formData.id)"
                    @update:model-value="handleProviderChange"
                  />
                </FlotoFormItem>
              </SectionCard>

              <SectionCard
                v-if="formData.emailProvider === 'other'"
                :title="__t('server_connection')"
                :description="__t('define_how_serviceops_sends_emails')"
              >
                <MRow :gutter="12">
                  <MCol :size="formData.protocol === 'mapi' ? 6 : 4">
                    <FlotoFormItem
                      id="server-input"
                      v-model="formData.server"
                      rules="required"
                      class="!mb-0 !pb-0"
                      :label="t('server')"
                      :placeholder="serverPlaceholder"
                    />
                  </MCol>
                  <MCol v-if="formData.protocol !== 'mapi'" :size="4">
                    <FlotoFormItem
                      id="port-input"
                      v-model="formData.port"
                      type="number"
                      :precision="0"
                      rules="required|nonzero|min_value:1"
                      class="!mb-0 !pb-0"
                      :label="__t('port')"
                      :placeholder="__t('port')"
                    />
                  </MCol>
                  <MCol v-if="formData.protocol !== 'mapi'" :size="4">
                    <FlotoFormItem
                      id="security-type-picker"
                      :label="__t('security_type')"
                      rules="required"
                      class="!mb-0 !pb-0"
                      :placeholder="__t('security_type')"
                      :model-value="formData.securityType"
                    >
                      <FlotoDropdownPicker
                        v-model="formData.securityType"
                        as-input
                        :options="securityTypeOptionsList"
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </SectionCard>

              <SectionCard
                v-if="formData.emailProvider === 'other'"
                :title="__t('authentication')"
                :description="__t('authentication_needed_description')"
              >
                <template v-slot:header-action>
                  <MSwitch
                    id="authentication-switch"
                    :checked="formData.authenticationNeeded"
                    size="small"
                    @change="formData.authenticationNeeded = $event"
                  />
                </template>
                <template v-if="formData.authenticationNeeded">
                  <div class="hidden">
                    <input id="password-input-trap" type="password" tabindex="-1" />
                  </div>
                  <MRow :gutter="12">
                    <MCol :size="12">
                      <FlotoFormItem
                        id="email-auth-type-input"
                        :model-value="formData.emailAuthType"
                        :label="__t('authentication_type')"
                        rules="required"
                      >
                        <MRadioGroup
                          v-model="formData.emailAuthType"
                          as-button
                          :options="emailAuthTypeOptions"
                        />
                      </FlotoFormItem>
                    </MCol>
                    <MCol :size="6">
                      <FlotoFormItem
                        id="user-input"
                        v-model="formData.userName"
                        :label="tc('username')"
                        placeholder="support@yourcompany.com"
                        rules="required"
                        :class="{ '!mb-0 !pb-0': formData.emailAuthType === 'basic_auth' }"
                      />
                    </MCol>
                    <MCol v-if="formData.emailAuthType === 'basic_auth'" :size="6">
                      <PasswordInput
                        id="field-password-input"
                        v-model="formData.password"
                        :label="t('password')"
                        rules="required"
                        class="!mb-0 !pb-0"
                        :placeholder="t('password')"
                      />
                    </MCol>
                    <template v-if="formData.emailAuthType === 'oauth'">
                      <MCol :size="6">
                        <FlotoFormItem
                          id="scope-input"
                          v-model="formData.scope"
                          rules="required"
                          :label="tc('scope')"
                          :placeholder="__t('enter_oauth_scope_placeholder')"
                        />
                      </MCol>
                      <MCol :size="6">
                        <FlotoFormItem
                          id="client-id-input"
                          v-model="formData.clientId"
                          :placeholder="__t('client_id_placeholder')"
                          :label="tc('client_id')"
                          rules="required"
                        />
                      </MCol>
                      <MCol v-if="formData.protocol !== 'imap'" :size="6">
                        <PasswordInput
                          id="client-secret-id-input"
                          v-model="formData.clientSecret"
                          :enabled-encryption="false"
                          :placeholder="__t('client_secret_placeholder')"
                          :label="tc('client_secret')"
                          rules="required"
                        />
                      </MCol>
                      <MCol :size="6">
                        <FlotoFormItem
                          id="auth-url"
                          v-model="formData.authUrl"
                          rules="url|required"
                          :label="__t('authorization_url')"
                          placeholder="https://login.microsoftonline.com/{tenant-id}/oauth2/v2.0/authorize"
                        />
                      </MCol>
                      <MCol :size="6">
                        <FlotoFormItem
                          id="token-url"
                          v-model="formData.tokenUrl"
                          rules="url|required"
                          :label="__t('token_url')"
                          placeholder="https://login.microsoftonline.com/{tenant-id}/oauth2/v2.0/token"
                        />
                      </MCol>
                      <MCol :size="6">
                        <FlotoFormItem read-only class="!mb-0 !pb-0" :label="tc('redirect_url')">
                          <MInput id="redirect-url" :model-value="oauthUrl" disabled>
                            <template v-slot:addonAfter>
                              <MTooltip>
                                <template v-slot:trigger>
                                  <div
                                    class="cursor-pointer"
                                    @mouseleave="copyRedirectURL = false"
                                    @click="clickCopyRedirectURL"
                                  >
                                    <MIcon name="copy" class="action-menu-icon current-color" />
                                  </div>
                                </template>
                                {{ copyRedirectURL ? __t('copied') : __t('click_to_copy') }}
                              </MTooltip>
                            </template>
                          </MInput>
                        </FlotoFormItem>
                      </MCol>
                    </template>
                  </MRow>
                </template>
              </SectionCard>

              <SectionCard
                :title="__t('server_settings')"
                :description="__t('enable_prioritize_link_mail_server')"
              >
                <MRow :gutter="12">
                  <MCol :size="6">
                    <FlotoFormItem
                      id="reply-to-email-input"
                      v-model="formData.replyToEmail"
                      rules="required|email"
                      :label="__t('reply_to_email')"
                      placeholder="support@yourcompany.com"
                    />
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem id="proxy-server-picker" :label="tc('proxy_server')">
                      <ProxyServerPicker
                        v-model="formData.proxyConfigId"
                        as-input
                        searchable
                        :placeholder="tc('proxy_server')"
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
                <SettingRow
                  :title="t('enabled')"
                  :description="__t('enabled_outgoing_description')"
                >
                  <MSwitch
                    id="enabled-switch"
                    :checked="formData.enabled"
                    size="small"
                    @change="handleEnabledChange"
                  />
                </SettingRow>
                <SettingRow
                  :title="__t('primary_server')"
                  :description="__t('primary_server_outgoing_description')"
                >
                  <MSwitch
                    id="primary-switch"
                    :checked="formData.primary"
                    :disabled="!formData.enabled"
                    size="small"
                    @change="formData.primary = $event"
                  />
                </SettingRow>
              </SectionCard>

              <SectionCard
                :title="__t('email_filters')"
                :description="__t('email_filters_outgoing_description')"
              >
                <EmailFilterRulesFields
                  v-model="formData.emailFilter"
                  :allow-description="__t('filter_allow_outgoing_description')"
                  :ignore-description="__t('filter_ignore_outgoing_description')"
                />
              </SectionCard>
            </div>
            <template v-slot:submit>
              <span></span>
            </template>
          </FlotoForm>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
  <FlotoConfirmModal
    :open="showConfirmModal"
    prevent-auto-close-on-confirm
    :processing="processing"
    @cancel="showConfirmModal = false"
    @confirm="handleConfirmSubmit"
  >
    <template v-slot:icon>
      <MIcon name="exclamation-triangle" class="w-full text-warning" size="2x" />
    </template>
    <template v-slot:message>
      {{ t('email_config_change_confirmation') }}
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useOrganizationComputed } from '@/state/organization/helpers'
import { getEncryptedPassword } from '@utils/password'
import PasswordInput from '@components/password-input.vue'
import { securityTypeOptions, protocolOptions, getDefaultEmailPort } from '../helpers/option-map'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import RadioCard from '@components/radio-card.vue'
import SectionCard from '@components/section-card.vue'
import SettingRow from '@components/setting-row.vue'
import { hasValueInAllowAndIgnore } from '../helpers/email-filter-rules'
import EmailFilterRulesFields from './email-filter-rules-fields.vue'

defineOptions({ name: 'OutgoingEmailConfigForm' })

const props = defineProps({
  oauthUrl: { type: String, required: true },
  oauthEmailClientUrl: { type: String, required: true },
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
})

const emit = defineEmits(['save', 'processing'])

const { t, tc, __t, __tc } = useI18n()
const { organization } = useOrganizationComputed()

const outgoingFormRef = ref(null)
const copyRedirectURL = ref(false)
const showConfirmModal = ref(false)
const initialEmailConnectionType = props.defaultValue.mapiConnectType
const formData = reactive({ ...props.defaultValue })

const hasFilterConflict = computed(() => hasValueInAllowAndIgnore(formData.emailFilter))

const securityTypeOptionsList = securityTypeOptions()
const protocolOptionsList = protocolOptions()

const emailConnectionTypeOptions = [
  { text: t('microsoft_graph_api'), value: 'graph' },
  { text: t('exchange_web_services'), value: 'ews' },
]

const providerOptions = computed(() => [
  {
    key: 'outlook',
    text: __t('sign_in_with_microsoft'),
    description: __t('sign_in_with_microsoft_description'),
    image: '/images/microsoft-logo.svg',
  },
  {
    key: 'other',
    text: __t('other_custom_server'),
    description: __t('other_custom_server_outgoing_description'),
    icon: 'envelope',
  },
])

// Microsoft doesn't allow Basic Auth on Graph API
const isMapiGraph = computed(
  () => formData.protocol === 'mapi' && formData.mapiConnectType === 'graph'
)

const emailAuthTypeOptions = computed(() => {
  return [
    { text: t('basic_auth'), value: 'basic_auth', disabled: isMapiGraph.value },
    { text: __t('oauth_2_0'), value: 'oauth' },
  ]
})

watch(
  [() => formData.protocol, () => formData.mapiConnectType, () => formData.emailProvider],
  () => {
    if (isMapiGraph.value) {
      formData.emailAuthType = 'oauth'
    }
  },
  { immediate: true }
)

const serverPlaceholder = computed(() =>
  formData.protocol === 'mapi' ? 'outlook.office365.com' : 'smtp.gmail.com'
)

watch(
  () => formData.enabled,
  (isEnabled) => {
    if (!isEnabled) {
      formData.primary = false
    }
  }
)

watch(
  () => formData.protocol,
  () => {
    if (formData.protocol === 'mapi') {
      formData.mapiConnectType = 'graph'
    }
    formData.port = getDefaultEmailPort(formData.protocol, formData.securityType)
  }
)

watch(
  () => formData.securityType,
  () => {
    formData.port = getDefaultEmailPort(formData.protocol, formData.securityType)
  }
)

function handleEnabledChange(val) {
  formData.enabled = val
}

function handleChange(change) {
  Object.assign(formData, {
    ...change,
    ...(change.emailProvider !== formData.emailProvider ? { code: undefined } : {}),
    ...(!formData.protocol
      ? { securityType: formData.securityType || 'tls', protocol: 'smtp' }
      : {}),
    emailAuthType: change.emailProvider === 'other' ? 'basic_auth' : null,
  })
}

// Sign-in with Microsoft starts the OAuth popup on click, not deferred to Save —
// but only once name/email/protocol are actually filled in. validate() (not
// validateSilently()) so missing required fields surface their red error text.
async function handleProviderChange(provider) {
  handleChange({ emailProvider: provider })
  if (provider !== 'outlook') {
    return
  }
  try {
    await outgoingFormRef.value?.validate()
    startOauthSignIn()
  } catch {
    if (formData.name && formData.email && formData.protocol) {
      startOauthSignIn()
    } else {
      handleChange({ emailProvider: 'other' })
    }
  }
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

async function startOauthSignIn({ autoSave = false } = {}) {
  emit('processing', true)
  localStorage.removeItem('app:oauth.code')
  const url = (props.oauthEmailClientUrl || '').replace('{email_provider}', formData.emailProvider)
  const emailProviderUrl = `${url}?configType=outgoing&redirect_uri=${props.oauthUrl}&protocol=${
    formData.protocol === 'mapi'
      ? formData.mapiConnectType === 'graph'
        ? 'mapi_graph'
        : 'mapi'
      : formData.protocol
  }&activationCode=${
    organization.value.agentActivationCode
  }&r=${btoa(getEncryptedPassword(organization.value.agentActivationCode))}`
  const oauthUrlWindow = window.open(emailProviderUrl, '_blank')
  getCode()
    .then((code) => {
      if (code && typeof code === 'string') {
        oauthUrlWindow.close()
      }
      formData.code = code
      if (autoSave) {
        emit('save', { ...formData })
      }
    })
    .finally(() => {
      emit('processing', false)
    })
}

// Submit button lives in the fixed header, outside FlotoForm — trigger via ref
function submitForm() {
  outgoingFormRef.value?.submit()
}

function handleSubmit() {
  // Guard first: the confirm-modal and OAuth branches below both bypass this point.
  if (hasFilterConflict.value) {
    return
  }

  const hasEmailConnectionTypeChanged = formData.mapiConnectType !== initialEmailConnectionType

  if (formData.id && hasEmailConnectionTypeChanged && !formData.code) {
    showConfirmModal.value = true
  } else {
    proceedWithSubmit()
  }
}

function handleConfirmSubmit() {
  showConfirmModal.value = false
  proceedWithSubmit()
}

function proceedWithSubmit() {
  if (formData.emailProvider !== 'other' && !formData.code) {
    startOauthSignIn({ autoSave: true })
  } else {
    emit('save', { ...formData })
  }
}

function clickCopyRedirectURL() {
  copyToClipboard(props.oauthUrl)
  copyRedirectURL.value = true
}
</script>
