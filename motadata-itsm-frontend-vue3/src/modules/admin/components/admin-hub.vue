<template>
  <div class="admin-hub">
    <FlotoScrollView suppress-x class="admin-hub__scroll">
      <div class="admin-hub__body">
        <!-- Page header -->
        <AdminPageHeader
          :title="t('admin_hub_overview_title')"
          :description="t('admin_hub_overview_desc')"
          guide-link="https://docs.motadata.com/serviceops-docs/admin-section/overview/"
        />

        <!-- Curated sections -->
        <section v-if="frequentlyUsed.length" class="admin-hub__flat">
          <h3 class="admin-hub__flat-title">{{ t('frequently_used_modules') }}</h3>
          <MRow :gutter="[16, 16]">
            <MCol
              v-for="item in frequentlyUsed"
              :key="`freq-${item.key || item.title}`"
              :size="4"
              :lg="4"
              :sm="6"
              :xs="12"
              class="flex"
            >
              <AdminModuleCard :item="item" class="w-full" />
            </MCol>
          </MRow>
        </section>

        <!-- All categories -->
        <AdminCategorySection
          v-for="category in categories"
          :key="category.key"
          :category="category"
          :open="activeCategoryKey === category.key"
          @toggle="toggleCategory(category.key)"
        />

        <FlotoNoData v-if="!categories.length" />
      </div>
    </FlotoScrollView>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAdminModules } from '../use-admin-modules'
import { useFrequentlyUsedModules } from '../use-frequently-used-modules'
import AdminCategorySection from './admin-category-section.vue'
import AdminModuleCard from './admin-module-card.vue'
import AdminPageHeader from './admin-page-header.vue'

defineOptions({ name: 'AdminHub' })

const { t } = useI18n()
const { categories, allItems } = useAdminModules()

// Accordion: one section open at a time. `null` once the user collapses all;
// `undefined` means untouched → first section is open by default.
const openKey = ref(undefined)
const activeCategoryKey = computed(() =>
  openKey.value === undefined ? categories.value[0]?.key : openKey.value
)
function toggleCategory(key) {
  openKey.value = activeCategoryKey.value === key ? null : key
}

// Data-driven, per-user ranking (falls back to curated defaults on cold start).
const { frequentlyUsed, fetchFrequentlyUsed } = useFrequentlyUsedModules(allItems)
onMounted(() => fetchFrequentlyUsed())
</script>
