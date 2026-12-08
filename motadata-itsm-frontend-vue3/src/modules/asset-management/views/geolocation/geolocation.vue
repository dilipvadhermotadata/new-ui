<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <MTab
        v-model:activeKey="activeTabKey"
        position="left"
        class="!px-4 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane
          key="geolocation_preference"
          :tab="tc('geolocation_preference')"
          class="flex flex-col h-100"
        >
          <GeolocationPreference v-if="activeTabKey === 'geolocation_preference'" />
        </MTabPane>
        <MTabPane
          key="geolocation_history_preference"
          :tab="tc('geolocation_history_preference')"
          class="flex flex-col h-100"
        >
          <GeolocationHistoryPreference v-if="activeTabKey === 'geolocation_history_preference'" />
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import GeolocationPreference from './geolocation-preference.vue'
import GeolocationHistoryPreference from './geolocation-history-preference.vue'

defineOptions({ name: 'Geolocation' })

const route = useRoute()
const { tc } = useI18n()

const activeTabKey = ref(route.query.tab || 'geolocation_preference')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) activeTabKey.value = tab
  }
)
</script>
