<template>
  <MLayoutSider
    :key="pinned"
    class="mainNavbar nav-bar-panel pt-1"
    :trigger="null"
    collapsible
    :class="{ 'fixed-navbar': pinned }"
    :collapsed="!pinned"
    :collapsed-width="collapsedWidth"
    :width="fullWidth"
  >
    <MTooltip v-if="loggedIn" placement="left">
      <template #trigger>
        <div class="flex items-center" @click.prevent="$emit('change', !pinned)">
          <div class="flex justify-start">
            <img
              :src="motadataLogo"
              :alt="t('logo')"
              :height="size"
              :width="size"
              class="self-center m-3"
            />
          </div>
        </div>
      </template>
      <span>{{ t(pinned ? 'collapse' : 'expand') }}</span>
    </MTooltip>

    <div class="menu-scroll-zone">
      <div
        v-if="canScrollUp"
        class="nav-scroll-arrow nav-scroll-arrow-up"
        role="button"
        tabindex="0"
        @click="scrollUp"
        @keydown.enter.space.prevent="scrollUp"
      >
        <MIcon name="chevron-up" size="sm" />
      </div>
      <div ref="menuScrollRef" class="menu-scroll-wrapper" @scroll="updateScrollArrows">
        <MMenu class="mainMenu" :selected-keys="selectedItem" :open-keys="openKeys">
          <template v-for="menu in menuItems">
            <MSubMenu
              v-if="menu.submenuItems"
              :key="menu.key"
              :class="{
                'submenu-has-selected-child': selectedParentSubmenu === menu.key,
              }"
            >
              <template #title>
                <span class="!flex items-center">
                  <MIcon v-if="!menu.customIcon" :name="menu.icon" size="lg" />
                  <CustomIcon v-else :name="menu.icon" />
                  <span :style="menu.textStyle">{{ menu.name }}</span>
                </span>
              </template>
              <template v-for="submenu in menu.submenuItems">
                <MMenuItem
                  v-if="submenu.key === 'separator'"
                  :key="`separator-${submenu.name}`"
                  :aria-label="submenu.name"
                  class="separator"
                >
                </MMenuItem>
                <MMenuItem
                  v-else-if="submenu.key === 'my_asset_placeholder'"
                  :key="`placeholder-${submenu.key}`"
                >
                </MMenuItem>
                <MMenuItem v-else :key="submenu.key" :aria-label="submenu.name">
                  <!-- for custom icon link -->
                  <FlotoLink
                    v-if="submenu.customIcon"
                    :to="submenu.link"
                    :aria-label="submenu.name"
                    :active-class="submenu.exact ? ' ' : undefined"
                    :exact-active-class="
                      submenu.exact ? 'router-link-active router-link-exact-active' : undefined
                    "
                    :class="{
                      'router-link-active router-link-exact-active':
                        isLinkActive(submenu.key) && props.portalMode,
                    }"
                  >
                    <CustomIcon :name="submenu.icon" :style="submenu.iconStyle" />
                    <span>{{ submenu.name }}</span>
                  </FlotoLink>
                  <!-- for normal icon link -->
                  <FlotoLink
                    v-else
                    :aria-label="submenu.name"
                    :to="submenu.link"
                    :active-class="submenu.exact ? ' ' : undefined"
                    :exact-active-class="
                      submenu.exact ? 'router-link-active router-link-exact-active' : undefined
                    "
                    :class="{
                      'router-link-active router-link-exact-active':
                        isLinkActive(submenu.key) && props.portalMode,
                    }"
                  >
                    <MIcon
                      v-if="!submenu.customIcon"
                      :name="submenu.icon"
                      size="lg"
                      :style="submenu.iconStyle"
                    />
                    <span>{{ submenu.name }}</span>
                  </FlotoLink>
                </MMenuItem>
              </template>
            </MSubMenu>
            <MMenuItem v-else :key="`menuitem-${menu.key}`" :aria-label="menu.name">
              <FlotoLink
                :to="menu.link"
                :class="[
                  !pinned ? 'justify-center' : '',
                  {
                    'router-link-active router-link-exact-active':
                      isLinkActive(menu.key) && props.portalMode,
                  },
                ]"
                class="!flex items-center transition-colors"
              >
                <MIcon :name="menu.icon" size="lg" />
                <span :style="menu.textStyle">{{ menu.name }}</span>
              </FlotoLink>
            </MMenuItem>
          </template>
        </MMenu>
      </div>
      <div
        v-if="canScrollDown"
        class="nav-scroll-arrow nav-scroll-arrow-down"
        role="button"
        tabindex="0"
        @click="scrollDown"
        @keydown.enter.space.prevent="scrollDown"
      >
        <MIcon name="chevron-down" size="sm" />
      </div>
    </div>
    <div class="navbar-footer">
      <div class="navbar-footer__brand">
        <img :src="motadataLogo" :alt="t('logo')" :height="size" :width="size" />
        <span v-if="pinned" class="ai-ops-text">ServiceOps</span>
      </div>
    </div>
  </MLayoutSider>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import CustomIcon from '@components/custom-icon/custom-icon.vue'
