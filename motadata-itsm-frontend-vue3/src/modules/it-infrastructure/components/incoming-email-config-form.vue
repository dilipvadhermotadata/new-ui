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
              ? t('edit_module', { module: tc('incoming_email_server') })
              : t('add_module', { module: tc('incoming_email_server') })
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
          <FlotoForm ref="incomingFormRef" @submit="handleSubmit">
            <div class="flex flex-col gap-4 w-2/3 px-4 pt-2 pb-4">
              <SectionCard
                :title="__t('basic_information')"
                :description="__t('identify_and_route_this_mailbox')"
              >
                <MRow :gutter="12">
                  <MCol :size="6">
                    <FlotoFormItem
                      id="name-input"
                      v-model="formData.name"
                      auto-focus
                      rules="required|short_text"
                      :label="t('name')"
                      :placeholder="t('name')"
                    />
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem
                      id="email-input"
                      v-model="formData.email"
                      rules="required|email"
                      :label="__t('email_address')"
                      :placeholder="__t('email_address')"
                    />
                    <div class="text-[11px] text-neutral-light -mt-2 mb-3">
                      {{ __t('define_how_serviceops_fetches_emails') }}
                    </div>
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem id="technician-group-picker" :label="t('technician_group')">
                      <FlotoTechnicianGroupPicker
                        v-model="formData.technicianGroups"
                        as-input
                        mandatory-selection
                      />
                    </FlotoFormItem>
                    <div class="text-[11px] text-neutral-light -mt-2 mb-3">
                      {{ __t('technician_group_hint') }}
                    </div>
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem id="category-id-picker" :label="tc('category')">
                      <FlotoCategoryPicker
                        v-model="formData.categoryId"
                        :module-name="Constants.REQUEST"
                        as-input
                      />
                    </FlotoFormItem>
                    <div class="text-[11px] text-neutral-light -mt-2 mb-3">
                      {{ __t('category_hint') }}
                    </div>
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
                    <div class="text-[11px] text-neutral-light -mt-2 mb-0">
                      {{ __t('proxy_server_hint') }}
                    </div>
                  </MCol>
                  <MCol v-if="enableMsp" :size="6">
                    <FlotoFormItem id="company-picker" :label="tc('company')">
                      <CompanyPicker v-model="formData.companyId" as-input />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </SectionCard>

              <SectionCard
                :title="__t('connection_method')"
                :description="__t('choose_provider_mailbox_description')"
              >
                <FlotoFormItem
                  id="protocol-picker"
                  :model-value="formData.protocol"
                  :label="t('protocol')"
                  rules="required"
                  class="!mb-4"
                >
                  <MRadioGroup
                    v-model="formData.protocol"
                    as-button
                    :options="protocolOptions"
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
                  :model-value="formData.emailProvider"
                  rules="required"
                  :label="tc('email_provider')"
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
                :description="__t('define_how_serviceops_fetches_emails')"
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
                      :min="0"
                      rules="required|nonzero"
                      class="!mb-0 !pb-0"
                      :label="t('port')"
                      :placeholder="t('port')"
                    />
                  </MCol>
                  <MCol v-if="formData.protocol !== 'mapi'" :size="4">
                    <FlotoFormItem
                      id="security-type-picker"
                      :model-value="formData.securityType"
                      :label="t('security_type')"
                      rules="required"
                      class="!mb-0 !pb-0"
                      :placeholder="t('security_type')"
                    >
                      <FlotoDropdownPicker
                        v-model="formData.securityType"
                        as-input
                        :options="securityTypeOptions"
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </SectionCard>

              <SectionCard
                v-if="formData.emailProvider === 'other'"
                :title="__t('authentication')"
                :description="__t('how_serviceops_logs_into_mailbox')"
              >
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
                  <template v-if="formData.emailAuthType === 'basic_auth'">
                    <MCol :size="6">
                      <FlotoFormItem
                        id="username-input"
                        v-model="formData.userName"
                        :label="tc('username')"
                        placeholder="support@yourcompany.com"
                        rules="required"
                        class="!mb-0 !pb-0"
                      />
                    </MCol>
                    <MCol :size="6">
                      <PasswordInput
                        id="password-input"
                        v-model="formData.password"
                        :label="t('password')"
                        rules="required"
                        class="!mb-0 !pb-0"
                        :placeholder="t('password')"
                      />
                    </MCol>
                  </template>
                  <template v-if="formData.emailAuthType === 'oauth'">
                    <MCol :size="6">
                      <FlotoFormItem
                        id="username-input"
                        v-model="formData.userName"
                        :label="tc('username')"
                        placeholder="support@yourcompany.com"
                        rules="required"
                      />
                    </MCol>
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
                        rules="required"
                        :label="tc('client_id')"
                      />
                    </MCol>
                    <MCol :size="6">
                      <PasswordInput
                        id="client-secret-id-input"
                        v-model="formData.clientSecret"
                        :enabled-encryption="false"
                        :placeholder="__t('client_secret_placeholder')"
                        rules="required"
                        :label="tc('client_secret')"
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
                              {{ copyRedirectURL ? t('copied') : t('click_to_copy') }}
                            </MTooltip>
                          </template>
                        </MInput>
                      </FlotoFormItem>
                    </MCol>
                  </template>
                </MRow>
              </SectionCard>

              <SectionCard
                :title="__t('server_settings')"
                :description="__t('enable_prioritize_link_mailbox')"
              >
                <SettingRow
                  :title="t('enabled')"
                  :description="__t('enabled_incoming_description')"
                >
                  <MSwitch
                    id="enabled-switch"
                    :checked="formData.enabled"
                    :size="switchSize"
                    @change="formData.enabled = $event"
                  />
                </SettingRow>
                <SettingRow
                  v-if="formData.enabled"
                  :title="__t('email_to_ticket_behaviour')"
                  stacked
                >
                  <div class="flex flex-col">
                    <MRadioGroup
                      id="ticket-creation-behaviour-radio"
                      v-model="formData.emailToTicketBehaviour"
                      :options="ticketCreationBehaviourOptions"
                    />
                    <div class="mt-1 text-[11px] text-neutral-light">
                      {{
                        __t(
                          formData.emailToTicketBehaviour === 'ticket_creation_and_replies'
                            ? 'ticket_creation_description'
                            : 'replies_only_behaviour'
                        )
                      }}
                    </div>
                  </div>
                </SettingRow>
                <SettingRow
                  :title="__t('primary_server')"
                  :description="__t('primary_server_incoming_description')"
                >
                  <MSwitch
                    id="primary-switch"
                    :checked="formData.primary"
                    :disabled="!formData.enabled"
                    :size="switchSize"
                    @change="formData.primary = $event"
                  />
                </SettingRow>
                <SettingRow
                  :title="__t('outgoing_email_server')"
                  :description="__t('outgoing_email_server_description')"
                >
                  <div class="min-w-[240px]">
                    <OutgoingMailPicker
                      id="outgoing-mail-picker"
                      v-model="formData.outMailConfigID"
                      as-input
                      :placeholder="__t('use_primary_outgoing_server')"
                    />
                  </div>
                </SettingRow>
              </SectionCard>

              <SectionCard
                :title="__t('email_filters')"
                :description="__t('email_filters_incoming_description')"
              >
                <EmailFilterRulesFields
                  v-model="formData.emailFilter"
                  show-keywords
                  :allow-description="__t('filter_allow_incoming_description')"
                  :ignore-description="__t('filter_ignore_incoming_description')"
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
import Constants from '@constants'
import { getEncryptedPassword } from '@/utils/password'
import { useOrganizationComputed } from '@/state/organization/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import PasswordInput from '@components/password-input.vue'
import OutgoingMailPicker from '@components/data-picker/outgoing-mail-picker.vue'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import RadioCard from '@components/radio-card.vue'
import SectionCard from '@components/section-card.vue'
import SettingRow from '@components/setting-row.vue'
import { getDefaultEmailPort } from '../helpers/option-map'
import { hasValueInAllowAndIgnore } from '../helpers/email-filter-rules'
import EmailFilterRulesFields from './email-filter-rules-fields.vue'

