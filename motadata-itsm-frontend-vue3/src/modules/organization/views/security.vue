<template>
  <FlotoFixedView>
    <AdminPage remove-scroll>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        default-active="configuration_activity"
        class="!px-4 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane
          key="configuration_activity"
          :tab="tc('configuration_activity')"
          class="flex flex-col h-100"
        >
          <AdminAudit v-if="currentTab === 'configuration_activity'" hide-title />
        </MTabPane>
        <MTabPane
          v-if="multiTenantEnabled"
          key="tenant_audit"
          :tab="t('tenant_audit')"
          class="flex flex-col h-100"
        >
          <TenantAudit v-if="currentTab === 'tenant_audit'" />
        </MTabPane>
        <MTabPane
          key="operation_activity"
          :tab="tc('operation_activity')"
          class="flex flex-col h-100"
        >
          <OperationActivity v-if="currentTab === 'operation_activity'" />
        </MTabPane>
        <MTabPane
          v-if="enabledGdprCompliance"
          key="pii_audit"
          :tab="tc('pii_audit')"
          class="flex flex-col h-100"
        >
          <PiiAudit v-if="currentTab === 'pii_audit'" />
        </MTabPane>
        <MTabPane key="email_audit" :tab="tc('email_audit')" class="flex flex-col h-100">
          <EmailAudit v-if="currentTab === 'email_audit'" />
        </MTabPane>
        <MTabPane key="download_audit" :tab="tc('download_audit')" class="flex flex-col h-100">
          <DownloadHistory v-if="currentTab === 'download_audit'" />
        </MTabPane>
        <MTabPane key="password_policy" :tab="tc('password_policy')" class="flex flex-col h-100">
          <PasswordPolicyForm v-if="currentTab === 'password_policy'" />
        </MTabPane>
        <MTabPane key="user_security" :tab="__t('user_security')" class="flex flex-col h-100">
          <UserSecurity v-if="currentTab === 'user_security'" />
        </MTabPane>
        <MTabPane key="user_sessions" :tab="tc('user_sessions')" class="flex flex-col h-100">
          <UserSessions v-if="currentTab === 'user_sessions'" />
        </MTabPane>
        <MTabPane
          key="ip_address_restriction"
          :tab="tc('ip_address_restriction')"
          class="flex flex-col h-100"
        >
          <IpAddressRestrictionList v-if="currentTab === 'ip_address_restriction'" />
        </MTabPane>
        <MTabPane
          v-if="!isSaasApplication"
          key="ssl_certificate"
          :tab="tc('ssl_certificate')"
          class="flex flex-col h-100"
        >
          <SslCertificateTab v-if="currentTab === 'ssl_certificate'" />
        </MTabPane>
        <MTabPane
          v-if="isScheduledOperationAuditSupported"
          key="scheduled_operation_audit"
          :tab="tc('scheduled_operation_audit')"
          class="flex flex-col h-100"
        >
          <ScheduledOperationAudit v-if="currentTab === 'scheduled_operation_audit'" />
        </MTabPane>
      </MTab>
    </AdminPage>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useOrganizationComputed } from '@/state/organization/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import PasswordPolicyForm from '../components/password-policy-form.vue'
import AdminAudit from '../components/admin-audit/admin-audit.vue'
import OperationActivity from '../components/admin-audit/operation-activity.vue'
import UserSecurity from '../components/user-security.vue'
import PiiAudit from '../components/admin-audit/pii-audit.vue'
import UserSessions from '../components/user-sessions.vue'
import IpAddressRestrictionList from '../components/ip-address-restriction-list.vue'
import SslCertificateTab from '../components/ssl-certificate/ssl-certificate-tab.vue'
import TenantAudit from '../components/admin-audit/tenant-audit.vue'
import EmailAudit from '../components/admin-audit/email-audit.vue'
import ScheduledOperationAudit from '../components/admin-audit/scheduled-operation-audit.vue'
import DownloadHistory from '../components/download-history.vue'

defineOptions({ name: 'Security' })

const { t, tc, __t } = useI18n()
const { multiTenantEnabled } = useOrganizationComputed()
const { availableModules, isSaasApplication } = useLicenseComputed()
const { enabledGdprCompliance } = usePreferenceComputed()

const route = useRoute()

const currentTab = ref(route.query.tab || 'configuration_activity')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)

const isScheduledOperationAuditSupported = computed(
  () =>
    availableModules.value.indexOf(Constants.REQUEST) >= 0 ||
    availableModules.value.indexOf(Constants.PROBLEM) >= 0 ||
    availableModules.value.indexOf(Constants.CHANGE) >= 0 ||
    availableModules.value.indexOf(Constants.RELEASE) >= 0 ||
    availableModules.value.indexOf(Constants.PROJECT) >= 0
)
</script>
