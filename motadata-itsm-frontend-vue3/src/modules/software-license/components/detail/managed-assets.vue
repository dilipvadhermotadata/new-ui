<template>
  <div>
    <h6 v-if="!bare">{{ tc('managed_software', 2) }}</h6>
    <div v-if="managedAssets.length > 0" class="flex flex-wrap gap-2" :class="{ 'mt-2': !bare }">
      <MTooltip v-for="asset in managedAssets" :key="`${asset}`">
        <template #trigger>
          <!-- Prototype chip: surface-tinted, primary on hover. The pill keeps the
               app's primary tint rather than the blue detail accent. -->
          <a
            target="_blank"
            :href="getAssetLink(asset)"
            class="managed-chip inline-flex max-w-full items-center gap-2 rounded border border-solid border-[var(--border-color)] py-1.5 pl-1.5 pr-3 transition-colors"
          >
            <span
              v-if="assetById[asset]?.name"
              class="resource-name-pill !mr-0 !px-2 !py-0.5 shrink-0"
            >
              {{ assetById[asset].name }}
            </span>
            <span
              class="managed-chip-name text-detail text-ellipsis text-[length:var(--text-sm)] font-medium transition-colors"
            >
              {{ assetById[asset]?.displayName }}
            </span>
          </a>
        </template>
        {{ getAssetCiName(asset) }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import constants from '@/constants'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import { searchAssetsApi } from '@/modules/asset/asset-api'

defineOptions({ name: 'ManagedAssets' })

const props = defineProps({
  managedAssets: { type: Array, default: () => [] },
  // The V2 Overview card supplies its own title.
  bare: { type: Boolean, default: false },
})

const { tc } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModulesStore()

const assetListByName = ref([])

watch(
  () => props.managedAssets,
  (newVal) => {
    if (newVal && newVal.length > 0) {
      const ids = newVal.map((a) => a)
      getAssetList(ids)
    } else {
      assetListByName.value = []
    }
  },
  { immediate: true }
)

function getAssetList(ids) {
  return searchAssetsApi(
    constants.ASSET_SOFTWARE,
    buildFlatQualificationStructure([
      buildRelationalQualificationStructure('id', 'in', ids, 'long', 'db'),
    ])
  ).then((response) => {
    assetListByName.value = (response.items || []).map((item) => ({
      id: item.id,
      displayName: item.displayName,
      name: item.name,
    }))
  })
}

const assetById = computed(() =>
  Object.fromEntries(assetListByName.value.map((item) => [item.id, item]))
)

function getAssetCiName(asset) {
  const found = assetById.value[asset] || {}
  return `${found.name || ''} ${found.displayName || ''}`
}

function getAssetLink(assetId) {
  const target = getModuleRoute('asset', 'view', {
    params: { id: assetId, assetType: constants.ASSET_SOFTWARE },
  })
  return router.resolve(target).href
}
</script>

<style scoped lang="less">
// Ant's un-layered `a` reset (transparent background, link colour) beats the
// Tailwind utilities, so the chip surface and hover states live here.
.managed-chip {
  background: var(--detail-surface);

  &:hover {
    border-color: var(--primary);
    background: var(--page-background-color);

    .managed-chip-name {
      color: var(--primary);
    }
  }
}
</style>