import { useAuthComputed } from '@state/auth/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useSupportPortalConfigComputed } from '@state/support-portal-config/helpers'
import { useModulesStore } from '@state/modulesStore'
import constants from '@/constants'

defineOptions({
  name: 'Navbar',
})

// Define props
const props = defineProps({
  portalMode: { type: Boolean, default: false },
  pinned: { type: Boolean, default: false },
})

// Define emits
defineEmits(['change'])

// Setup i18n
const { t } = useI18n()

// Get modules store
const modulesStore = useModulesStore()

// Helper function to check if a link is active
const isLinkActive = (key) => {
  // Use the existing selectedKeys logic which already handles proper menu selection
  return selectedItem.value.includes(key)
}

// Get computed properties from stores
const { loggedIn, user, isPortalLogin } = useAuthComputed()
const { availableModules: availableModulesInLicense, hasProjectRequesterLicense } =
  useLicenseComputed()
const { myAllowedModules, theme } = usePreferenceComputed()

const motadataLightLogo = new URL('@assets/images/logo/motadata-light.png', import.meta.url).href
const motadataDarkLogo = new URL('@assets/images/logo/motadata-dark.png', import.meta.url).href
const motadataLogo = computed(() =>
  theme?.value === 'dark_theme' ? motadataDarkLogo : motadataLightLogo
)
const {
  allowReqToAccessMyChanges,
  allowRequesterToAccessServiceRequest,
  allowReqToAccessMyAsset,
  allowReqToAccessMyCi,
  allowRequesterToAccessKB,
  allowRequesterToAccessMyApprovals,
} = useSupportPortalConfigComputed()

// Reactive data
const size = 25
const collapsedWidth = 54
const fullWidth = 170

// Get route for navigation logic
const route = useRoute()

