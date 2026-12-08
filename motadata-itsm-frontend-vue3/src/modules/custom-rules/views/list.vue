<template>
  <component :is="parentId ? 'div' : 'AdminPage'" :show-divider="false" :remove-scroll="true">
    <template v-if="!parentId" v-slot:header-content>
      <FlotoModuleTabs
        class="px-4"
        use-padding
        :available-modules="availableModules"
        :model-value="moduleName"
        :module-config-map="moduleConfigMap"
        @change="handleModuleChange"
      />
    </template>
    <MRow v-if="moduleName === Constants.ASSET" :key="moduleName" :gutter="0" class="px-4 h-100">
      <AssetCustomRule :module-name="moduleName" status="manual" />
    </MRow>
    <MRow v-else :key="moduleName" :gutter="0" class="px-4 h-100">
      <MTab
        v-model:activeKey="currentActiveRuleTab"
        position="left"
        class="h-100 flex-tab"
        :class="{ 'admin-hide-tabnav': !parentId }"
      >
        <MTabPane
          v-for="status in computedClosureRules"
          :key="status"
          :tab="__t(status)"
          class="h-100"
        >
          <ClosureRules
            v-if="status === currentActiveRuleTab"
            :parent-id="parentId"
            :status="status"
            :module-name="moduleName"
            type="closure"
          />
        </MTabPane>
        <MTabPane
          v-if="moduleName !== Constants.ASSET && moduleName !== Constants.KNOWLEDGE"
          key="note_rules"
          :tab="__t('note_rules')"
          class="h-100"
        >
          <ClosureRules
            v-if="currentActiveRuleTab === 'note_rules'"
            :parent-id="parentId"
            :module-name="moduleName"
            status="notes"
            type="notes"
          />
        </MTabPane>
        <MTabPane
          v-if="moduleName !== Constants.ASSET && moduleName !== Constants.KNOWLEDGE"
          key="dialog_rules"
          :tab="__t('dialog_rules')"
          class="h-100"
        >
          <ClosureRules
            v-if="currentActiveRuleTab === 'dialog_rules'"
            :parent-id="parentId"
            :module-name="moduleName"
            status="dialog"
            type="dialog"
          />
        </MTabPane>
        <MTabPane
          v-if="
            moduleName !== Constants.ASSET &&
            moduleName !== Constants.KNOWLEDGE &&
            moduleName !== Constants.PURCHASE
          "
          key="worklog"
          :tab="__t('worklog')"
          class="h-100"
        >
          <WorklogRules
            v-if="currentActiveRuleTab === 'worklog'"
            :module-name="moduleName"
            :parent-id="parentId"
          />
        </MTabPane>
      </MTab>
    </MRow>
  </component>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import ClosureRules from '../components/closure-rule.vue'
import WorklogRules from '../components/worklog-rule.vue'
import AssetCustomRule from '../components/asset-custom-rule.vue'

defineOptions({ name: 'CustomRules' })

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentId: { type: [String, Number], default: undefined },
})

const route = useRoute()
const router = useRouter()
const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
// Lets a tabbed admin page swap the shell header per-tab (provided by the admin shell).
const setAdminPageHeader = inject('setAdminPageHeader', null)
const { myAllowedModules } = usePreferenceComputed()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const moduleName = ref(
  props.parentModule
    ? props.parentModule
    : [
          Constants.REQUEST,
          Constants.SERVICE_CATALOG,
          Constants.PROBLEM,
          Constants.CHANGE,
          Constants.RELEASE,
          Constants.KNOWLEDGE,
          Constants.PURCHASE,
          Constants.PROJECT,
          Constants.ASSET,
        ].indexOf(route.query.type) >= 0
      ? route.query.type
      : undefined
)

