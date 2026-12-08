<template>
  <FlotoDrawer :open="open" width="600px" @hide="handleHide">
    <template #title>
      <h5 class="mb-0">{{ t('version_history') }}</h5>
    </template>

    <div class="px-4 py-2 min-h-[320px]">
      <div
        v-if="loading"
        class="flex flex-col gap-2 items-center justify-center h-full text-neutral-base"
      >
        <span class="text-md font-medium">{{ t('loading') }}...</span>
      </div>

      <FlotoNoData
        v-else-if="!hasUuid || !versions.length"
        class="flex flex-col gap-2 items-center justify-center h-full text-center text-neutral-base"
      >
        <template #message>
          {{ t('no_data') }}
        </template>
      </FlotoNoData>

      <div v-else class="pb-4 relative !flex flex-col gap-0">
        <!-- Timeline line - spans entire list -->
        <div
          class="absolute left-4 top-[50px] bottom-[62px] w-0.5 bg-neutral-lighter z-0 pointer-events-none"
        />

        <div
          v-for="(version, index) in versions"
          :key="version.id || index"
          class="relative flex items-center py-6 pl-14 rounded-lg mb-0 z-[1] first:pt-0 last:pb-0 first:before:content-[''] first:before:absolute first:before:left-[23px] first:before:top-0 first:before:w-1 first:before:h-3 first:before:bg-white dark:first:before:bg-neutral-900 first:before:z-[3] last:after:content-[''] last:after:absolute last:after:left-[23px] last:after:bottom-0 last:after:w-1 last:after:h-3 last:after:z-[3]"
        >
          <!-- Version content -->
          <div
            class="flex items-center version-item-hover gap-4 w-full relative hover:bg-neutral-lightest-faded"
          >
            <!-- Version number badge -->
            <div
              class="absolute -left-8 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center min-w-[48px] h-6 px-2.5 bg-neutral-lighter rounded-md text-xs font-medium flex-shrink-0 z-[2] box-border"
            >
              {{ version.version }}
            </div>

            <!-- Version details -->
            <div class="flex-1 flex flex-col gap-1.5 min-w-0 pl-2.5">
              <div class="flex flex-row items-start justify-between">
                <!-- <span class="font-semibold text-base">
                    {{ tc('version') }} {{ version.version }}</span
                  > -->
                <MTag
                  class="cursor-default"
                  :closable="false"
                  :class="{
                    'text-success bg-success-lighter': version.versionStatus === 'published',
                    'text-neutral-base bg-neutral-lighter': version.versionStatus === 'draft',
                  }"
                >
                  {{ tc(version.versionStatus) }}
                </MTag>
              </div>
              <p class="text-md">
                {{ datetime(version.updatedTime) }}
              </p>
              <div class="flex items-center gap-2">
                <FlotoUserDrawer
                  v-if="version.userId"
                  show-avatar
                  :user-id="version.userId"
                  :size="20"
                  class="flex-shrink-0"
                />
              </div>
            </div>

            <!-- Action buttons -->
            <div class="!flex items-center gap-2">
              <MButton
                variant="default"
                class="!flex items-center text-primary"
                :loading="viewingVersion === version.version"
                :disabled="restoringVersion === version.version"
                @click="handleView(version)"
              >
                <MIcon name="eye" size="md" />
                <span>{{ t('view') }}</span>
              </MButton>
              <MButton
                variant="default"
                class="!flex items-center text-primary"
                :loading="restoringVersion === version.version"
                :disabled="viewingVersion === version.version"
                @click="handleRestore(version)"
              >
                <MIcon name="undo-alt" />
                <span>{{ t('restore') }}</span>
              </MButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'
import {
  getAiAgentVersionHistoryApi,
  getAiAgentVersionViewApi,
  restoreAiAgentVersionApi,
} from '../ai-management-api'
import { useNotifications } from '@/composables/useNotifications'

defineOptions({
  name: 'VersionHistoryDrawer',
})

