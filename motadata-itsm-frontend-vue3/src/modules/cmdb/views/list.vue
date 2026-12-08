<template>
  <FlotoContentLoader :loading="false" classes="min-h-0">
    <FlotoFixedView class="h-full">
      <div class="flex h-full flex-col flex-1 cmdb-list-page">
        <FlotoPageHeader :use-padding="false" :back-link="backLink" use-divider class="mx-4">
          <template v-slot:title>
            {{ tc('cmdb') }}
          </template>
        </FlotoPageHeader>

        <MRow class="px-4 flex-no-wrap flex-1 min-h-0 h-full">
          <MCol :size="3" class="min-h-0 mt-2 h-full">
            <MInput ref="searchBox" v-model="searchTerm" :placeholder="tc('search')">
              <template v-slot:suffix>
                <MIcon name="search" />
              </template>
            </MInput>
            <FlotoScrollView class="h-full">
              <MarkedContent :text="searchTerm" class="pb-8">
                <HierarchyExplorer
                  :sortable="false"
                  :default-value="filteredData"
                  :max-level="5"
                  class="cmdb-ci-selection"
                >
                  <template #default="{ item, toggle }">
                    <AssetTypeItem
                      :class="{
                        'selected-item': selectedCiType.id === item.id,
                      }"
                      :item="item"
                      :can-add="false"
                      :toggle-expand="toggle"
                      disabled
                      :module-name="Constants.CMDB"
                      @click="handleTypeSelected"
                    />
                  </template>
                </HierarchyExplorer>
              </MarkedContent>
            </FlotoScrollView>
          </MCol>
          <MCol :size="9" class="right-part h-full">
            <FlotoContentLoader :loading="loading">
              <AssetList
                :key="selectedCiType.id"
                :is-ci="true"
                :ci-type="selectedCiType"
                :is-hardware-ci-type="isHardwareCIType"
              />
            </FlotoContentLoader>
          </MCol>
        </MRow>
      </div>
    </FlotoFixedView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { usePageMethods } from '@state/page/helpers'
import { useCiTypeComputed } from '@state/ci-type/helpers'
import MarkedContent from '@modules/admin/components/marked-content.vue'
import { searchRecursive, collapseAll, findValuePath, flattenRecursive } from '@data/recursive'
import HierarchyExplorer from '@/components/sortable/hierarchy-explorer.vue'
import AssetTypeItem from '@/modules/asset-management/components/asset-type-item.vue'
import AssetList from '@src/modules/asset/views/list.vue'
import { getCITypeApi } from '@state/ci-type/api'

defineOptions({
  name: 'CiList',
})

// Composables
const pageMethods = usePageMethods()
const ciTypeComputed = useCiTypeComputed()
const { tc } = useI18n()
// Reactive data
const loading = ref(true)
const ciTypes = ref([])
const searchTerm = ref('')
const filteredData = ref([])
const selectedCiType = ref({})
const openIds = ref([])

// Computed properties
const backLink = computed(() => {
  return ''
})

const flatCITypes = computed(() => {
  return flattenRecursive(ciTypes.value)
})

const isHardwareCIType = computed(() => {
  const ciTypeName = getCITypeSystemNameById(selectedCiType.value.id)
  const ciTypeFullPath = findValuePath(ciTypes.value, ciTypeName, 'children', 'systemName')
  return ciTypeFullPath.indexOf('Hardware') >= 0
})

// Watchers
watch(
  searchTerm,
  (newValue) => {
    if (newValue) {
      filteredData.value = searchRecursive(newValue, ciTypes.value)
    } else {
      filteredData.value = collapseAll(ciTypes.value)
    }
  },
  { immediate: true }
)

// Methods
const getCiTypes = () => {
  getCITypeApi().then((data) => {
    const allItems = data
    ciTypes.value = allItems
    filteredData.value = allItems
    selectedCiType.value = data[0] || {}
    openIds.value = data[0] ? [data[0].id] : []
    loading.value = false
  })
}

const handleTypeSelected = (item) => {
  if (pageMethods.cmdbPageReset) {
    pageMethods.cmdbPageReset()
  }
  nextTick(() => {
    selectedCiType.value = item
  })
}

const getCITypeSystemNameById = (ciTypeId) => {
  const ciType = flatCITypes.value.find((type) => type.id === ciTypeId)
  return ciType ? ciType.systemName : ''
}

// Lifecycle
onMounted(() => {
  loading.value = true
  getCiTypes()
})
</script>

<style lang="less">
.cmdb-list-page {
  .cmdb-ci-selection {
    .title-container {
      cursor: pointer;
    }

    .title-container:has(.selected-item) {
      background: var(--primary) !important;
      border-color: var(--primary) !important;
      color: var(--primary-contrast-text, var(--page-background-color)) !important;

      .selected-item,
      .text-color,
      .item-title,
      .text-ellipsis {
        color: var(--primary-contrast-text, var(--page-background-color)) !important;
      }
    }
  }

  .right-part {
    border-left: 1px solid var(--border-color);
  }
}
</style>
