<template>
  <AdminPage remove-scroll>
    <FlotoFixedView>
      <MTab
        v-if="enableMsp"
        v-model:activeKey="currentTabKey"
        position="left"
        class="!px-4 flex-tab admin-hide-tabnav"
      >
        <MTabPane key="support_portals" :tab="__t('support_portals')" class="flex flex-col h-100">
          <div
            v-if="currentTabKey === 'support_portals'"
            class="w-full h-full flex-1 min-h-full flex flex-col"
          >
            <FlotoScrollView class="h-full"
              ><div class="flex flex-col flex-1 h-full"><SupportPortalList /></div
            ></FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          key="support_portal_settings"
          :tab="__t('support_portal_settings')"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTabKey === 'support_portal_settings'"
            class="w-full flex-1 min-h-full flex flex-col h-full"
          >
            <FlotoScrollView class="h-full"
              ><div class="flex flex-col flex-1 h-full">
                <SupportPortalSettings /></div
            ></FlotoScrollView>
          </div>
        </MTabPane>
      </MTab>
      <FlotoScrollView class="h-full" v-else><SupportPortalSettings /></FlotoScrollView>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useI18n } from '@/composables/useI18n'
import SupportPortalList from '../components/support-portal-list.vue'
import SupportPortalSettings from '../components/support-portal-settings.vue'

defineOptions({ name: 'SupportPortal' })

const { __t } = useI18n()
const { enableMsp } = useMspConfigComputed()

const route = useRoute()

const currentTabKey = ref(route.query.tab || 'support_portals')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTabKey.value = tab
  }
)
</script>
