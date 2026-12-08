<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <MTab v-model:activeKey="currentTab" position="left" class="!px-4 flex-tab admin-hide-tabnav">
        <MTabPane
          key="update_eosl_db"
          :tab="tc('update_eosl_database')"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTab === 'update_eosl_db'"
            class="w-full flex-1 min-h-full flex flex-col h-full"
          >
            <FlotoScrollView class="h-full">
              <UpdateEoslDb />
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="eosl_audit" :tab="tc('eosl_audit')" class="flex flex-col h-100">
          <EoslAudit v-if="currentTab === 'eosl_audit'" />
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import UpdateEoslDb from '../components/eosl-sync/update-eosl-db.vue'
import EoslAudit from '../components/eosl-sync/eosl-audit.vue'

defineOptions({
  name: 'EoslSyncSetting',
})

const route = useRoute()
const { tc } = useI18n()

const currentTab = ref(route.query.tab || 'update_eosl_db')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)

// Sub-tabs render only their toolbar; the title lives in the single admin shell header.
const setAdminPageHeader = inject('setAdminPageHeader', null)
const tabHeaders = computed(() => ({
  update_eosl_db: { title: tc('update_eosl_database') },
  eosl_audit: { title: tc('eosl_audit') },
}))
const activeHeader = computed(() => tabHeaders.value[currentTab.value])
watch(activeHeader, (header) => setAdminPageHeader?.(header), { immediate: true })
</script>
