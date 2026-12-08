<template>
  <AdminPage :remove-scroll="true">
    <FlotoContentLoader :loading="loading">
      <div class="flex flex-1 flex-col h-full">
        <MRow class="px-4">
          <MCol :md="9" :lg="8" :xxl="10" auto-size>
            <FlotoForm layout="vertical">
              <FlotoFormItem class="switch-form-item" :label="t('managed_services_provider_mode')">
                <MSwitch
                  id="msp-mode-switch"
                  :checked="enableMsp"
                  size="small"
                  @change="handleChange"
                />
              </FlotoFormItem>
              <template v-slot:submit>
                <span></span>
              </template>
            </FlotoForm>
          </MCol>
        </MRow>
        <template v-if="enableMsp">
          <MAffix>
            <MTab v-model:activeKey="currentTabKey" size="small" class="affixed-tab !px-2">
              <MTabPane key="companies" :tab="__t('companies')" />
              <MTabPane key="companies_custom_field" :tab="__t('companies_custom_field')" />
            </MTab>
          </MAffix>
          <div class="flex flex-col flex-1 min-h-0">
            <FlotoFixedView v-if="currentTabKey === 'companies'">
              <CompaniesList />
            </FlotoFixedView>
            <FlotoFixedView v-if="currentTabKey === 'companies_custom_field'">
              <CompaniesCustomField />
            </FlotoFixedView>
          </div>
        </template>
      </div>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAdminSidebar } from '@/modules/admin/use-admin-sidebar'
import { useMspConfigMethods } from '@/state/msp-config/helpers'
import { getMspApi } from '@/state/msp-config/api'
import { updateMspApi } from '../msp-api'
import CompaniesList from '../components/msp/companies-list.vue'
import CompaniesCustomField from '../components/msp/companies-custom-field.vue'

defineOptions({ name: 'MSP' })

const { t, __t } = useI18n()
const { fetchMspConfigs } = useMspConfigMethods()
const { setRouteForceCollapsed } = useAdminSidebar()

const loading = ref(true)
const currentTabKey = ref('companies')
const enableMsp = ref(false)

// equivalent of created()
getMspApi().then((data) => {
  console.log('getMspApi response:', JSON.stringify(data))
  enableMsp.value = data.enableMsp
  loading.value = false
})

// The custom-field builder needs the full width, same as the standalone form builder.
// main.vue only re-applies this on route change, so release it on unmount.
watch(currentTabKey, (tab) => setRouteForceCollapsed(tab === 'companies_custom_field'), {
  immediate: true,
})
onBeforeUnmount(() => setRouteForceCollapsed(false))

function handleChange(event) {
  enableMsp.value = event
  updateMspApi({ enableMsp: event }).then(() => {
    fetchMspConfigs()
  })
}
</script>