defineOptions({ name: 'IncomingEmailConfigForm' })

const props = defineProps({
  oauthUrl: { type: String, required: true },
  oauthEmailClientUrl: { type: String, required: true },
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
})

const emit = defineEmits(['save', 'processing'])

const { t, tc, __t } = useI18n()
const { enableMsp } = useMspConfigComputed()
const { organization } = useOrganizationComputed()

const switchSize = 'small'

const securityTypeOptions = [
  { text: __t('none'), key: 'none' },
  { text: __t('tls'), key: 'tls' },
  { text: __t('ssl'), key: 'ssl' },
]

const providerOptions = computed(() => [
  ...(formData.protocol !== 'pop3'
    ? [
        {
          key: 'outlook',
          text: __t('sign_in_with_microsoft'),
          description: __t('sign_in_with_microsoft_description'),
          image: '/images/microsoft-logo.svg',
        },
      ]
    : []),
  {
    key: 'other',
    text: __t('other_custom_server'),
    description: __t('other_custom_server_incoming_description'),
    icon: 'envelope',
  },
])

const incomingFormRef = ref(null)
const copyRedirectURL = ref(false)
const showConfirmModal = ref(false)
const initialEmailConnectionType = props.defaultValue.mapiConnectType
const formData = reactive({
  ...props.defaultValue,
})

