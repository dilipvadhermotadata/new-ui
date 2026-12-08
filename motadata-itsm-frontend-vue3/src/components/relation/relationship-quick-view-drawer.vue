<template>
  <FlotoDrawer :open="open" width="90%" @hide="close">
    <template #title>
      {{ t('view_relationships_module', { module: nodeName }) }}
    </template>
    <RelationShip
      v-if="open"
      :resource="resource"
      :module-name="graphModuleName"
      :sub-module-name="subModuleName"
      :disabled="isAddRelationshipDisabled"
    />
    <template #actions="{ hide }">
      <MButton id="close-relationship-quick-view-btn" variant="default" @click="hide">
        {{ t('close') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed } from 'vue'
import constants from '@/constants'
import RelationShip from '@/modules/asset/components/relationship/relationship.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RelationshipQuickViewDrawer' })

const props = defineProps({
  // Transformed related list item (output of transformAssetForList).
  item: { type: Object, required: true },
  // Destination module of the related tab: 'asset' or 'cmdb'.
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['hide'])

const { t } = useI18n()
const { myAllowedModules } = usePreferenceComputed()

const open = ref(true)

const isCi = computed(() => props.moduleName === constants.CMDB)

// Asset/CI graph module name expected by relationship.vue ('asset' | 'cmdb').
const graphModuleName = computed(() => (isCi.value ? constants.CMDB : constants.ASSET))

// Node model used as the source node + for relationship API calls
// (asset_hardware | asset_software | asset_non_it | asset_consumable | cmdb).
const subModuleName = computed(() => props.item.model)

// When relationId is present, transformAssetForList rewrites id to "<id>:<model>".
// relationship.vue needs the numeric id, so parse it back.
const numericId = computed(() => Number(String(props.item.id).split(':')[0]))

const nodeName = computed(() =>
  isCi.value ? props.item.ciName || props.item.name : props.item.name || props.item.ciName
)

const resource = computed(() => ({
  id: numericId.value,
  name: props.item.name,
  displayName: props.item.displayName,
  assetTypeId: props.item.assetTypeId,
  ciName: props.item.ciName,
  ciDisplayName: props.item.ciDisplayName,
  ciTypeId: props.item.ciTypeId,
}))

// REL_002: "Add Relationship" only when the user can Manage Relationship
// (CI uses the cmdb permission; Asset uses the hardware/software asset permission).
const isAddRelationshipDisabled = computed(() => {
  const allowed = myAllowedModules.value || []
  if (isCi.value) return !allowed.includes('cmdb.manage_relationships_cmdb')
  return !allowed.includes('asset.manage_relationship_hardware_software_asset')
})

// Delay matches FlotoDrawer slide-out animation (~400ms) so the drawer
// finishes leaving before the parent unmounts it.
const DRAWER_LEAVE_MS = 400
const close = () => {
  open.value = false
  setTimeout(() => emit('hide'), DRAWER_LEAVE_MS)
}
</script>
