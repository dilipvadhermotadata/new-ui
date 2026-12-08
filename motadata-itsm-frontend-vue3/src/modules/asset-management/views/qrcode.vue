<template>
  <AdminPage :remove-scroll="true">
    <MTab
      v-model:activeKey="currentTab"
      position="left"
      default-active="qr_code_preference"
      class="!px-2 email-server-tabs flex-tab admin-hide-tabnav"
    >
      <MTabPane
        key="qr_code_preference"
        :tab="tc('qr_code_preference')"
        class="flex flex-col h-100"
      >
        <FlotoScrollView>
          <AssetPrefrencesForm
            v-if="currentTab === 'qr_code_preference'"
            type="qr_code_preference"
            :hide-tabs="true"
            :available-fields="['assetQrcodeSupport']"
          >
            <template #before-submit="{ preference }">
              <small v-if="preference.qrCodeSupport">
                <i class="text-secondary-orange">
                  {{ t('note_text', { text: t('qr_code_field_configuration_note') }) }}
                </i>
              </small>
            </template>
          </AssetPrefrencesForm>
        </FlotoScrollView>
      </MTabPane>
      <MTabPane
        v-if="tenantPrefrences.qrCodeSupport"
        key="label_template"
        :tab="tc('label_template')"
        class="flex flex-col h-100"
      >
        <template v-if="currentTab === 'label_template'">
          <QRCodeLabelTemplateList />
        </template>
      </MTabPane>
    </MTab>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import AssetPrefrencesForm from '@/modules/organization/components/asset-preferences-form.vue'
import QRCodeLabelTemplateList from './qr-code-label-template-list.vue'

defineOptions({ name: 'QRCode' })

const { tc, t } = useI18n()
const { tenantPrefrences } = usePreferenceComputed()

const route = useRoute()

const currentTab = ref(route.query.tab || 'qr_code_preference')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
</script>
