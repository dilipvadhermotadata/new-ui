<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    :pill-text="idLabel"
    :title-text="titleLabelText"
    :route-name="isCmdb ? 'cmdb' : 'asset'"
    :route-params="isCmdb ? { ciType: moduleName } : { assetType: moduleName }"
  >
    <template #before-title>
      <slot name="before-title" :in-panel="inPanel" />
      <FlotoDot v-if="agentStatus" :bg="agentStatus" class="mr-2" :size="10" />
    </template>
    <template #pill-prefix>
      <MIcon :name="assetIconName" size="lg" class="mr-1" />
    </template>
    <template #actions>
      <!-- Barcode / QR sit with the copy-link button DetailHeaderV2 renders:
           all three are "grab an identifier for this asset", as opposed to the
           actions that follow. -->
      <slot name="codes" />
      <MTooltip v-if="!disabled">
        <template #trigger>
          <MButton
            variant="neutral-lighter"
            :shadow="false"
            shape="circle"
            :aria-label="t('edit')"
            @click="emit('edit')"
          >
            <MIcon name="lucide-square-pen" size="md" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <slot name="title-extra" />
      <!-- Deliberately NOT gated on the Relations tab existing: that tab is
           hidden until there is at least one relation, and this is how the
           first one gets made. -->
      <AddRelationAction
        :module-name="relationModuleName"
        :sub-module-name="moduleName"
        :resource-id="resource.id"
        :disabled="disabled"
        @added="emit('relation-added', $event)"
      />
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useOpenPanels } from '@/composables/useOpenPanels'
import AddRelationAction from '@/components/relation/add-relation-action.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'
import constants from '@/constants'

defineOptions({ name: 'AssetDetailHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'asset_hardware' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'relation-added'])

const { t } = useI18n()
const { openPanels, panelKey } = useOpenPanels()

const isCmdb = computed(() => props.moduleName === constants.CMDB)

// Relations are stored against asset/cmdb; the asset sub-type is the sub-module.
const relationModuleName = computed(() => (isCmdb.value ? constants.CMDB : constants.ASSET))

const idLabel = computed(() => (isCmdb.value ? props.resource.ciName : props.resource.name))
const titleLabelText = computed(() =>
  isCmdb.value ? props.resource.ciDisplayName : props.resource.displayName
)

const assetIconName = computed(
  () =>
    ({
      asset_hardware: 'hardware-asset',
      asset_software: 'software-asset',
      asset_non_it: 'non-it-asset',
      asset_consumable: 'consumable-asset',
      cmdb: 'ci',
    })[props.moduleName]
)

const agentStatus = computed(() => {
  const status = props.resource?.agentActiveStatus
  if (status === 'active') return '#6bda7b'
  if (status === 'not_active') return '#ffe000'
  return ''
})

// Exposed to the #before-title slot so the parent can drop its back button when
// the record is already a split-panel tab (closing the tab reveals the list).
const inPanel = computed(() => {
  const key = panelKey(props.resource?.id, props.moduleName)
  return openPanels.value.some((p) => panelKey(p.id, p.moduleName) === key)
})
</script>
