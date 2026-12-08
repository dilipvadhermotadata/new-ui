<template>
  <div v-if="shouldDropdownRender" class="box header-btn-hide-text">
    <FlotoDropdownPicker
      ref="dropdownRef"
      id="create-new-btn"
      :options="createOptions"
      placement="bottomRight"
      avoid-keyboard-navigation
      @change="handleChange"
    >
      <template #trigger>
        <div @click.prevent.stop="emit('click')">
          <div
            ref="buttonRef"
            class="create-button rounded"
            role="button"
            tabindex="0"
            @keydown="handleKeyDown"
          >
            <MIcon name="plus" size="lg" />
          </div>
        </div>
      </template>
      <template v-if="createOptions.length" #menu-item="{ item, selectItem }">
        <FlotoAnchorLink
          :id="item.key"
          @click="
            () => {
              selectItem(item)
              handleItemClick(item)
            }
          "
        >
          <div class="flex items-center">
            <div class="mx-2 flex items-center">
              <MIcon :name="item.icon || 'question'" size="lg" />
            </div>
            <div>
              {{ item.name }}
            </div>
          </div>
        </FlotoAnchorLink>
      </template>
    </FlotoDropdownPicker>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { keyEvents } from '@utils/keyevents'
import constants from '@/constants'

// Import Pinia stores
import { useAuthStore } from '@state/auth/authStore'
import { useLicenseStore } from '@state/license/licenseStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useSupportPortalConfigStore } from '@state/support-portal-config/supportPortalConfigStore'
import { useModulesStore } from '@state/modulesStore'
defineOptions({
  name: 'CreateDropdown',
})

// Props
const props = defineProps({
  portalMode: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['click'])

// Router and i18n
const router = useRouter()
const { t } = useI18n()

// Stores
const authStore = useAuthStore()
const licenseStore = useLicenseStore()
const preferenceStore = usePreferenceStore()
const supportPortalConfigStore = useSupportPortalConfigStore()
const modulesStore = useModulesStore()

// Refs
const buttonRef = ref(null)
const dropdownRef = ref(null)

// Computed properties from stores
const loggedIn = computed(() => authStore.loggedIn)
const availableModulesInLicense = computed(() => licenseStore.availableModules)
const myAllowedModules = computed(() => preferenceStore.myAllowedModules)
const allowRequesterToCreateIncidents = computed(
  () => supportPortalConfigStore.allowRequesterToCreateIncidents
)
const allowRequesterToAccessServiceRequest = computed(
  () => supportPortalConfigStore.allowRequesterToAccessServiceRequest
)
const hasProjectRequesterLicense = computed(() => licenseStore.hasProjectRequesterLicense)

// Computed properties
const isAllowedCreateIncident = computed(() => {
  if (!allowRequesterToCreateIncidents.value && props.portalMode) {
    return false
  }
  return true
})

const options = computed(() => {
  const availableModules = modulesStore.availableModules.map((mod) => mod.getName())

  const baseOptions = [
    ...(isAllowedCreateIncident.value
      ? [
          {
            key: 'request',
            icon: 'ticket-alt',
            name: `${t('create_incident')}`,
            moduleKey: constants.REQUEST,
            route: modulesStore.getModuleRoute('ticket', 'create', {
              params: { ticketType: constants.REQUEST },
            }),
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(constants.REQUEST) >= 0,
          },
        ]
      : []),
    {
      key: 'service_request',
      icon: 'request-service',
      name: `${t('request_service')}`,
      route: modulesStore.getModuleRoute('service-catalog', 'request'),
      moduleKey: constants.REQUEST,
      isModuleAvailable: (allAvailableModule) =>
        allAvailableModule.indexOf(constants.SERVICE_CATALOG) >= 0,
    },
    {
      key: 'problem',
      icon: 'problem',
      name: `${t('create_problem')}`,
      moduleKey: constants.PROBLEM,
      route: modulesStore.getModuleRoute('ticket', 'create', {
        params: { ticketType: constants.PROBLEM },
      }),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.PROBLEM) >= 0,
    },
    {
      key: 'change',
      icon: 'change',
      name: `${t('create_change')}`,
      route: modulesStore.getModuleRoute('ticket', 'create', {
        params: { ticketType: constants.CHANGE },
      }),
      moduleKey: constants.CHANGE,
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.CHANGE) >= 0,
    },
    {
      key: 'release',
      icon: 'box-full',
      name: `${t('create_release')}`,
      route: modulesStore.getModuleRoute('ticket', 'create', {
        params: { ticketType: constants.RELEASE },
      }),
      moduleKey: constants.RELEASE,
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.RELEASE) >= 0,
    },
    {
      key: 'asset',
      icon: 'laptop',
      name: `${t('add_asset')}`,
      route: modulesStore.getModuleRoute('asset', 'create'),
      moduleKey: constants.ASSET,
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.ASSET) >= 0,
    },
    {
      key: 'ci',
      icon: 'ci',
      name: `${t('add_ci')}`,
      route: modulesStore.getModuleRoute('cmdb', 'create', {
        params: { ciType: constants.CMDB },
      }),
      moduleKey: constants.CMDB,
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.CMDB) >= 0,
    },
    {
      key: 'purchase',
      icon: 'shopping-cart',
      name: `${t('create_purchase_order')}`,
      route: modulesStore.getModuleRoute('purchase', 'create'),
      moduleKey: constants.PURCHASE,
      isModuleAvailable: (allAvailableModule) =>
        allAvailableModule.indexOf(constants.PURCHASE) >= 0,
    },
    {
      key: 'project',
      icon: 'project-diagram',
      name: `${t('create_project')}`,
      route: modulesStore.getModuleRoute('project', 'create'),
      moduleKey: constants.PROJECT,
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.PROJECT) >= 0,
    },
    {
      key: 'contract',
      icon: 'handshake',
      name: `${t('create_contract')}`,
      route: modulesStore.getModuleRoute('contract', 'create'),
      moduleKey: constants.CONTRACT,
      isModuleAvailable: (allAvailableModule) =>
        allAvailableModule.indexOf(constants.CONTRACT) >= 0,
    },
  ]

  if (props.portalMode) {
    // update menu if the menu is for portal
    return baseOptions
      .filter((o) => {
        // Show project if user has project requester license
        if (o.key === 'project') {
          return hasProjectRequesterLicense.value
        }
        // Show other portal options
        return ['request', 'service_request'].indexOf(o.key) >= 0
      })
      .map((i) => ({
        ...i,
        route: modulesStore.getModuleRoute(
          'support-portal',
          i.key === 'service_request'
            ? 'service-list'
            : i.key === 'project'
              ? 'create-project'
              : 'create-request'
        ),
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(
            i.key === 'project'
              ? constants.PROJECT
              : i.key === 'service_request'
                ? allowRequesterToAccessServiceRequest.value
                  ? constants.SERVICE_CATALOG
                  : null
                : constants.REQUEST
          ) >= 0,
        moduleKey: i.key !== constants.PROJECT ? null : i.moduleKey,
      }))
  }
  return baseOptions
})

