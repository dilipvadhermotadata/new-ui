<template>
  <FlotoContentLoader :loading="loading">
    <FlotoPageHeader use-divider class="sticky top-0 z-10 bg-[var(--page-background-color)]">
      <!-- <div class="text-neutral-darker">
        {{ tc('governance_general_description') }}
      </div> -->
      <template #after-title>
        <div class="pr-2">
          <MButton
            type="primary"
            :loading="aiAgentSettingsRef?.loading"
            :disabled="aiAgentSettingsRef?.loading"
            @click="aiAgentSettingsRef?.handleUpdateSettings"
          >
            {{ tc('update') }}
          </MButton>
        </div>
      </template>
    </FlotoPageHeader>
    <AiAgentSettings v-if="!loading" ref="aiAgentSettingsRef" />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AiAgentSettings from './ai-agent-settings.vue'

defineOptions({
  name: 'GovernanceGeneralTab',
})

// Composables
const { tc } = useI18n()

// Reactive data
const loading = ref(true)
const aiAgentSettingsRef = ref(null)

// Feature states (can be connected to a store later)
const featureStates = ref({
  dataPrivacy: { enabled: false, loading: false },
  complianceMonitoring: { enabled: false, loading: false },
  auditTrail: { enabled: false, loading: false },
  accessControl: { enabled: false, loading: false },
  contentModeration: { enabled: false, loading: false },
  usagePolicy: { enabled: false, loading: false },
})

// Methods
const loadGovernanceConfig = async () => {
  try {
    // TODO: Fetch governance config from API when available
    await new Promise((resolve) => setTimeout(resolve, 500))
  } catch {
    // silently ignore
  } finally {
    loading.value = false
  }
}

// Lifecycle
onMounted(() => {
  loadGovernanceConfig()
})
</script>
