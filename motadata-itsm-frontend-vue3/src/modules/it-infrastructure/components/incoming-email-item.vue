<template>
  <div class="single-property-component-item">
    <!-- @TODO remove this ant-form direct dependency make a component to render form item name and value -->
    <div class="ant-form ant-form-vertical">
      <MRow>
        <MCol :size="12" class="mb-3 !flex !items-center">
          <h5 class="!mb-0 mr-3">
            {{ emailConfig.name }}
          </h5>
          <EmailServerStatusPill
            v-if="showStatusPill"
            :id="`incoming-email-status-${emailConfig.id}`"
            :status="emailStatusDisplay"
          />
          <div class="ml-auto flex items-center gap-2">
            <span
              v-if="showKpis"
              :id="`incoming-email-inbound-queue-${emailConfig.id}`"
              class="inline-flex items-center gap-1.5 pl-2.5 pr-2.5 py-1 text-md border border-neutral-lighter rounded whitespace-nowrap"
            >
              <MIcon name="inbox" size="sm" />
              {{ t('inbound_queue') }} : {{ emailConfig.queueSize ?? 0 }}
            </span>
            <MTooltip v-if="showKpis">
              <template v-slot:trigger>
                <span
                  :id="`incoming-email-last-sync-${emailConfig.id}`"
                  class="inline-flex items-center gap-1.5 pl-2.5 pr-2.5 py-1 text-md border border-neutral-lighter rounded whitespace-nowrap"
                >
                  <MIcon name="clock" size="md" />
                  {{ t('last_sync') }} : {{ lastSyncRelative }}
                </span>
              </template>
              {{ lastSyncDisplay }}
            </MTooltip>
            <TestConnectionBtn :item="emailConfig" @test-result="handleTestResult" />
            <FlotoLink
              v-if="allowEdit && !disabled"
              :id="`edit-incoming-email-${emailConfig.id}`"
              :to="
                getModuleRoute('it-infrastructure', 'incoming-email-config-edit', {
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
              :id="`delete-incoming-email-${emailConfig.id}`"
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('incoming_email_server') })"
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
          <FlotoFormItem :label="t('protocol')">
            {{ emailConfig.protocol ? t(emailConfig.protocol) : '---' }}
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
          <FlotoFormItem :label="t('technician_group')">
            {{ technicianGroupName }}
          </FlotoFormItem>
        </MCol>
        <template v-if="emailConfig.emailProvider === 'other'">
          <MCol :size="4">
            <FlotoFormItem :label="t('username')">
              {{ emailConfig.userName || '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol :size="4">
            <FlotoFormItem :label="t('server')">
              {{ emailConfig.server || '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol v-if="emailConfig.protocol !== 'mapi'" :size="4">
            <FlotoFormItem :label="t('port')">
              {{ emailConfig.port || '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol v-if="emailConfig.protocol !== 'mapi'" :size="4">
            <FlotoFormItem :label="t('security_type')">
              {{ emailConfig.securityType ? t(emailConfig.securityType) : '---' }}
            </FlotoFormItem>
          </MCol>
          <MCol :size="4">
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
        <MCol v-if="emailConfig.enabled" :size="4">
          <FlotoFormItem :label="__t('email_to_ticket_behaviour')">
            {{ emailToTicketBehaviourLabel }}
          </FlotoFormItem>
        </MCol>
        <MCol :size="4">
          <FlotoFormItem :label="t('primary')">
            {{ emailConfig.primary ? t('yes') : t('no') }}
          </FlotoFormItem>
        </MCol>
        <MCol :size="4">
          <FlotoFormItem :label="tc('outgoing_email_server')">
            {{ emailConfig.enableOutgoingMail ? t('yes') : t('no') }}
          </FlotoFormItem>
        </MCol>
        <MCol v-if="emailConfig.enableOutgoingMail" :size="4">
          <FlotoFormItem :label="tc('outgoing_email_servers_name')">
            <OutgoingMailPicker
              :model-value="emailConfig.outMailConfigID"
              placeholder="---"
              disabled
              text-only
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="4">
          <FlotoFormItemReadOnly :label="tc('category')">
            <FlotoCategoryPicker
              :model-value="emailConfig.categoryId"
              :module-name="Constants.REQUEST"
              disabled
              text-only
              placeholder="---"
              :as-input="false"
            />
          </FlotoFormItemReadOnly>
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
        <MCol v-if="enableMsp" :size="4">
          <FlotoFormItem :label="tc('company')">
            <CompanyPicker :model-value="emailConfig.companyId" disabled text-only />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <EmailFilterRulesSummary :email-filter="emailConfig.emailFilter" show-keywords />
    </div>
    <EmailServerErrorBanner
      v-if="showErrorBanner"
      :id="`incoming-email-error-${emailConfig.id}`"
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
import Constants from '@constants'
import { useUserGroupStore } from '@/state/user-group/userGroupStore'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import OutgoingMailPicker from '@components/data-picker/outgoing-mail-picker.vue'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import TestConnectionBtn from './test-connection-btn.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import EmailServerStatusPill from './email-server-status-pill.vue'
import EmailServerErrorBanner from './email-server-error-banner.vue'
import EmailServerErrorDrawer from './email-server-error-drawer.vue'
import EmailFilterRulesSummary from './email-filter-rules-summary.vue'
import { useEmailErrorResolution } from '../helpers/use-email-error-resolution'

defineOptions({ name: 'IncomingEmailItem' })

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

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { getErrorResolution } = useEmailErrorResolution()

const emailToTicketBehaviourLabels = {
  ticket_creation_and_replies: 'create_new_tickets_and_add_replies',
  replies_only: 'add_replies_only',
}
const emailToTicketBehaviourLabel = computed(() => {
  const key = emailToTicketBehaviourLabels[props.emailConfig.emailToTicketBehaviour]
  return key ? __t(key) : '---'
})

const errorDrawerOpen = ref(false)
const userGroupStore = useUserGroupStore()
const { enableMsp } = useMspConfigComputed()

const emailConnectionTypeOptions = [
  { text: t('microsoft_graph_api'), value: 'graph' },
  { text: t('exchange_web_services'), value: 'ews' },
]

const technicianGroupName = computed(() => {
  if (props.emailConfig.technicianGroups) {
    const group = userGroupStore.getTechnicianGroupById(props.emailConfig.technicianGroups)
    return group ? group.name : '---'
  }
  return '---'
})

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

const lastSyncDisplay = computed(() => {
  const v = props.emailConfig.activityTime
  if (!v) return t('not_synced_yet')
  return datetime(v)
})

const lastSyncRelative = computed(() => {
  const v = props.emailConfig.activityTime
  if (!v) return t('not_synced_yet')
  return timeago(v) || datetime(v)
})
</script>

<style scoped lang="less">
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