const createOptions = computed(() => {
  return options.value
    .filter((o) => {
      if (o.isModuleAvailable) {
        return o.isModuleAvailable(availableModulesInLicense.value)
      }
      return true
    })
    .filter((m) => {
      if (m.moduleKey) {
        return myAllowedModules.value.indexOf(m.moduleKey) >= 0
      }
      return true
    })
})

const shouldDropdownRender = computed(() => {
  if (!createOptions.value.length) {
    return false
  }
  return props.portalMode ? loggedIn.value : true
})

// Methods
const handleKeyDown = ($event) => {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef.value) {
        buttonRef.value.click()
      }
    }
  }
}

const handleChange = (v) => {
  const item = createOptions.value.find((o) => o.key === v)
  if (item && item.route) {
    router.push(item.route)
  }
}

const handleItemClick = (item) => {
  if (item && item.route) {
    // Ensure dropdown is closed before navigation
    if (dropdownRef.value) {
      dropdownRef.value.hide()
    }
    // Small delay to ensure dropdown closes properly
    setTimeout(() => {
      router.push(item.route)
    }, 50)
  }
}
</script>

<style lang="less" scoped>
.create-button {
  border-radius: 4px;

  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 12px;
  color: var(--primary-button-text);
  cursor: pointer;
  background: var(--primary);
  border-color: var(--primary);
  transition: all 0.3s cubic-bezier(0.645, 0.045, 0.355, 1);

  &:focus-visible {
    outline: 1px solid var(--primary);
    outline-offset: 2px;
  }

  &:hover {
    color: var(--primary-button-hover-text);
    background: var(--primary-button-hover-bg);
    border-color: var(--primary-button-hover-bg);
  }
}
</style>