const menuItems = computed(() => {
  const availableModules = modulesStore.availableModules.map((mod) => mod.getName())

  let menuItems

  // Support portal mode - show portal specific menu items
  if (props.portalMode) {
    menuItems = [
      {
        key: 'request',
        name: t('request', 2),
        link: modulesStore.getModuleRoute('support-portal', 'my-requests'),
        icon: 'ticket-alt',
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.REQUEST) >= 0,
      },
      {
        key: 'service-catalog',
        name: t('service', 2),
        link: modulesStore.getModuleRoute('support-portal', 'service-list'),
        icon: 'shopping-cart',
        isModuleAvailable: (allAvailableModule) =>
          allowRequesterToAccessServiceRequest.value &&
          allAvailableModule.indexOf(constants.SERVICE_CATALOG) >= 0,
      },
      {
        key: 'change',
        name: t('change', 2),
        link: modulesStore.getModuleRoute('support-portal', 'my-changes'),
        icon: 'change',
        isModuleAvailable: (allAvailableModule) =>
          allowReqToAccessMyChanges.value && allAvailableModule.indexOf(constants.CHANGE) >= 0,
      },
      {
        key: 'my-asset',
        name: t('my_assets'),
        link: modulesStore.getModuleRoute('support-portal', 'my-assets', {
          params: { assetType: constants.ASSET },
        }),
        icon: 'laptop',
        isModuleAvailable: (allAvailableModule) => {
          return allowReqToAccessMyAsset.value && allAvailableModule.indexOf(constants.ASSET) >= 0
        },
        submenuItems: [
          {
            key: 'asset_hardware',
            name: t('asset_hardware', 2),
            link: modulesStore.getModuleRoute('support-portal', 'assets', {
              params: { assetType: constants.ASSET_HARDWARE },
            }),
            icon: 'hardware-asset',
          },
          {
            key: 'asset_non_it',
            name: t('asset_non_it', 2),
            link: modulesStore.getModuleRoute('support-portal', 'assets', {
              params: { assetType: constants.ASSET_NON_IT },
            }),
            icon: 'non-it-asset',
            iconStyle: { maxHeight: '24px' },
          },
          {
            key: 'asset_consumable',
            name: t('asset_consumable', 2),
            link: modulesStore.getModuleRoute('support-portal', 'assets', {
              params: { assetType: constants.ASSET_CONSUMABLE },
            }),
            icon: 'consumable-asset',
          },
        ],
      },
      {
        key: 'my-ci',
        name: t('my_ci'),
        link: modulesStore.getModuleRoute('support-portal', 'my-ci', {
          params: { assetType: constants.CMDB },
        }),
        icon: 'ci',
        isModuleAvailable: (allAvailableModule) => {
          return allowReqToAccessMyCi.value && allAvailableModule.indexOf(constants.CMDB) >= 0
        },
      },
      {
        key: 'project',
        name: t('project', 2),
        link: modulesStore.getModuleRoute('support-portal', 'project'),
        moduleKey: constants.PROJECT,
        icon: 'project-diagram',
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.PROJECT) >= 0 && hasProjectRequesterLicense.value,
      },
      {
        key: 'knowledge',
        name: t('knowledge'),
        link: modulesStore.getModuleRoute('support-portal', 'all-articles'),
        icon: 'lightbulb-on',
        isModuleAvailable: () => {
          return allowRequesterToAccessKB.value
        },
      },
      {
        key: 'my-approvals',
        name: t('my_approval', 2),
        link: modulesStore.getModuleRoute('support-portal', 'my-approvals'),
        icon: 'my-approval',
        isModuleAvailable: () => {
          return allowRequesterToAccessMyApprovals.value
        },
      },
      {
        key: 'my-team',
        name: t('my_team'),
        link: modulesStore.getModuleRoute('support-portal', 'my-team'),
        icon: 'users',
        checkUserAcessCondition: (user) => user.allowDelegateApprovalTeam,
      },
      {
        key: 'my-tasks',
        name: t('my_tasks'),
        moduleKey: constants.TASK,
        link: modulesStore.getModuleRoute('support-portal', 'my-tasks'),
        icon: 'tasks',
        isModuleAvailable: (allAvailableModule) => {
          return allAvailableModule.indexOf(constants.TASK) >= 0 && hasProjectRequesterLicense.value
        },
      },
    ]
  } else {
    menuItems = [
      {
        key: 'dashboard',
        name: t('dashboard'),
        link: availableModules.includes('dashboard')
          ? modulesStore.getModuleRoute('dashboard')
          : { name: 'dashboard' },
        icon: 'tachometer-alt',
      },
      {
        key: 'request',
        name: t('request', 2),
        link: availableModules.includes('ticket')
          ? modulesStore.getModuleRoute('ticket', undefined, {
              params: { ticketType: constants.REQUEST },
            })
          : { path: '/ticket' },
        moduleKey: constants.REQUEST,
        icon: 'ticket-alt',
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.REQUEST) >= 0,
      },
      {
        key: 'problem',
        name: t('problem', 2),
        link: availableModules.includes('ticket')
          ? modulesStore.getModuleRoute('ticket', undefined, {
              params: { ticketType: constants.PROBLEM },
            })
          : { path: '/ticket' },
        moduleKey: constants.PROBLEM,
        icon: 'problem',
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.PROBLEM) >= 0,
      },
      {
        key: 'change',
        name: t('change', 2),
        link: availableModules.includes('ticket')
          ? modulesStore.getModuleRoute('ticket', undefined, {
              params: { ticketType: constants.CHANGE },
            })
          : { path: '/ticket' },
        moduleKey: constants.CHANGE,
        icon: 'change',
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.CHANGE) >= 0,
      },
      {
        key: 'release',
        name: t('release', 2),
        link: availableModules.includes('ticket')
          ? modulesStore.getModuleRoute('ticket', undefined, {
              params: { ticketType: constants.RELEASE },
            })
          : { path: '/ticket' },
        moduleKey: constants.RELEASE,
        icon: 'box-full',
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.RELEASE) >= 0,
      },
      {
        key: 'asset',
        name: t('asset', 2),
        link: availableModules.includes('asset')
          ? modulesStore.getModuleRoute('asset', undefined, {
              params: { assetType: constants.ASSET_HARDWARE },
            })
          : { path: '/asset' },
        moduleKey: constants.ASSET,
        icon: 'laptop',
        textStyle: {
          marginLeft: '4px',
        },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(constants.CONTRACT) >= 0 ||
          allAvailableModule.indexOf(constants.PURCHASE) >= 0,
        submenuItems: [
          {
            key: 'asset_hardware',
            name: t('asset_hardware', 2),
            link: availableModules.includes('asset')
              ? modulesStore.getModuleRoute('asset', undefined, {
                  params: { assetType: constants.ASSET_HARDWARE },
                })
              : { path: '/asset' },
            moduleKey: constants.ASSET,
            icon: 'hardware-asset',
            isModuleEnabledForUser: (userAllowedModules) =>
              userAllowedModules.indexOf('asset.hardware_software_asset') >= 0,
          },
          {
            key: 'asset_software',
            name: t('asset_software', 2),
            link: availableModules.includes('asset')
              ? modulesStore.getModuleRoute('asset', undefined, {
                  params: { assetType: constants.ASSET_SOFTWARE },
                })
              : { path: '/asset' },
            moduleKey: constants.ASSET,
            icon: 'software-asset',
            isModuleEnabledForUser: (myAllowedModules) =>
              myAllowedModules.indexOf('asset.hardware_software_asset') >= 0,
          },
          {
            key: 'asset_non_it',
            name: t('asset_non_it', 2),
            link: availableModules.includes('asset')
              ? modulesStore.getModuleRoute('asset', undefined, {
                  params: { assetType: constants.ASSET_NON_IT },
                })
              : { path: '/asset' },
            moduleKey: constants.ASSET,
            icon: 'non-it-asset',
            iconStyle: { maxHeight: '24px' },
            isModuleEnabledForUser: (myAllowedModules) =>
              myAllowedModules.indexOf('asset.non_it_asset') >= 0,
          },
          {
            key: 'asset_consumable',
            name: t('asset_consumable', 2),
            link: availableModules.includes('asset')
              ? modulesStore.getModuleRoute('asset', undefined, {
                  params: { assetType: constants.ASSET_CONSUMABLE },
                })
              : { path: '/asset' },
            moduleKey: constants.ASSET,
            icon: 'consumable-asset',
            iconStyle: { maxHeight: '24px' },
            isModuleEnabledForUser: (myAllowedModules) =>
              myAllowedModules.indexOf('asset.consumable_asset') >= 0,
          },
          {
            key: 'separator',
            name: 'asset-separator',
            isModuleEnabledForUser: (myAllowedModules) =>
              myAllowedModules.indexOf('asset.hardware_software_asset') >= 0,
          },
          {
            key: 'software-license',
            name: t('software_license', 2),
            link: availableModules.includes('software-license')
              ? modulesStore.getModuleRoute('software-license')
              : { path: '/software-license' },
            moduleKey: constants.ASSET,
            icon: 'software-license',
            isModuleEnabledForUser: (myAllowedModules) =>
              myAllowedModules.indexOf('asset.software_license_can_view') >= 0,
          },
          {
            key: 'software-meter',
            name: t('software_meter'),
            link: availableModules.includes('asset')
              ? modulesStore.getModuleRoute('asset', 'software-meter', {
                  params: { assetType: constants.ASSET_SOFTWARE },
                })
              : { path: '/asset' },
            moduleKey: constants.ASSET,
            icon: 'software-meter',
            isModuleEnabledForUser: (myAllowedModules) =>
              myAllowedModules.indexOf('asset.hardware_software_asset') >= 0,
          },
          {
            key: 'separator',
            name: 'contract-separator',
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(constants.CONTRACT) >= 0 ||
              allAvailableModule.indexOf(constants.PURCHASE) >= 0,
          },
          {
            key: 'contract',
            name: t('contract', 2),
            link: availableModules.includes('contract')
              ? modulesStore.getModuleRoute('contract')
              : { path: '/contract' },
            moduleKey: constants.CONTRACT,
            icon: 'handshake',
            isModuleAvailable: (allAvailableModule) => {
              return allAvailableModule.indexOf(constants.CONTRACT) >= 0
            },
          },
          {
            key: 'purchase',
            name: t('purchase', 2),
            link: availableModules.includes('purchase')
              ? modulesStore.getModuleRoute('purchase')
              : { path: '/purchase' },
            moduleKey: constants.PURCHASE,
            icon: 'shopping-cart',
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(constants.PURCHASE) >= 0,
          },
        ],
      },
      {
        key: 'cmdb',
        name: t('cmdb'),
        link: availableModules.includes('cmdb')
          ? modulesStore.getModuleRoute('cmdb', undefined, {
              params: { ciType: constants.CMDB },
            })
          : { path: '/cmdb' },
        moduleKey: constants.CMDB,
        icon: 'ci',
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.CMDB) >= 0,
      },
      {
        key: 'vulnerability',
        name: t('vulnerability', 2),
        link: availableModules.includes(constants.VULN)
          ? modulesStore.getModuleRoute('vulnerability')
          : { path: '/vulnerability' },
        moduleKey: constants.VULN,
        icon: 'vulnerability',
        textStyle: {
          marginLeft: '4px',
        },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.VULN) >= 0,
        submenuItems: [
          ...(availableModules.includes(constants.PATCH)
            ? [
                {
                  key: 'vulnerability-patch-view',
                  name: t('vulnerability', 2),
                  link: { path: '/vulnerability/patch-view' },
                  moduleKey: constants.VULN,
                  icon: 'shield-alt',
                  isModuleAvailable: (allAvailableModule) =>
                    allAvailableModule.indexOf(constants.VULN) >= 0 &&
                    allAvailableModule.indexOf(constants.PATCH) >= 0,
                },
              ]
            : []),
          {
            key: 'detected-cves',
            name: t('detected_cves'),
            link: modulesStore.getModuleRoute('vulnerability'),
            moduleKey: constants.VULN,
            icon: 'vulnerability',
            exact: true,
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(constants.VULN) >= 0,
          },
          {
            key: 'vulnerability-endpoint',
            name: t('endpoint', 2),
            link: availableModules.includes('computer')
              ? modulesStore.getModuleRoute('computer', undefined, {
                  params: { configType: constants.VULN_ENDPOINT_SCOPE },
                })
              : { path: '/computer' },
            moduleKey: constants.VULN,
            icon: 'computer',
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(constants.VULN) >= 0,
          },
        ],
      },
      {
        key: 'patches',
        name: t('patch', 2),
        link: availableModules.includes('patch')
          ? modulesStore.getModuleRoute('patch')
          : { path: '/patch' },
        moduleKey: constants.PATCH,
        icon: 'shield-alt',
        textStyle: {
          marginLeft: '4px',
        },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(constants.PATCH) >= 0,
        submenuItems: [
          {
            key: 'patch',
            name: t('patch', 2),
            link: availableModules.includes('patch')
              ? modulesStore.getModuleRoute('patch')
              : { path: '/patch' },
            moduleKey: constants.PATCH,
            icon: 'shield-alt',
            exact: true,
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(constants.PATCH) >= 0,
          },
          {
            key: 'remote-deployment',
            name: t('patch_remote_deployment'),
            link: availableModules.includes('remote-deployment')
              ? modulesStore.getModuleRoute('remote-deployment', undefined, {
                  params: {
                    configType: constants.PATCH_REMOTE_DEPLOYMENT,
                  },
                })
              : { path: '/remote-deployment' },
            moduleKey: constants.PATCH_REMOTE_DEPLOYMENT,
            icon: 'patch-deployment',
          },
          {
            key: 'patch-computer',
            name: t('endpoint', 2),
            link: availableModules.includes('computer')
              ? modulesStore.getModuleRoute('computer', undefined, {
                  params: { configType: constants.PATCH_COMPUTERS },
                })
              : { path: '/computer' },
            moduleKey: constants.AGENT,
            icon: 'computer',
          },
          {
            key: 'auto-patch-test',
            name: t('auto_patch_test'),
            link: availableModules.includes('patch')
              ? modulesStore.getModuleRoute('patch', 'auto-patch-test')
              : { path: '/patch' },
            moduleKey: constants.PATCH,
            icon: 'auto-patch-test',
          },
          {
            key: 'automatic-patch-deployment',
            name: t('automatic_patch_deployment'),
            link: availableModules.includes('patch')
              ? modulesStore.getModuleRoute('patch', 'automatic-patch-deployment')
              : { path: '/patch' },
            moduleKey: constants.AGENT,
            icon: 'auto-patch-deploy',
          },
        ],
      },
      {
        key: 'packages',
        name: t('package', 2),
        link: availableModules.includes('patch')
          ? modulesStore.getModuleRoute('patch')
          : { path: '/patch' },
        moduleKey: constants.DEPLOYMENT,
        icon: 'cube',
        textStyle: {
          marginLeft: '4px',
        },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.DEPLOYMENT) >= 0,
        submenuItems: [
          {
            key: 'packages-deployment',
            name: t('packages_remote_deployment', 2),
            link: availableModules.includes('remote-deployment')
              ? modulesStore.getModuleRoute('remote-deployment', undefined, {
                  params: {
                    configType: constants.PACKAGES_REMOTE_DEPLOYMENT,
                  },
                })
              : { path: '/remote-deployment' },
            moduleKey: constants.DEPLOYMENT,
            icon: 'cube',
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(constants.DEPLOYMENT) >= 0,
          },
          {
            key: 'registry-deployment',
            name: t('registry_remote_deployment', 2),
            link: availableModules.includes('remote-deployment')
              ? modulesStore.getModuleRoute('remote-deployment', undefined, {
                  params: {
                    configType: constants.REGISTRY_REMOTE_DEPLOYMENT,
                  },
                })
              : { path: '/remote-deployment' },
            moduleKey: constants.DEPLOYMENT,
            icon: 'registry-deployment',
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(constants.DEPLOYMENT) >= 0,
          },
          {
            key: 'packages-computer',
            name: t('endpoint', 2),
            link: availableModules.includes('computer')
              ? modulesStore.getModuleRoute('computer', undefined, {
                  params: { configType: constants.PACKAGES_COMPUTERS },
                })
              : { path: '/computer' },
            moduleKey: constants.AGENT,
            icon: 'computer',
          },
        ],
      },
      {
        key: 'project',
        name: t('project', 2),
        link: availableModules.includes('project')
          ? modulesStore.getModuleRoute('project')
          : { path: '/project' },
        moduleKey: constants.PROJECT,
        icon: 'project-diagram',
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.PROJECT) >= 0,
      },
      {
        key: 'knowledge',
        name: t('knowledge'),
        link: availableModules.includes('knowledge')
          ? modulesStore.getModuleRoute('knowledge')
          : { path: '/knowledge' },
        moduleKey: constants.KNOWLEDGE,
        icon: 'lightbulb-on',
      },
      {
        key: 'reports',
        name: t('report', 2),
        link: availableModules.includes('reports')
          ? modulesStore.getModuleRoute('reports')
          : { path: '/reports' },
        icon: 'file-chart-line',
        moduleKey: constants.REPORT,
        iconStyle: { marginLeft: '3px' },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(constants.REQUEST) >= 0 ||
          allAvailableModule.indexOf(constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(constants.PROJECT) >= 0 ||
          allAvailableModule.indexOf(constants.PATCH) >= 0 ||
          allAvailableModule.indexOf(constants.CMDB) >= 0 ||
          allAvailableModule.indexOf(constants.VULN) >= 0,
      },
      {
        key: 'my-approval',
        name: t('my_approval', 2),
        link: availableModules.includes('my-approval')
          ? modulesStore.getModuleRoute('my-approval')
          : { path: '/my-approval' },
        icon: 'my-approval',
      },
      {
        key: 'my-tasks',
        name: t('my_tasks'),
        link: availableModules.includes('my-tasks')
          ? modulesStore.getModuleRoute('my-tasks')
          : { path: '/my-tasks' },
        icon: 'tasks',
        isModuleEnabledForUser: (myAllowedModules) => {
          const modules = [
            constants.REQUEST,
            constants.PROBLEM,
            constants.CHANGE,
            constants.RELEASE,
            constants.PROJECT,
            constants.TASK,
          ]

          // Check standalone task.view permission
          const hasStandaloneTaskView = myAllowedModules.indexOf('task.view') >= 0

          // Check module-specific task view permissions
          const hasModuleTaskView = modules.some(
            (module) => myAllowedModules.indexOf(`${module.toLowerCase()}.task.view`) >= 0
          )

          return hasStandaloneTaskView || hasModuleTaskView || hasProjectRequesterLicense.value
        },
      },
      {
        key: 'my-team',
        name: t('my_team'),
        link: availableModules.includes('my-team')
          ? modulesStore.getModuleRoute('my-team')
          : { path: '/my-team' },
        icon: 'users',
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.users') >= 0 ||
          user.value.superAdminRole ||
          user.value.allowDelegateApprovalTeam,
      },
    ]
  }

  // Apply filtering logic similar to Vue 2 implementation
  const availableFilterFn = (m) => {
    if (user.value?.cxoUser && !props.portalMode) {
      if (m.key === 'dashboard' && (user.value.roleNames || []).indexOf('Dashboard Viewer') >= 0) {
        return true
      }
      if (m.key === 'reports' && (user.value.roleNames || []).indexOf('Report Viewer') >= 0) {
        return true
      }
      return false
    }
    if (m.isModuleAvailable) {
      return m.isModuleAvailable(availableModulesInLicense.value || [])
    }
    if (m.isModuleEnabledForUser) {
      return m.isModuleEnabledForUser(myAllowedModules.value || [])
    }
    if (m.checkUserAcessCondition) {
      return m.checkUserAcessCondition(user.value)
    }
    return true
  }

  const myModulesFilterFn = (m) => {
    if (m.moduleKey && m.isModuleAvailable) {
      if (m.moduleKey === constants.ASSET) {
        return (
          (myAllowedModules.value || []).indexOf(constants.ASSET) >= 0 ||
          (myAllowedModules.value || []).indexOf(constants.CONTRACT) >= 0 ||
          (myAllowedModules.value || []).indexOf(constants.PURCHASE) >= 0
        )
      }
      return (myAllowedModules.value || []).indexOf(m.moduleKey) >= 0
    }
    return true
  }

  const myModulesSubModuleFilterFn = (m) => {
    if (m.moduleKey && m.isModuleAvailable) {
      return (myAllowedModules.value || []).indexOf(m.moduleKey) >= 0
    }
    return true
  }

  return menuItems
    .map((menu) => ({
      ...menu,
      ...(menu.submenuItems ? { submenuItems: menu.submenuItems.filter(availableFilterFn) } : {}),
    }))
    .filter(availableFilterFn)
    .filter(myModulesFilterFn)
    .map((menu) => ({
      ...menu,
      ...(menu.submenuItems
        ? {
            submenuItems: menu.submenuItems.filter(myModulesSubModuleFilterFn),
          }
        : {}),
    }))
})