const currentActiveRuleTab = ref(
  [moduleName.value, route.query.type].indexOf(Constants.CHANGE) >= 0 ||
    [moduleName.value, route.query.type].indexOf(Constants.RELEASE) >= 0
    ? 'submitted'
    : [moduleName.value, route.query.type].indexOf(Constants.KNOWLEDGE) >= 0
      ? 'publish'
      : [moduleName.value, route.query.type].indexOf(Constants.PURCHASE) >= 0
        ? 'sent_for_approval'
        : [moduleName.value, route.query.type].indexOf(Constants.PROJECT) >= 0
          ? 'planning'
          : 'resolve'
)

const hasAssetModule = computed(() => {
  return availableModulesInLicense.value.indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModulesInLicense.value.indexOf(Constants.CMDB) >= 0
})

const moduleConfigMap = computed(() => {
  if (hasAssetModule.value && hasCmdbModule.value) {
    return {
      asset: {
        displayName: moduleDisplayNameMap.value,
        isModuleAvailable: () => {
          return hasAssetModule.value && hasCmdbModule.value
        },
      },
    }
  }
  if (hasAssetModule.value) {
    return {
      asset: {
        displayName: moduleDisplayNameMap.value,
        isModuleAvailable: () => {
          return hasAssetModule.value
        },
      },
    }
  }
  if (hasCmdbModule.value) {
    return {
      asset: {
        displayName: moduleDisplayNameMap.value,
        isModuleAvailable: () => {
          return hasCmdbModule.value
        },
      },
    }
  }
  return {}
})

const moduleDisplayNameMap = computed(() => {
  let assetText = ''
  if (hasAssetModule.value && myAllowedModules.value.indexOf('admin.asset_management') >= 0) {
    assetText = `${tc('asset')}`
  }
  if (
    hasAssetModule.value &&
    hasCmdbModule.value &&
    myAllowedModules.value.indexOf('admin.asset_management') >= 0 &&
    myAllowedModules.value.indexOf('admin.cmdb_management') >= 0
  ) {
    assetText = `${assetText} /`
  }
  if (hasCmdbModule.value && myAllowedModules.value.indexOf('admin.cmdb_management') >= 0) {
    assetText = `${assetText} ${tc('ci')}`
  }
  return assetText
})

const computedClosureRules = computed(() => {
  if (moduleName.value === Constants.CHANGE) {
    return ['submitted', 'planning', 'implementation', 'review']
  }
  if (moduleName.value === Constants.RELEASE) {
    return ['submitted', 'planning', 'build', 'testing', 'deployment', 'review']
  }
  if (moduleName.value === Constants.KNOWLEDGE) {
    return ['publish', 'delete', 'restore']
  }
  if (moduleName.value === Constants.PURCHASE) {
    return ['sent_for_approval', 'close']
  }
  if (moduleName.value === Constants.PROJECT) {
    return ['planning', 'implementation']
  }
  return ['resolve', 'close']
})

// availableModules — built in created() equivalent (top-level)
const availableModules = ref([])

