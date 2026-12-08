<template>
  <MPopover
    ref="popoverRef"
    placement="bottomRight"
    destroy-tooltip-on-hide
    :overlay-style="{ width: '300px' }"
    overlay-class-name="form-overlay"
    v-model:open="isOpen"
    @hide="handleHide"
  >
    <template #trigger>
      <slot name="trigger">
        <div id="action-menu-child">
          <MIcon name="sync" class="action-menu-icon" />
          <span class="ml-1 action-menu-text">
            {{ t('auto_refresh_interval') }}
          </span>
        </div>
      </slot>
    </template>
    <template #content>
      <div class="p-0">
        <FlotoForm ref="formRef" @submit="handleFormSubmit">
          <FlotoFormItem
            id="auto-refresh-interval-dropdown"
            :label="`${t('auto_refresh_interval')}`"
          >
            <FlotoDropdownPicker
              v-model="intervalTime"
              as-input
              :options="intervalOptions"
              :allow-clear="false"
            />
          </FlotoFormItem>
          <template #submit>
            <div class="text-right">
              <MButton id="update-btn" type="submit">
                {{ t('update') }}
              </MButton>
            </div>
          </template>
        </FlotoForm>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'

// Component name
defineOptions({
  name: 'AutoRefreshIntervalActionMenu',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['trigger'])

// Composables
const { t } = useI18n()
const { autoRefreshIntervalTime } = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()

// Template refs
const popoverRef = ref(null)
const formRef = ref(null)

// Reactive data
const isOpen = ref(false)
const intervalTime = ref(undefined)

// Computed properties
const intervalOptions = computed(() => [
  { text: t('none'), key: 0 },
  { text: `5 ${t('minutes', 2)}`, key: 5 },
  { text: `10 ${t('minutes', 2)}`, key: 10 },
  { text: `20 ${t('minutes', 2)}`, key: 20 },
  { text: `25 ${t('minutes', 2)}`, key: 25 },
  { text: `30 ${t('minutes', 2)}`, key: 30 },
])

// Watchers
watch(
  () => autoRefreshIntervalTime.value(props.moduleName),
  (newValue) => {
    intervalTime.value = newValue
  },
  { immediate: true }
)

// Methods
async function handleFormSubmit() {
  try {
    await updateModulePreference({
      moduleName: props.moduleName,
      autoRefreshIntervalTime: intervalTime.value,
    })
    handleHide()
    emit('trigger')
  } catch (error) {
    console.error('Failed to update auto-refresh preference:', error)
  }
}

function handleHide() {
  isOpen.value = false
  intervalTime.value = autoRefreshIntervalTime.value(props.moduleName)
}

// Expose methods for external access
defineExpose({
  hide: handleHide,
})
</script>
