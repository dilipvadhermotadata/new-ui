<template>
  <AdminPage remove-scroll>
    <FlotoScrollView class="ps-container" :key="currentTabKey">
      <div ref="brandingTopRef" tabindex="-1" class="w-full px-3">
        <div class="tabs flex flex-col h-100">
          <!-- Theme lives under its own sidebar menu, so the top tab strip is redundant.
               currentTabKey still drives which section renders, via ?tab= in the watch below.
          <MAffix>
            <MTab v-model:activeKey="currentTabKey" size="small" class="affixed-tab bg-page">
              <MTabPane key="details" :tab="tc('details', 2)" />
              <MTabPane key="theme" :tab="tc('theme')" />
            </MTab>
          </MAffix>
          -->

          <div class="my-2">
            <BrandingDetails v-if="currentTabKey === 'details'" />
            <ThemeDetails v-if="currentTabKey === 'theme'" :section="activeSection" />
          </div>
        </div>
      </div>
    </FlotoScrollView>
  </AdminPage>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
// import { useI18n } from '@/composables/useI18n' // restore with the tab strip above
import BrandingDetails from './branding-details.vue'
import ThemeDetails from './theme/theme-details.vue'

defineOptions({ name: 'Branding' })

// const { tc } = useI18n()
const route = useRoute()

const currentTabKey = ref('details')
const brandingTopRef = ref(null)

// Which Theme sub-section to show, driven by the nested sidebar menu
// (?section=...). Falls back to the first portal when the Theme tab is opened
// directly via the top tab.
const activeSection = computed(() => route.query.section || 'support_portal')

// The nested sidebar items deep-link with ?tab=theme; keep the top tab in sync
// so switching sidebar sub-sections lands on the right tab.
watch(
  () => route.query.tab,
  (tab) => {
    if (tab === 'theme' || tab === 'details') currentTabKey.value = tab
  },
  { immediate: true }
)

onMounted(async () => {
  const setup = route.query._setup
  if (setup) {
    try {
      const decodedSetup = JSON.parse(atob(decodeURIComponent(setup)))
      if (decodedSetup.defaultData && decodedSetup.defaultData.currentTab) {
        currentTabKey.value = decodedSetup.defaultData.currentTab
      }
    } catch (e) {

    }
  }
  await nextTick(() => {
    brandingTopRef.value?.focus?.()
  })
})
</script>
