<template>
  <AdminPage remove-scroll>
    <div class="flex flex-col flex-1 min-w-0 min-h-0 h-full">
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-2 h-100 flex-tab admin-hide-tabnav"
      >
        <MTabPane key="software_type_settings" :tab="tc('software_type_settings')">
          <AssetPreferencesForm
            v-if="currentTab === 'software_type_settings'"
            type="software_type_settings"
            :hide-tabs="true"
            :available-fields="['defaultSoftwareType']"
          />
        </MTabPane>
        <MTabPane
          key="prohibited_software_rule"
          :tab="tc('prohibit_allow_software_rules', 2)"
          class="h-100 flex"
        >
          <FlotoFixedView v-if="currentTab === 'prohibited_software_rule'">
            <ProhibitedSoftwareRule />
          </FlotoFixedView>
        </MTabPane>
        <MTabPane key="mandatory_software" :tab="tc('mandatory_software', 2)" class="h-100 flex">
          <MandatorySoftwareContainer v-if="currentTab === 'mandatory_software'" />
        </MTabPane>
        <MTabPane
          key="software_normalization_rule"
          :tab="tc('software_normalization_rule', 2)"
          class="h-100 flex"
        >
          <FlotoFixedView v-if="currentTab === 'software_normalization_rule'">
            <SoftwareNormalizationRule />
          </FlotoFixedView>
        </MTabPane>
        <MTabPane
          key="auto_uninstallation_policy"
          :tab="tc('auto_uninstallation_policy')"
          class="h-100 flex"
        >
          <FlotoFixedView v-if="currentTab === 'auto_uninstallation_policy'">
            <AutoUninstallationPolicyContainer />
          </FlotoFixedView>
        </MTabPane>
      </MTab>
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import AssetPreferencesForm from '@/modules/organization/components/asset-preferences-form.vue'
import MandatorySoftwareContainer from '../components/mandatory-software/mandatory-software-container.vue'
import ProhibitedSoftwareRule from '../components/prohibited-software-rule/prohibited-software-rule-container.vue'
import SoftwareNormalizationRule from '../components/software-normalization-rule/software-normalization-rule-container.vue'
import AutoUninstallationPolicyContainer from '../components/auto-uninstallation-policy/auto-uninstallation-policy-container.vue'

defineOptions({ name: 'AssetSoftwareRules' })

const { tc } = useI18n()

const route = useRoute()

const currentTab = ref(route.query.tab || 'software_type_settings')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
</script>
