<template>
  <div class="flex flex-col flex-1 overflow-x-hidden">
    <div class="tabs mb-2">
      <MAffix>
        <MTab v-model:activeKey="currentTab" position="top" class="affixed-tab">
          <MTabPane
            key="server_settings"
            :tab="__t('server_settings')"
            class="flex flex-col h-100"
          />
          <MTabPane
            key="patch_repositories"
            :tab="__t('patch_repositories')"
            class="flex flex-col h-100"
          />
        </MTab>
      </MAffix>
    </div>
    <ServerSettings v-if="currentTab === 'server_settings'" />
    <PatchRepositoriesList v-if="currentTab === 'patch_repositories'" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ServerSettings from './server-settings.vue'
import PatchRepositoriesList from './patch-repositories.vue'

defineOptions({ name: 'SateliteServerTab' })

const { __t } = useI18n()
const currentTab = ref('server_settings')
</script>