// Comprehensive selected item logic matching Vue 2 behavior
const selectedItem = computed(() => {
  const currentPath = route.path
  const currentName = route.name

  if (props.portalMode) {
    // Portal mode logic - matches Vue 2 exactly
    if (currentPath.indexOf('knowledge') >= 0) {
      return ['knowledge']
    }
    if (currentPath.indexOf('service') >= 0) {
      return ['service-catalog']
    }
    if (currentPath.indexOf('approval') >= 0) {
      return ['my-approvals']
    }
    if (currentPath.indexOf('request') >= 0) {
      return ['request']
    }
    if (
      (currentPath.indexOf(constants.ASSET_HARDWARE) >= 0 ||
        currentPath.indexOf(constants.ASSET_NON_IT) >= 0 ||
        currentPath.indexOf(constants.ASSET_CONSUMABLE) >= 0) &&
      route.params.assetType
    ) {
      return [route.params.assetType]
    }
    if (currentPath.indexOf('asset') >= 0) {
      return ['my_asset_placeholder']
    }
    if (currentPath.indexOf('ci') >= 0) {
      return ['my-ci']
    }
    if (currentPath.indexOf('change') >= 0) {
      return ['change']
    }
    if (currentPath.indexOf('my-team') >= 0) {
      return ['my-team']
    }
    if (currentPath.indexOf('my-tasks') >= 0) {
      return ['my-tasks']
    }
    if (currentPath.indexOf('project') >= 0) {
      return ['project']
    }
    return []
  }

  // Non-portal mode - check specific routes first
  if (currentPath.indexOf('software-license') >= 0) {
    return ['software-license']
  }
  if (currentPath.indexOf('software-meter') >= 0) {
    return ['software-meter']
  }
  if (currentPath.indexOf('patch_computers') >= 0) {
    return ['patch-computer']
  }
  if (currentPath.indexOf('packages_computers') >= 0) {
    return ['packages-computer']
  }
  if (currentPath.indexOf(constants.VULN_ENDPOINT_SCOPE) >= 0) {
    return ['vulnerability-endpoint']
  }

  // Check for ticket module with ticket types
  if (modulesStore.currentModule && modulesStore.currentModule.getName() === 'ticket') {
    return [route.params.ticketType]
  }

  // Check for asset module with asset types
  if (
    modulesStore.currentModule &&
    modulesStore.currentModule.getName() === 'asset' &&
    route.params.assetType
  ) {
    return [route.params.assetType]
  }

  // Check for service-catalog
  if (modulesStore.currentModule && modulesStore.currentModule.getName() === 'service-catalog') {
    return [constants.REQUEST]
  }

  // Check for automatic-patch-deployment and auto-patch-test by route name
  if (currentName && currentName.indexOf('automatic-patch-deployment') >= 0) {
    return ['automatic-patch-deployment']
  }
  if (currentName && currentName.indexOf('auto-patch-test') >= 0) {
    return ['auto-patch-test']
  }

  // Check for remote deployment types
  if (currentPath.indexOf('packages_remote_deployment') >= 0) {
    return ['packages-deployment']
  }
  if (currentPath.indexOf('registry_remote_deployment') >= 0) {
    return ['registry-deployment']
  }

  // Fallback to current module name
  if (modulesStore.currentModule) {
    return [modulesStore.currentModule.getName()]
  }

  return []
})

