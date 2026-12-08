<template>
  <div class="flex flex-col flex-1 min-w-0 h-full">
    <MTab v-model:activeKey="currentTab">
      <MTabPane key="system" :tab="tc('system')" />
      <MTabPane key="custom" :tab="tc('custom')" />
    </MTab>
    <div class="flex flex-col flex-1 min-h-0 min-w-0">
      <FlotoFixedView v-if="currentTab === 'system'">
        <AppConfigurationList />
      </FlotoFixedView>
      <FlotoFixedView v-if="currentTab === 'custom'">
        <AppIntegrationList />
      </FlotoFixedView>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'AppIntegrationContainer' })

import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AppConfigurationList from './app-configuration-list.vue'
import AppIntegrationList from './app-integration-list.vue'

const { tc } = useI18n()

const currentTab = ref('system')
</script>
