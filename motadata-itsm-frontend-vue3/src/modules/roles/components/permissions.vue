<template>
  <FlotoContentLoader :loading="loadingPermissions" class="h-100 px-4">
    <MTab
      position="left"
      :value="currentModuleTab"
      class="h-100 flex-tab"
      @change="currentModuleTab = $event"
    >
      <MTabPane
        v-for="moduleName in permissionTabs"
        :key="moduleName"
        :tab="tc(moduleName)"
        class="h-100"
      >
        <FlotoScrollView>
          <MRow :gutter="0">
            <MCol :size="4">
              <HierarchyExplorer
                :sortable="false"
                :default-value="permissions[moduleName]"
                use-bg
                :max-level="7"
              >
                <template v-slot="{ item, parent, toggle }">
                  <MCheckbox
                    :disabled="
                      disabled || (parent && modelValue.indexOf(parent.permissionKey) === -1)
                    "
                    :checked="modelValue.indexOf(item.permissionKey) >= 0"
                    @change="
                      handlePermissionToggle(
                        $event,
                        item.permissionKey,
                        moduleName,
                        !item.expanded && toggle
                      )
                    "
                  >
                    <small v-if="modelValue.indexOf(item.permissionKey) >= 0" class="text-primary">
                      {{ item.name }}
                    </small>
                    <template v-else>{{ item.name }}</template>
                  </MCheckbox>
                  <MTooltip v-if="manageConversationsInfo(item.permissionKey)">
                    <template #trigger>
                      <MIcon
                        name="info-circle"
                        size="md"
                        class="text-neutral-light cursor-pointer"
                      />
                    </template>
                    {{ manageConversationsInfo(item.permissionKey) }}
                  </MTooltip>
                  <span
                    v-if="isManageComputerPermissionSupported(modelValue, item.permissionKey)"
                    class="text-secondary-red"
                  >
                    {{ showManageComputerPermissionNote(modelValue) }}
                  </span>
                  <span
                    v-if="isManageEndpointDependencyWarning(modelValue, item.permissionKey)"
                    class="text-secondary-red"
                  >
                    {{ showManageEndpointDependencyNote(item.permissionKey) }}
                  </span>
                  <span
                    v-if="isAdminEndpointDependencyWarning(modelValue, item.permissionKey)"
                    class="text-secondary-red"
                  >
                    {{ tc('manage_endpoint_dependency_warning') }}
                  </span>
                </template>
              </HierarchyExplorer>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </MTabPane>
    </MTab>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import HierarchyExplorer from '@/components/sortable/hierarchy-explorer.vue'
import { findValueObject, flattenRecursive } from '@/data/recursive'
import { getSupportedPerissionsApi } from '../roles-api'

defineOptions({ name: 'Permissions' })

const props = defineProps({
  modelValue: { type: Array, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['add', 'remove'])

const { tc } = useI18n()
const route = useRoute()

const loadingPermissions = ref(true)
const permissions = ref({})
const currentModuleTab = ref('')

const permissionTabs = computed(() => {
  return Object.keys(permissions.value)
})

// created() equivalent
getSupportedPerissionsApi(
  route.query && route.query.moduleName ? route.query.moduleName : null
).then((data) => {
  permissions.value = data
  currentModuleTab.value = Object.keys(data)[0] || ''
  loadingPermissions.value = false
})

function handlePermissionToggle(isEnabled, permissionKey, moduleName, toggle) {
  if (!isEnabled) {
    const permissionObject = findValueObject(
      permissions.value[moduleName],
      permissionKey,
      'children',
      'permissionKey'
    )
    const allPermissionsToRemove = [
      permissionKey,
      ...flattenRecursive(permissionObject.children || []).map((p) => p.permissionKey),
    ]
    const permission = props.modelValue.filter((p) => allPermissionsToRemove.indexOf(p) === -1)
    emit('remove', permission)
  } else {
    emit('add', permissionKey, moduleName)
    if (isEnabled && toggle) {
      toggle()
    }
  }
}

// Only Request offers Reply and Forward; the other modules' conversations are Collaborate only.
function manageConversationsInfo(permissionKey) {
  if (!permissionKey?.endsWith('_can_manage_conversations')) {
    return undefined
  }
  return permissionKey === 'request_can_manage_conversations'
    ? tc('request_manage_conversations_info')
    : tc('manage_conversations_info')
}

function isManageComputerPermissionSupported(value, permissionKey) {
  if (
    (value.indexOf('deployment_can_manage_computers') >= 0 &&
      permissionKey === 'deployment_can_manage_computers') ||
    (value.indexOf('patch_can_manage_computers') >= 0 &&
      permissionKey === 'patch_can_manage_computers')
  ) {
    return true
  }
  return undefined
}

function showManageComputerPermissionNote(value) {
  if (
    value.indexOf('deployment_can_manage_computers') >= 0 &&
    value.indexOf('patch_can_manage_computers') === -1
  ) {
    return tc('manage_computer_patch_permission_note')
  } else if (
    value.indexOf('patch_can_manage_computers') >= 0 &&
    value.indexOf('deployment_can_manage_computers') === -1
  ) {
    return tc('manage_computer_deployment_permission_note')
  }
  return undefined
}

function isManageEndpointDependencyWarning(value, permissionKey) {
  if (value.indexOf('endpoint_view_can_manage') >= 0) {
    return false
  }
  if (
    (permissionKey === 'patch_can_manage' && value.indexOf('patch_can_manage') >= 0) ||
    (permissionKey === 'can_manage_vuln' && value.indexOf('can_manage_vuln') >= 0) ||
    (permissionKey === 'deployment_can_manage' && value.indexOf('deployment_can_manage') >= 0)
  ) {
    return true
  }
  return false
}

function showManageEndpointDependencyNote(permissionKey) {
  if (permissionKey === 'patch_can_manage') {
    return tc('manage_endpoint_patch_dependency_warning')
  } else if (permissionKey === 'can_manage_vuln') {
    return tc('manage_endpoint_vulnerability_dependency_warning')
  } else if (permissionKey === 'deployment_can_manage') {
    return tc('manage_endpoint_deployment_dependency_warning')
  }
  return undefined
}

function isAdminEndpointDependencyWarning(value, permissionKey) {
  if (value.indexOf('can_manage_endpoints') >= 0) {
    return false
  }
  if (
    (permissionKey === 'can_manage_vuln_mgmt' && value.indexOf('can_manage_vuln_mgmt') >= 0) ||
    (permissionKey === 'can_manage_patch_management' &&
      value.indexOf('can_manage_patch_management') >= 0)
  ) {
    return true
  }
  return false
}
</script>
