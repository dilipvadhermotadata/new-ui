<template>
  <a @click="trigger">
    <slot>
      <MButton id="settings-btn" class="mr-2" variant="default">
        {{ t('poller_build') }}
      </MButton>
    </slot>
    <FlotoDrawer
      ref="drawer"
      width="60%"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @hide="cancelAction"
    >
      <template v-slot:title> {{ t('poller_build') }} </template>
      <MTab v-model:activeKey="currentTab">
        <MTabPane key="build" :tab="t('build_configuration')"> </MTabPane>
        <MTabPane key="history" :tab="tc('history')"> </MTabPane>
      </MTab>
      <PollerBuildTab
        v-if="currentTab === 'build'"
        ref="buildTab"
        @upload-error="uploadDoneError"
      />
      <PollerHistoryTab v-if="currentTab === 'history'" ref="historyTab" />
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { errorToast } from '@ui'
import PollerBuildTab from './poller-build-tab.vue'
import PollerHistoryTab from './poller-history-tab.vue'

defineOptions({ name: 'PollerBuild' })

const { t, tc } = useI18n()

const drawer = ref(null)
const buildTab = ref(null)
const historyTab = ref(null)
const currentTab = ref('build')
const isDrawerOpen = ref(false)

const trigger = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

const uploadDoneError = (data, errorMessage) => {
  errorToast(errorMessage)
}

const cancelAction = () => {
  isDrawerOpen.value = false
}
</script>