// Helper to determine which parent submenu a child belongs to
const getParentSubmenuKey = (childKey, currentPath) => {
  // Report preview pages should not highlight any parent submenu
  // The path contains module names like 'asset_hardware', 'patch', etc. as parameters
  // which would cause false matches with asset/patch submenus
  if (currentPath.includes('/reports/')) {
    return null
  }
  if (currentPath.startsWith('/admin')) {
    return null
  }
  // Asset submenu children
  const assetChildren = [
    'asset_hardware',
    'asset_software',
    'asset_non_it',
    'asset_consumable',
    'software-license',
    'software-meter',
    'contract',
    'purchase',
  ]
  if (
    assetChildren.includes(childKey) ||
    currentPath.includes('/asset') ||
    currentPath.includes('/software-license') ||
    currentPath.includes('/software-meter') ||
    currentPath.includes('/contract') ||
    currentPath.includes('/purchase')
  ) {
    return isPortalLogin.value ? 'my-asset' : 'asset'
  }

  // Vulnerability submenu children (check before patch to avoid /vulnerability/patch-view matching /patch)
  const vulnerabilityChildren = [
    'vulnerability-patch-view',
    'detected-cves',
    'vulnerability-endpoint',
  ]
  if (
    vulnerabilityChildren.includes(childKey) ||
    currentPath.includes('/vulnerability') ||
    currentPath.includes('/vulnerability-endpoint')
  ) {
    return 'vulnerability'
  }

  // Patches submenu children
  const patchChildren = [
    'patch',
    // 'remote-deployment',
    'patch-computer',
    'auto-patch-test',
    'automatic-patch-deployment',
  ]
  if (
    patchChildren.includes(childKey) ||
    currentPath.includes('/patch') ||
    // currentPath.includes('/remote-deployment') ||
    currentPath.includes('patch_computers') ||
    currentPath.includes('patch_remote_deployment')
  ) {
    return 'patches'
  }

  // Packages submenu children
  const packageChildren = ['packages-deployment', 'registry-deployment', 'packages-computer']
  if (
    packageChildren.includes(childKey) ||
    currentPath.includes('packages_remote_deployment') ||
    currentPath.includes('registry_remote_deployment') ||
    currentPath.includes('packages_computers')
  ) {
    return 'packages'
  }

  // Portal mode - My Asset submenu
  if (
    childKey === constants.ASSET_HARDWARE ||
    childKey === constants.ASSET_NON_IT ||
    childKey === constants.ASSET_CONSUMABLE
  ) {
    return 'my-asset'
  }

  return null
}

