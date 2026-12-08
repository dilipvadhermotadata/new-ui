<template>
  <MPopover
    v-if="user"
    v-model:open="isPopoverOpen"
    :destroy-tooltip-on-hide="false"
    trigger="click"
    placement="bottomRight"
    overlay-class-name="picker-overlay user-dropdown-popover"
    @show="handleShow"
    @hide="handleHide"
  >
    <template #trigger>
      <a href="javascript:;">
        <FlotoUserAvatar size="20" class="cursor-pointer" :avatar="user.avatar" />
      </a>
    </template>
    <template #content>
      <MRow :gutter="0">
        <MCol class="w-56 items-center p-1">
          <MRow class="mx-4">
            <MCol class="user-info">
              <FlotoUserAvatar
                :size="35"
                class="!rounded-full cursor-pointer"
                :avatar="user.avatar"
              />
              <div class="text-ellipsis flex flex-col">
                <span class="text-ellipsis user-name">
                  {{ user.name }}
                </span>
                <span class="text-ellipsis user-email text-xs">
                  <MTooltip placement="topLeft">
                    <template #trigger>
                      {{ user.email || user.userLogOnName }}
                    </template>
                    {{ user.email || user.userLogOnName }}
                  </MTooltip>
                </span>
              </div>
            </MCol>
          </MRow>
          <MDivider class="!my-2" />
          <UserProfile v-if="!isCxoTechnician()" :tabindex="1" class="mb-1" @trigger="hide">
            <template #trigger="{ open }">
              <div ref="editProfileRef" class="user-dropdown-action-item">
                <FlotoAnchorLink @click="open">
                  <MIcon name="user" />
                  {{ t('my_profile') }}
                </FlotoAnchorLink>
              </div>
            </template>
          </UserProfile>
          <div v-if="!isPortalLogin && user.superAdminRole" class="user-dropdown-action-item">
            <FlotoLink :to="modulesStore.getModuleRoute('product-setup')">
              <div @click="hide">
                <MIcon name="book-open" />
                {{ t('product_guide') }}
              </div>
            </FlotoLink>
          </div>
          <MDivider class="!my-2" />
          <div
            v-if="user.userType === 'technician' && !mspPortal"
            class="user-dropdown-action-item"
          >
            <FlotoAnchorLink @click="handlePortalChange">
              <MIcon :name="isInsidePortal ? 'technician-portal' : 'support-portal'" size="lg" />
              {{ t('view') }}
              {{ isInsidePortal ? technicianPortalTitle : customerPortalTitle }}
            </FlotoAnchorLink>
          </div>
          <MDivider class="!my-2" />
          <div class="">
            <MRadioGroup
              id="modeRadioGroup"
              class="!flex !justify-center !w-fit !mx-auto"
              v-model="mode"
              as-button
              :options="themeCodeOptions"
            >
              <template #option="{ option }">
                <div style="column-gap: 4px" class="flex items-center">
                  <MIcon
                    size="lg"
                    :name="option.value === 'light_theme' ? 'light-mode' : 'dark-mode'"
                  />
                  {{ option.text }}
                </div>
              </template>
            </MRadioGroup>
          </div>
          <MDivider class="!my-2" />
          <div class="user-dropdown-action-item sign-out">
            <FlotoAnchorLink @click="performLogout">
              <MIcon name="sign-out-alt" />
              {{ t('logout') }}
            </FlotoAnchorLink>
          </div>
        </MCol>
      </MRow>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Bus from '@utils/emitter'
import { isCxoTechnician } from '@utils/auth'
import { generateId } from '@utils/id'
import { useAuthStore } from '@state/auth/authStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useMspConfigStore } from '@state/msp-config/mspConfigStore'
import { useLicenseStore } from '@state/license/licenseStore'
import { useModulesStore } from '@state/modulesStore'

// Import UserProfile component
import UserProfile from './user-profile.vue'

defineOptions({
  name: 'UserDropdown',
})

// Props
const props = defineProps({
  portalMode: { type: Boolean, default: false },
  customerPortalTitle: { type: String, default: 'support_portal' },
  technicianPortalTitle: { type: String, default: 'technician_portal' },
})

// Emits
const emit = defineEmits(['change'])

// Composables
const { t } = useI18n()
const router = useRouter()

// Stores
const authStore = useAuthStore()
const preferenceStore = usePreferenceStore()
const mspConfigStore = useMspConfigStore()
const licenseStore = useLicenseStore()
const modulesStore = useModulesStore()

// Inject popup context - match Vue 2 default structure
const popupContext = inject('popupContext', {
  popupManagerData: [],
})

// Reactive data
const editProfileRef = ref(null)
const guid = ref(generateId())
const isPopoverOpen = ref(false)

// Theme options
const themeCodeOptions = ref([
  { text: t('light'), value: 'light_theme' },
  { text: t('dark'), value: 'dark_theme' },
])

