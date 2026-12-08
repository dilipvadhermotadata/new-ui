<template>
  <FlotoDrawer :open="isOpen" width="40%" @hide="isOpen = false">
    <template #trigger>
      <MTooltip placement="left">
        <template #trigger>
          <FlotoAnchorLink class="text-neutral admin-page-link" @click="handleOpenDrawer">
            <MIcon class="text-light" name="cog" size="md" />
          </FlotoAnchorLink>
        </template>
        {{ t('preference_settings') }}
      </MTooltip>
    </template>
    <template #title>
      {{ t('preference_settings') }}
    </template>
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow>
          <MCol>
            <div class="text-neutral">
              <span class="mr-2">
                {{ t('show_on_screen_notification') }}
              </span>
              <MSwitch
                size="small"
                :checked="showUiNotification"
                @change="handleToggleNotifications"
              />
            </div>
          </MCol>
        </MRow>
        <MRow class="mb-4 mt-4" :gutter="0">
          <MCol v-for="moduleName in columnGroups" :key="moduleName" :size="12" class="mb-4">
            <h4 class="text-primary">{{ t(moduleName) }}</h4>
            <MDivider class="my-2" />
            <MRow v-for="(notification, index) in allNotifications[moduleName]" :key="index">
              <MCol class="mb-1">
                <MCheckbox
                  :checked="availableNotification.indexOf(notification.webNotificationType) >= 0"
                  @change="changeSelectedColumn($event, notification)"
                >
                  {{ notification.name }}
                </MCheckbox>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <template #actions="{ hide }">
      <MButton class="mr-2" @click="handleSubmit">
        {{ t('update') }}
      </MButton>
      <MButton variant="default" @click="hide">
        {{ t('close') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

// Import Pinia stores
import { useAuthStore } from '@state/auth/authStore'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceStore } from '@state/preference/preferenceStore'

// Import API
import { getSupportedNotificationsApi } from './notification-support-api'

defineOptions({
  name: 'NotificationSetting',
})

// i18n
const { t } = useI18n()

// Stores
const authStore = useAuthStore()
const { availableModules } = useLicenseComputed()
const preferenceStore = usePreferenceStore()

// Reactive data
const isOpen = ref(false)
const allNotifications = ref({})
const availableNotification = ref([])

// Computed properties from stores
const loggedIn = computed(() => authStore.loggedIn)
const user = computed(() => authStore.user)
const isPortalLogin = computed(() => authStore.isPortalLogin)
const webNotificationPrefs = computed(() => preferenceStore.webNotificationPrefs)
const showUiNotification = computed(() => preferenceStore.showUiNotification)

// Computed properties
const columnGroups = computed(() => {
  if (isPortalLogin.value) {
    return Object.keys(allNotifications.value).filter((n) => n === 'support_portal')
  } else {
    return Object.keys(allNotifications.value).filter((n) => n !== 'support_portal')
  }
})

const hasRequestModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(constants.REQUEST) >= 0
})

const hasProblemModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(constants.PROBLEM) >= 0
})

const hasChangeModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(constants.CHANGE) >= 0
})

const hasReleaseModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(constants.RELEASE) >= 0
})

const hasAssetModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(constants.ASSET) >= 0
})

// Methods
const handleOpenDrawer = () => {
  isOpen.value = true
  getSupportedNotifications()
}

const getSupportedNotifications = () => {
  return getSupportedNotificationsApi().then((data) => {
    allNotifications.value = data
  })
}

const changeSelectedColumn = (isSelected, item) => {
  if (isSelected) {
    availableNotification.value = [...availableNotification.value, item.webNotificationType]
  } else {
    availableNotification.value = availableNotification.value.filter(
      (n) => n !== item.webNotificationType
    )
  }
}

const handleSubmit = () => {
  preferenceStore
    .updatePreference({
      webNotificationPrefs: availableNotification.value,
    })
    .then(() => {
      isOpen.value = false
    })
}

const handleToggleNotifications = () => {
  preferenceStore.updatePreference({
    showUiNotification: !showUiNotification.value,
  })
}

// Lifecycle
onMounted(() => {
  availableNotification.value = webNotificationPrefs.value
})
</script>
