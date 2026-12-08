<template>
  <FlotoFixedView :gutter="0">
    <FlotoPageHeader
      class="px-4 chat-page-header"
      :back-link="backRoute"
      :title="t('ai_bot_name', { name: chatFlowData?.name || '' })"
    >
      <template v-slot:after-title>
        <ChatFlowPreview />
      </template>
    </FlotoPageHeader>
    <CanvasProvider :flow-id="route.params.id">
      <MRow :gutter="0" class="flex-grow h-full bg-neutral-lightest">
        <MCol :xxl="2" :xl="3" class="h-full control-panne">
          <FlotoScrollView class="h-full">
            <FlowControls :excluded="excludedControls" />
          </FlotoScrollView>
        </MCol>
        <MCol :xxl="10" :xl="9">
          <CanvasLayout />
        </MCol>
        <EditBrain :chat-flow-data="chatFlowData" />
      </MRow>
    </CanvasProvider>
  </FlotoFixedView>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import FlowControls from './controls.vue'
import CanvasLayout from './components/canvas-layout.vue'
import CanvasProvider from './components/canvas-provider.vue'
import EditBrain from './components/edit-brain.vue'
import ChatFlowPreview from './components/preview/chat-flow-preview.vue'

defineOptions({ name: 'FlowBuilder' })

const props = defineProps({
  chatFlowData: { type: Object, required: true },
})

const excludedControls = []

const route = useRoute()
const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const backRoute = computed(() => getModuleRoute('it-infrastructure', 'ai-bot'))
</script>