const hasFilterConflict = computed(() => hasValueInAllowAndIgnore(formData.emailFilter))

const emailConnectionTypeOptions = [
  { text: t('microsoft_graph_api'), value: 'graph' },
  { text: t('exchange_web_services'), value: 'ews' },
]

const ticketCreationBehaviourOptions = [
  { text: __t('create_new_tickets_and_add_replies'), value: 'ticket_creation_and_replies' },
  { text: __t('add_replies_only'), value: 'replies_only' },
]

const protocolOptions = [
  { text: __t('imap'), key: 'imap', value: 'imap' },
  { text: __t('pop3'), key: 'pop3', value: 'pop3' },
  { text: __t('mapi'), key: 'mapi', value: 'mapi' },
]

// Microsoft doesn't allow Basic Auth on Graph API
const isMapiGraph = computed(
  () => formData.protocol === 'mapi' && formData.mapiConnectType === 'graph'
)

// PDF matrix: POP3 forces Basic Auth — show OAuth pill disabled instead of hiding it
const emailAuthTypeOptions = computed(() => {
  return [
    { text: t('basic_auth'), value: 'basic_auth', disabled: isMapiGraph.value },
    { text: __t('oauth_2_0'), value: 'oauth', disabled: formData.protocol === 'pop3' },
  ]
})

watch(
  [() => formData.protocol, () => formData.mapiConnectType, () => formData.emailProvider],
  () => {
    if (isMapiGraph.value) {
      Object.assign(formData, { emailAuthType: 'oauth' })
    }
  },
  { immediate: true }
)

watch(
  () => formData.enabled,
  (isEnabled) => {
    Object.assign(formData, {
      emailToTicketBehaviour: isEnabled ? 'ticket_creation_and_replies' : 'replies_only',
    })
  }
)

const serverPlaceholder = computed(() => {
  if (formData.protocol === 'pop3') return 'pop.gmail.com'
  if (formData.protocol === 'mapi') return 'outlook.office365.com'
  return 'imap.gmail.com'
})

watch(
  () => formData.enabled,
  (isEnabled) => {
    if (!isEnabled) {
      Object.assign(formData, { primary: false })
    }
  }
)

// Design replaced the outgoing-server toggle with a single optional picker
watch(
  () => formData.outMailConfigID,
  (value) => {
    formData.enableOutgoingMail = Boolean(value)
  }
)

watch(
  () => formData.protocol,
  () => {
    if (formData.protocol === 'pop3') {
      Object.assign(formData, { emailAuthType: 'basic_auth' })
      // Microsoft doesn't support POP3 — drop a stale Outlook selection
      if (formData.emailProvider === 'outlook') {
        Object.assign(formData, { emailProvider: undefined, code: undefined })
      }
    }
    if (formData.protocol === 'mapi') {
      Object.assign(formData, { mapiConnectType: 'graph' })
    }
    Object.assign(formData, { port: getDefaultEmailPort(formData.protocol, formData.securityType) })
  }
)

watch(
  () => formData.securityType,
  () => {
    Object.assign(formData, { port: getDefaultEmailPort(formData.protocol, formData.securityType) })
  }
)

function handleChange(change) {
  Object.assign(formData, {
    ...change,
    ...(change.emailProvider !== formData.emailProvider ? { code: undefined } : {}),
    ...(!formData.protocol
      ? { protocol: 'imap', securityType: formData.securityType || 'ssl' }
      : {}),
    emailAuthType: change.emailProvider === 'other' ? 'basic_auth' : null,
  })
}

// Sign-in with Microsoft starts the OAuth popup on click, not deferred to Save —
// but only once name/email/protocol are actually filled in (ported from 8.7.4's
// validate-before-popup guard). validate() (not validateSilently()) so missing
// required fields surface their red error text, matching 8.7.4's behavior.
async function handleProviderChange(provider) {
  handleChange({ emailProvider: provider })
  if (provider !== 'outlook') {
    return
  }
  try {
    await incomingFormRef.value?.validate()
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
      Object.assign(formData, { code })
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
  incomingFormRef.value?.submit()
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