// Selected parent submenu - for keeping submenu highlighted when child is selected
const selectedParentSubmenu = computed(() => {
  const selected = selectedItem.value[0]
  const currentPath = route.path
  return getParentSubmenuKey(selected, currentPath)
})

// Open keys for submenus - determines which submenus should be open
// This is critical for Ant Design v4 to apply .ant-menu-submenu-open class
const openKeys = computed(() => {
  const parent = selectedParentSubmenu.value
  return parent ? [parent] : []
})

// Scroll arrows when menu overflows
const menuScrollRef = ref(null)
const canScrollUp = ref(false)
const canScrollDown = ref(false)
const scrollStep = 80

function updateScrollArrows() {
  const el = menuScrollRef.value
  if (!el) return
  const maxScrollTop = el.scrollHeight - el.clientHeight
  const currentTop = el.scrollTop
  const epsilon = 2 // small tolerance to avoid flicker at boundaries

  canScrollUp.value = currentTop > epsilon

  canScrollDown.value = currentTop < maxScrollTop - epsilon
}

function scrollUp() {
  const el = menuScrollRef.value
  if (!el || !canScrollUp.value) return

  const nextTop = Math.max(0, el.scrollTop - scrollStep)
  el.scrollTo({ top: nextTop, behavior: 'smooth' })
}
function scrollDown() {
  const el = menuScrollRef.value
  if (!el || !canScrollDown.value) return

  const maxScrollTop = el.scrollHeight - el.clientHeight
  const nextTop = Math.min(maxScrollTop, el.scrollTop + scrollStep)
  el.scrollTo({ top: nextTop, behavior: 'smooth' })
}

