<template>
  <FlotoDrawer :open="open" width="60%" class="flex" @hide="handleCancel">
    <template #title>
      <div class="flex flex-col">
        {{ t('add_pii') }}
        <span class="text-sm font-normal text-neutral-light">
          {{ t('add_pii_desc') }}
        </span>
      </div>
    </template>
    <template #trigger>
      <span />
    </template>

    <FlotoForm ref="formRef" class="flex flex-1 flex-col h-full overflow-hidden">
      <template #submit>
        <span />
      </template>
      <!-- Tabs -->
      <MTab v-model:activeKey="activeTab" class="mb-4">
        <MTabPane key="predefined">
          <template #tab>
            {{ t('predefined') || 'Predefined' }}
          </template>
          <PredefinedPiiTab
            :model-value="predefinedEntities"
            :module-name="moduleName"
            :disabled="disabled"
            @update:model-value="handlePredefinedUpdate"
          />
        </MTabPane>
        <MTabPane key="advance">
          <template #tab>
            {{ t('advance') || 'Advance' }}
          </template>
          <AdvancePiiTab
            :model-value="advanceEntities"
            :disabled="disabled"
            @update:model-value="handleAdvanceUpdate"
          />
        </MTabPane>
      </MTab>
    </FlotoForm>

    <template #actions="{ hide }">
      <div class="flex items-center justify-end w-full">
        <MButton
          variant="default"
          class="mr-2"
          @click="
            () => {
              handleCancel()
              hide()
            }
          "
        >
          {{ t('cancel') }}
        </MButton>
        <MButton
          v-if="!disabled"
          type="primary"
          @click="
            () => {
              handleSave(hide)
            }
          "
        >
          {{ t('save') }}
        </MButton>
      </div>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, watch, computed } from 'vue'
import { useModulesStore } from '@/state/modulesStore'
import PredefinedPiiTab from './predefined-pii-tab.vue'
import AdvancePiiTab from './advance-pii-tab.vue'

defineOptions({ name: 'AddPiiDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  modelValue: {
    type: Array,
    default: () => [],
  },
  moduleName: {
    type: String,
    default: null, // Will use current module if not provided
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const { t } = useI18n()
const modulesStore = useModulesStore()

const emit = defineEmits(['update:open', 'update:modelValue', 'save', 'cancel'])

const activeTab = ref('predefined')
const formRef = ref(null)

// Separate arrays for predefined and advance entities
const predefinedEntities = ref([])
const advanceEntities = ref([])

// Get module name - use prop if provided, otherwise get from store
const moduleName = computed(() => {
  return props.moduleName || modulesStore.currentModule?.getName() || 'ai-management'
})

// Combined entities array for piiconfig
const combinedEntities = computed(() => {
  return [...predefinedEntities.value, ...advanceEntities.value]
})

// Initialize from modelValue when drawer opens
watch(
  () => props.open,
  (newValue) => {
    if (newValue) {
      // Deep copy existing selections from modelValue and separate by type
      const existing = JSON.parse(JSON.stringify(props.modelValue || []))

      // Separate entities by type
      predefinedEntities.value = existing.filter((item) => item.type === 'predefined' || !item.type)
      // Handle both "advance" and "advanced" for compatibility
      advanceEntities.value = existing.filter(
        (item) => item.type === 'advanced' || item.type === 'advance'
      )
    }
  },
  { immediate: true }
)

function handlePredefinedUpdate(value) {
  // Store the updated predefined selections
  predefinedEntities.value = value
}

function handleAdvanceUpdate(value) {
  // Store the updated advance patterns
  advanceEntities.value = value
}

async function handleSave(hideAction) {
  try {
    if (formRef.value) {
      await formRef.value.validate()
    }
  } catch {
    return
  }
  // Combine both arrays and emit
  const entities = combinedEntities.value
  emit('save', entities)
  emit('update:modelValue', entities)
  emit('update:open', false)
  if (hideAction) {
    hideAction()
  }
}

function handleCancel() {
  emit('cancel')
  emit('update:open', false)
}
</script>

<style scoped>
.section-icon-button {
  position: relative;
  width: 30px;
  height: 30px;
}
</style>