// Computed properties
const user = computed(() => authStore.user)
const theme = computed(() => preferenceStore.theme)
const isPortalLogin = computed(() => authStore.isPortalLogin)
const mspPortal = computed(() => mspConfigStore.mspPortal)

const mode = computed({
  get() {
    return theme.value
  },
  set(value) {
    preferenceStore.updatePreference({ theme: value })
  },
})

const isInsidePortal = computed(() => {
  // Match Vue 2 logic - use isPortalLogin state
  return isPortalLogin.value
  // Alternative check based on route path (commented out like in Vue 2)
  // return router.currentRoute.value.path.indexOf('support-portal') >= 0
})

// Methods
const handleHide = () => {
  isPopoverOpen.value = false

  const popoverRefKey = `popover-${guid.value}`
  const popupManagerData =
    popupContext?.popupManagerData?.value || popupContext?.popupManagerData || []

  if (Array.isArray(popupManagerData) && popupManagerData.length) {
    const index = popupManagerData.findIndex((item) => Object.keys(item)[0] === popoverRefKey)

    if (index !== -1) {
      // Use splice to remove the element at the found index
      popupManagerData.splice(index, 1)

      // Update the ref if it exists
      if (popupContext?.popupManagerData?.value !== undefined) {
        popupContext.popupManagerData.value = [...popupManagerData]
      }
    }
  }
}

const handleShow = () => {
  isPopoverOpen.value = true
  setTimeout(() => {
    const popupManagerData =
      popupContext?.popupManagerData?.value || popupContext?.popupManagerData || []

    const keyExists = () => {
      return popupManagerData.some((item) => Object.hasOwn(item, `popover-${guid.value}`))
    }

    if (popupContext && popupContext.popupManagerData && !keyExists()) {
      const dynamicKey = `popover-${guid.value}`

      const callableObject = function () {
        handleHide()
      }

      callableObject.refData = editProfileRef.value

      if (Array.isArray(popupContext.popupManagerData)) {
        popupContext.popupManagerData.push({ [dynamicKey]: callableObject })
      } else if (popupContext.popupManagerData?.value !== undefined) {
        popupContext.popupManagerData.value = [
          ...(popupContext.popupManagerData.value || []),
          { [dynamicKey]: callableObject },
        ]
      }
    }
  }, 200)
}

const hide = () => {
  handleHide()
}

const performLogout = () => {
  const currentUser = user.value
  authStore.logout()
  Bus.emit('auth:logout', currentUser)
  if (router.currentRoute.value.name !== 'support-portal') {
    // Use router.replace with the module route
    router.replace(modulesStore.getModuleRoute('support-portal'))
  }
}

const handlePortalChange = () => {
  // Close and reset AI chat before switching portals
  Bus.emit('portal:switch')
  // Navigate to the appropriate portal - matches Vue 2 logic
  router.push(modulesStore.getModuleRoute(isInsidePortal.value ? 'dashboard' : 'support-portal'))
}
</script>

<style lang="less">
.headerUserMenu {
  .@{ant-prefix}-popover-content {
    margin-top: 14px;
  }
  .@{ant-prefix}-popover-arrow {
    top: 20px !important;
  }
  .@{ant-prefix}-popover-arrow,
  .@{ant-prefix}-tooltip-arrow {
    display: none;
  }
  & .@{ant-prefix}-popover-inner {
    border-style: solid;
    border-color: var(--primary);
    border-left-width: 0;
    border-right-width: 0;
    border-top-width: 0;
    border-radius: 0.375rem;

    background-color: var(--user-dropdown-button-bg);
    border-bottom-width: 5px;
  }
}

.user-info {
  display: flex;
  gap: 8px;
  align-items: center;
  max-width: 100%;
  padding: 0 8px;
}

.user-name {
  font-size: 14px;
  font-weight: 500;
}

.user-email {
  font-size: 12px;
  font-weight: 400;
}

.user-dropdown-action-item {
  &.sign-out {
    & > a {
      color: var(--secondary-red) !important;
    }
  }

  & > a {
    & > div {
      display: flex;
      gap: 4px;
      align-items: center;
    }

    display: flex;
    gap: 4px;
    align-items: center;
    padding: 0.5rem 0.375rem;
    color: var(--page-text-color) !important;
    border-radius: 0.375rem;

    &:hover {
      background-color: var(--dropdown-hover-bg);
    }
  }
}

.user-dropdown-popover {
  .@{ant-prefix}-popover-inner-content {
    overflow-x: hidden;
    overflow-y: auto;
  }

  .@{ant-prefix}-popover-inner {
    background-color: var(--nav-panel-bg) !important;
  }

  & .ant-avatar-image {
    border-radius: 8px;
  }
}

// Used id as id has higher specificity than class
#modeRadioGroup {
  display: flex !important;
  justify-content: center !important;
  width: fit-content !important;
  margin: auto !important;
}
</style>