// Permission checks (created() logic)
if (!moduleName.value) {
  // return router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.REQUEST &&
  myAllowedModules.value.indexOf('admin.request_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.PROBLEM &&
  myAllowedModules.value.indexOf('admin.problem_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.CHANGE &&
  myAllowedModules.value.indexOf('admin.change_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.RELEASE &&
  myAllowedModules.value.indexOf('admin.release_management') === -1
) {
  router.replace({ name: '404' })
}
if (moduleName.value === Constants.ASSET) {
  if (hasAssetModule.value && hasCmdbModule.value) {
    if (
      !(
        myAllowedModules.value.indexOf('admin.asset_management') >= 0 ||
        myAllowedModules.value.indexOf('admin.cmdb_management') >= 0
      )
    ) {
      router.replace({ name: '404' })
    }
  } else if (hasAssetModule.value && !hasCmdbModule.value) {
    if (myAllowedModules.value.indexOf('admin.asset_management') === -1) {
      router.replace({ name: '404' })
    }
  } else if (!hasAssetModule.value && hasCmdbModule.value) {
    if (myAllowedModules.value.indexOf('admin.cmdb_management') === -1) {
      router.replace({ name: '404' })
    }
  } else {
    router.replace({ name: '404' })
  }
}
if (
  moduleName.value === Constants.KNOWLEDGE &&
  myAllowedModules.value.indexOf('admin.knowledge_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.PURCHASE &&
  myAllowedModules.value.indexOf('admin.purchase_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.PROJECT &&
  myAllowedModules.value.indexOf('admin.project_management') === -1
) {
  router.replace({ name: '404' })
}

// Build availableModules list
const buildAvailableModules = []
if (myAllowedModules.value.indexOf('admin.request_management') >= 0) {
  buildAvailableModules.push(Constants.REQUEST)
  buildAvailableModules.push(Constants.SERVICE_CATALOG)
}
if (myAllowedModules.value.indexOf('admin.problem_management') >= 0) {
  buildAvailableModules.push(Constants.PROBLEM)
}
if (myAllowedModules.value.indexOf('admin.change_management') >= 0) {
  buildAvailableModules.push(Constants.CHANGE)
}
if (myAllowedModules.value.indexOf('admin.release_management') >= 0) {
  buildAvailableModules.push(Constants.RELEASE)
}
if (
  myAllowedModules.value.indexOf('admin.cmdb_management') >= 0 ||
  myAllowedModules.value.indexOf('admin.asset_management') >= 0
) {
  buildAvailableModules.push(Constants.ASSET)
}
if (myAllowedModules.value.indexOf('admin.knowledge_management') >= 0) {
  buildAvailableModules.push(Constants.KNOWLEDGE)
}
if (myAllowedModules.value.indexOf('admin.purchase_management') >= 0) {
  buildAvailableModules.push(Constants.PURCHASE)
}
if (myAllowedModules.value.indexOf('admin.project_management') >= 0) {
  buildAvailableModules.push(Constants.PROJECT)
}
availableModules.value = buildAvailableModules

// Map the sidebar's subType URL param to the correct internal MTab key.
// Handles both legacy values ('resolved','closed') and direct status keys.
function getTabKeyFromSubType(subType) {
  if (subType === 'required_note') return 'note_rules'
  if (subType === 'show_dialog') return 'dialog_rules'
  if (subType === 'add_working') return 'worklog'
  if (subType === 'resolved') return computedClosureRules.value[0]
  if (subType === 'closed') return computedClosureRules.value[1] || computedClosureRules.value[0]
  if (subType && computedClosureRules.value.includes(subType)) return subType
  return computedClosureRules.value[0]
}

const validTypes = [
  Constants.REQUEST,
  Constants.SERVICE_CATALOG,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.KNOWLEDGE,
  Constants.PURCHASE,
  Constants.PROJECT,
  Constants.ASSET,
]

watch(
  [() => route.query.type, () => route.query.subType],
  ([type, subType]) => {
    if (type && validTypes.includes(type) && type !== moduleName.value) {
      moduleName.value = type
    }
    currentActiveRuleTab.value = getTabKeyFromSubType(subType)
  },
  { immediate: true }
)

// The Asset/CI tab is reached from two sidebar entries (Asset Custom Rules + CI Custom
// Rules), so the shell header resolves to just one of them ("CI Custom Rules"). Override
// it to name both — matching the "Asset / CI" tab label and whichever modules are licensed.
// Not applicable when embedded (parentId) — then this component has no shell header.
watch(
  moduleName,
  (m) => {
    if (props.parentId || !setAdminPageHeader) return
    setAdminPageHeader(
      m === Constants.ASSET
        ? { title: t('module_custom_rules', { module: moduleDisplayNameMap.value.trim() }) }
        : null
    )
  },
  { immediate: true }
)

function handleModuleChange(m) {
  if (!m) return
  if (m === moduleName.value) return
  router.replace(
    getModuleRoute('custom-rules', '', {
      query: { type: m },
    })
  )
}
</script>