onMounted(() => {
  nextTick(updateScrollArrows)
  window.addEventListener('resize', updateScrollArrows)
})
onUnmounted(() => window.removeEventListener('resize', updateScrollArrows))
watch(openKeys, () => nextTick(updateScrollArrows))
</script>

<style lang="less" scoped>
// The mainNavbar class is already styled in nav.less which is imported globally
// We only need minimal overrides here
.mainNavbar {
  position: fixed;
  left: 0;
  bottom: 0;
  top: 0;
  z-index: 10;

  // RTL support
  body.rtl & {
    left: auto;
    right: 0;
  }
}
</style>

<style lang="less">
// Non-scoped styles for Ant Design menu overrides
.mainNavbar {
  .ant-menu-inline,
  .ant-menu-vertical {
    border-right: 0 !important;
  }

  // // Selected menu item styles
  // .ant-menu-item-selected {
  //   color: var(--nav-hover-text-color, #099dd9) !important;
  //   background-color: var(--nav-hover-bg, #e6f7ff) !important;

  //   &::after {
  //     content: '';
  //     position: absolute;
  //     top: 0;
  //     right: 0;
  //     bottom: 0;
  //     border-right: 3px solid var(--primary, #099dd9);
  //     transform: scaleY(1);
  //     opacity: 1;
  //     transition: transform 0.15s cubic-bezier(0.215, 0.61, 0.355, 1), opacity 0.15s cubic-bezier(0.215, 0.61, 0.355, 1);
  //   }

  //   a {
  //     color: var(--nav-hover-text-color, #099dd9) !important;
  //   }
  // }

  // // Hover styles
  // .ant-menu-item:hover:not(.ant-menu-item-selected) {
  //   color: var(--nav-hover-text-color, #099dd9);
  //   background-color: var(--nav-hover-bg, #f5f5f5);
  // }

  // // Submenu selected
  // .ant-menu-submenu-selected > .ant-menu-submenu-title {
  //   color: var(--nav-hover-text-color, #099dd9) !important;
  // }

  // // Remove default Ant Design transitions that might interfere
  // .ant-menu-item {
  //   transition: all 0.3s;
  // }
}

// Match Vue 2 sidebar scroll behavior using class-based styles
.nav-bar-panel {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.menu-scroll-zone {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.menu-scroll-wrapper {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
}

.nav-scroll-arrow {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px 0;
  cursor: pointer;
  color: var(--nav-text-color, rgba(0, 0, 0, 0.65));
  opacity: 0.8;
  &:hover {
    opacity: 1;
  }
}
</style>
