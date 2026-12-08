<template>
  <div class="single-property-component-item">
    <!-- @TODO remove this ant-form direct dependency make a component to render form item name and value -->
    <div class="ant-form ant-form-vertical">
      <MRow>
        <MCol :size="12" class="mb-3 !flex !items-center">
          <h5 class="!mb-0 mr-2">
            {{ emailConfig.name }}
          </h5>
          <EmailServerStatusPill
            v-if="showStatusPill"
            :id="`outgoing-email-status-${emailConfig.id}`"
            :status="emailStatusDisplay"
          />
          <div class="ml-auto flex items-center gap-2">
            <!-- <span
              v-if="showKpis"
              :id="`outgoing-email-last-send-${emailConfig.id}`"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 text-md border border-neutral-lighter rounded whitespace-nowrap"
            >
              {{ t('last_successful_send') }} : {{ lastSendDisplay }}
            </span> -->
            <TestConnectionBtn
              :item="emailConfig"
              is-outgoing-email-test-connection
              @test-result="handleTestResult"
            />
            <FlotoLink
              v-if="allowEdit && !disabled"
              :id="`edit-outgoing-email-${emailConfig.id}`"
              :to="
                getModuleRoute('it-infrastructure', 'outgoing-email-config-edit', {
                  params: {
                    id: emailConfig.id,
                  },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              v-if="!disabled && allowDelete"
              :id="`delete-outgoing-email-${emailConfig.id}`"
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('outgoing_email_server') })"
              @confirm="emit('remove')"
            />
          </div>
        </MCol>
      </MRow>
      <MRow class="flex-1">
        <MCol :size="4">
          <FlotoFormItem :label="tc('email')">
            {{ emailConfig.email || '---' }}
          </FlotoFormItem>
        </MCol>
        <MCol :size="4">
          <FlotoFormItem :label="__t('protocol')">
            {{
              emailConfig.protocol
                ? (protocolOptionsList.find((i) => i.key === emailConfig.protocol) || {}).text
                : ''
            }}
          </FlotoFormItem>
        </MCol>
        <MCol v-if="emailConfig.protocol === 'mapi' && emailConfig.mapiConnectType" :size="4">
          <FlotoFormItem :label="tc('email_connection_type')">
            {{
              emailConfig.mapiConnectType
                ? (
                    (emailConnectionTypeOptions || []).find(
                      (opt) => opt.value === emailConfig.mapiConnectType
                    ) || {}
                  ).text
                : '---'
            }}
          </FlotoFormItem>
        </MCol>
        <MCol :size="4">
          <FlotoFormItem :label="__t('reply_to_email')">
            {{ emailConfig.replyToEmail || '---' }}
          </FlotoFormItem>
        </MCol>
        <MCol v-if="emailConfig.protocol !== 'mapi'" :size="4">
          <FlotoFormItem :label="__t('sender_name')">
            {{ emailConfig.senderName || '---' }}
          </FlotoFormItem>
        </MCol>
        <MCol :size="4">
          <FlotoFormItem :label="__t('email_provider')">
            {{ __tc(emailConfig.emailProvider) || '---' }}
          </FlotoFormItem>
        </MCol>
        <template v-if="emailConfig.emailProvider === 'other'">
          <MCol :size="4">
            <FlotoFormItem :label="t('server')">
              {{ emailConfig.server || '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol v-if="emailConfig.protocol !== 'mapi'" :size="4">
            <FlotoFormItem :label="__t('port')">
              {{ emailConfig.port || '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol v-if="emailConfig.protocol !== 'mapi'" :size="4">
            <FlotoFormItem :label="__t('security_type')">
              {{
                emailConfig.securityType
                  ? (securityTypeOptionsList.find((i) => i.key === emailConfig.securityType) || {})
                      .text
                  : ''
              }}
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="emailConfig.protocol !== 'mapi' && emailConfig.authenticationNeeded"
            :size="4"
          >
            <FlotoFormItem :label="tc('username')">
              {{ emailConfig.userName || '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol v-if="emailConfig.authenticationNeeded" :size="4">
            <FlotoFormItem :label="tc('email_auth_type')">
              {{ emailConfig.emailAuthType ? tc(emailConfig.emailAuthType) : '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol v-if="emailConfig.authUrl" :size="4">
            <FlotoFormItem :label="tc('auth_url')">
              {{ emailConfig.authUrl ? emailConfig.authUrl : '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol v-if="emailConfig.tokenUrl" :size="4">
            <FlotoFormItem :label="tc('token_url')">
              {{ emailConfig.tokenUrl ? emailConfig.tokenUrl : '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol v-if="emailConfig.scope" :size="4">
            <FlotoFormItem :label="tc('scope')">
              {{ emailConfig.scope ? emailConfig.scope : '---' }}
            </FlotoFormItem>
          </MCol>
        </template>
        <MCol :size="4">
          <FlotoFormItem :label="t('enabled')">
            {{ emailConfig.enabled ? t('yes') : t('no') }}
          </FlotoFormItem>
        </MCol>
        <MCol :size="4">
          <FlotoFormItem :label="t('primary')">
            {{ emailConfig.primary ? t('yes') : t('no') }}
          </FlotoFormItem>
        </MCol>
        <MCol :size="4">
          <FlotoFormItemReadOnly :label="tc('proxy_server')">
            <ProxyServerPicker
              :model-value="emailConfig.proxyConfigId"
              disabled
              text-only
              placeholder="---"
              :as-input="false"
            />
          </FlotoFormItemReadOnly>
        </MCol>
      </MRow>
      <EmailFilterRulesSummary :email-filter="emailConfig.emailFilter" />
    </div>
    <EmailServerErrorBanner
      v-if="showErrorBanner"
      :id="`outgoing-email-error-${emailConfig.id}`"
      :error-code="emailConfig.errorCode"
      :message="emailConfig.errorMsg"
      :show-view-details="hasErrorDetails"
      @view-details="errorDrawerOpen = true"
    />
    <EmailServerErrorDrawer
      v-model:open="errorDrawerOpen"
      :error-code="emailConfig.errorCode || ''"
      :error-detail="emailConfig.errorDetail || ''"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import datetime from '@/filters/datetime'
import TestConnectionBtn from './test-connection-btn.vue'
import { securityTypeOptions, protocolOptions } from '../helpers/option-map'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import EmailServerStatusPill from './email-server-status-pill.vue'
import EmailServerErrorBanner from './email-server-error-banner.vue'
import EmailServerErrorDrawer from './email-server-error-drawer.vue'
import EmailFilterRulesSummary from './email-filter-rules-summary.vue'
import { useEmailErrorResolution } from '../helpers/use-email-error-resolution'

defineOptions({ name: 'OutgoingEmailItem' })

const props = defineProps({
  emailConfig: { type: Object, required: true },
  markBgColor: { type: Boolean, default: false },
  allowEdit: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  allowDelete: { type: Boolean, default: false },
})

const emit = defineEmits(['remove', 'replace'])

function handleTestResult(data) {
  if (!data) return
  emit('replace', {
    ...props.emailConfig,
    lastStatus: data?.state?.toLowerCase(),
    errorCode: data.errorCode,
    errorMsg: data.errorMsg,
    errorDetail: data.errorDetail,
  })
}

const { t, tc, __t, __tc } = useI18n()
const { getModuleRoute } = useModules()
const { getErrorResolution } = useEmailErrorResolution()

const errorDrawerOpen = ref(false)

const securityTypeOptionsList = securityTypeOptions()
const protocolOptionsList = protocolOptions()

const emailConnectionTypeOptions = [
  { text: t('microsoft_graph_api'), value: 'graph' },
  { text: t('exchange_web_services'), value: 'ews' },
]

const emailStatusDisplay = computed(() => {
  const s = props.emailConfig.lastStatus
  if (s === 'running') return 'reachable'
  if (s === 'failed') return 'unreachable'
  return undefined
})

const showStatusPill = computed(
  () => props.emailConfig.enabled && Boolean(emailStatusDisplay.value)
)

const showKpis = computed(() => props.emailConfig.enabled && Boolean(props.emailConfig.lastStatus))

const showErrorBanner = computed(
  () =>
    props.emailConfig.enabled &&
    emailStatusDisplay.value === 'unreachable' &&
    Boolean(props.emailConfig.errorMsg)
)

const hasErrorDetails = computed(() => {
  const { whyBullets, howToFixBullets } = getErrorResolution(props.emailConfig.errorCode)
  return whyBullets.length > 0 || howToFixBullets.length > 0
})

const lastSendDisplay = computed(() => {
  const v = props.emailConfig.activityTime
  if (!v) return t('never')
  return datetime(v)
})
</script>

<style lang="less" scoped>
.single-property-component-item {
  margin-bottom: 0.5rem;
  position: relative;
  background: var(--gradient-bg) !important;
  border-color: var(--border-color-light) !important;
  transition: box-shadow 0.2s linear;
  display: flex;
  flex-direction: column;
  width: 100%;
  border: 1px solid var(--neutral-lighter);
  border-radius: 8px;
  overflow: hidden;

  > .ant-form {
    padding: 1rem;
  }

  :deep(.@{ant-prefix}-form-item-control-input) {
    min-height: 0 !important;
  }

  :deep(.@{ant-prefix}-form-item) {
    margin-bottom: 0px !important;
  }

  :deep(.@{ant-prefix}-form-item-label) {
    height: 22px;
    display: flex;
    align-items: center;
  }
}
</style>
