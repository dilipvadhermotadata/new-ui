<template>
  <AdminPage remove-scroll>
    <FlotoFixedView>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        default-active="privacy_regulations"
        class="!px-4 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane
          key="privacy_regulations"
          :tab="tc('privacy_regulations')"
          class="flex flex-col h-100"
        >
          <TenatPrefrencesForm type="privacy_regulations" :available-fields="['gdprCompliance']" />
        </MTabPane>
        <MTabPane key="user_consent" :tab="tc('user_consent')" class="flex flex-col h-100">
          <template v-if="currentTab === 'user_consent'">
            <UserConsentForm :key="currentTab" />
          </template>
        </MTabPane>
        <MTabPane
          v-if="enabledGdprCompliance"
          key="pii_fields"
          :tab="tc('pii_field', 2)"
          class="flex flex-col h-100"
        >
          <PiiFieldList />
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import TenatPrefrencesForm from '@modules/organization/components/tenant-preferences-form.vue'
import UserConsentForm from '../components/privacy-setting/user-consent-form.vue'
import PiiFieldList from '../components/privacy-setting/pii-field-list.vue'

defineOptions({ name: 'PrivacySetting' })

const { tc } = useI18n()
const { enabledGdprCompliance } = usePreferenceComputed()

const route = useRoute()

const currentTab = ref(route.query.tab || 'privacy_regulations')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
</script>