const props = defineProps({
  moduleName: {
    type: String,
    default: 'ai-agent',
  },
  open: {
    type: Boolean,
    default: false,
  },
  agentUuid: {
    type: String,
    default: '',
  },
  formData: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:open', 'view', 'restore', 'update:formData'])

const { t, tc } = useI18n()
const { errorNotification } = useNotifications()

const versions = ref([])
const loading = ref(false)
const hasUuid = computed(() => !!props.agentUuid)
const restoringVersion = ref(null)
const viewingVersion = ref(null)

const formatDateTime = (timestamp) => {
  return datetime(timestamp)
}

const fetchVersionHistory = async () => {
  if (!props.agentUuid) {
    versions.value = []
    return
  }

  loading.value = true

  try {
    const { items } = await getAiAgentVersionHistoryApi(props.moduleName, props.agentUuid)
    versions.value = items || []
  } catch (error) {
    console.error('Failed to load agent version history', error)
    versions.value = []
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.open, props.agentUuid],
  ([isOpen]) => {
    if (isOpen) {
      fetchVersionHistory()
    }
  }
)

// Methods
const handleHide = () => {
  emit('update:open', false)
}

const handleView = async (version) => {
  if (!props.agentUuid || !version?.version) {
    errorNotification({
      message: t('error') || 'Error',
      description: t('invalid_version_data'),
    })
    return
  }

  viewingVersion.value = version.version

  try {
    const versionData = await getAiAgentVersionViewApi(
      props.moduleName,
      props.agentUuid,
      version.version
    )

    // Fields to exclude from update (General Section fields)
    const excludedFields = [
      'name',
      'avatar',
      'description',
      'tags',
      'modelProviderId',
      'accessLevel',
      'groupIds',
      'userIds',
      'iconAttachment',
    ]

    // Update only fields that match formData keys, excluding general section fields
    if (props.formData && typeof props.formData === 'object') {
      const updatedFormData = { ...props.formData }
      const formDataKeys = Object.keys(props.formData)

      formDataKeys.forEach((key) => {
        // Skip excluded fields (general section)
        if (excludedFields.includes(key)) {
          return
        }

        if (key in versionData) {
          updatedFormData[key] = versionData[key]
        } else {
          // Set to empty/default value based on current field type
          const currentValue = props.formData[key]
          if (Array.isArray(currentValue)) {
            updatedFormData[key] = []
          } else if (typeof currentValue === 'number') {
            updatedFormData[key] = undefined
          } else if (typeof currentValue === 'boolean') {
            updatedFormData[key] = false
          } else if (typeof currentValue === 'string') {
            updatedFormData[key] = ''
          } else {
            updatedFormData[key] = null
          }
        }
      })

      // Emit the updated formData
      emit('update:formData', updatedFormData)
    }

    emit('view', { version, data: versionData })
    handleHide()
  } catch (error) {
    console.error('Failed to view version:', error)
    errorNotification({
      message: t('error') || 'Error',
      description: t('failed_to_load_version'),
    })
  } finally {
    viewingVersion.value = null
  }
}

const handleRestore = async (version) => {
  if (!props.agentUuid || !version?.version) {
    errorNotification({
      message: t('error') || 'Error',
      description: t('invalid_version_data'),
    })
    return
  }

  restoringVersion.value = version.version

  try {
    await restoreAiAgentVersionApi(props.moduleName, props.agentUuid, version.version)
    await fetchVersionHistory()
    emit('restore', version)
    handleHide()
  } catch (error) {
    console.error('Failed to restore version:', error)
    errorNotification({
      message: t('error') || 'Error',
      description: t('failed_to_restore_version'),
    })
  } finally {
    restoringVersion.value = null
  }
}
</script>

<style scoped lang="less">
.version-item-hover {
  transition: background-color 0.2s ease;
  padding: 8px;
  margin: -8px;
  border-radius: 8px;

  &:hover {
    background-color: var(--neutral-lightest-faded);
  }
}
</style>
