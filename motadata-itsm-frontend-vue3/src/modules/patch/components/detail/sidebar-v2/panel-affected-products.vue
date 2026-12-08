<template>
  <FlotoScrollView class="h-full" suppress-x>
    <FlotoCardList
      :items="visibleItems"
      :loading="loading"
      no-border
      empty-icon="layer-group"
      :empty-title="t('no_affected_products_found')"
      :empty-subtitle="compact ? undefined : t('no_affected_products_found_subtitle')"
    >
      <template v-if="!compact && cardItems.length" #header>
        <i18n-t keypath="products_affected_count" :plural="cardItems.length" tag="span">
          <template #count>
            <span class="detail-title">{{ cardItems.length }}</span>
          </template>
        </i18n-t>
        <template v-if="languageLabel">
          <FlotoDot class="mx-1" :size="4" bg="var(--border-color)" />
          <span>{{ t('supported_language', 2) }}:</span>
          <span class="detail-title">{{ languageLabel }}</span>
        </template>
      </template>
    </FlotoCardList>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { searchOsApplicationApi } from '@/modules/patch/patch-api'
import { getAllLanguagesApi } from '@modules/patch-management/patch-management-api'

defineOptions({ name: 'PatchPanelAffectedProducts' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
  // When set, only the first `limit` items render — used by the overview
  // card's compact preview; the sidebar panel itself omits this to show the
  // full list.
  limit: { type: Number, default: undefined },
  // Suppresses the "N products affected · Supported Languages: ..." header —
  // the overview card's compact preview has its own card title for this.
  compact: { type: Boolean, default: false },
})

const products = ref([])
const languages = ref({})
const loading = ref(true)

const languageLabel = computed(() =>
  ((props.resource.languageSupported || []).map((l) => languages.value[l]) || [])
    .filter(Boolean)
    .join(', ')
)

const cardItems = computed(() =>
  products.value.map((product) => ({
    id: product.id,
    icon: 'monitor',
    iconTone: 'info',
    title: product.name,
    subtitle: product.productType === 'os' ? tc('os') : tc('application'),
  }))
)

const visibleItems = computed(() =>
  props.limit ? cardItems.value.slice(0, props.limit) : cardItems.value
)
const extraCount = computed(() => Math.max(0, cardItems.value.length - (props.limit || 0)))

function fetchProducts() {
  loading.value = true
  Promise.all([
    searchOsApplicationApi(
      { ids: props.resource.affectedProducts || [], platform: props.resource.platform },
      null,
      1000,
      0
    ),
    getAllLanguagesApi(),
  ])
    .then(([productData, languageData]) => {
      products.value = productData.items || []
      languages.value = languageData.languageMap || {}
    })
    .finally(() => {
      loading.value = false
    })
}

onMounted(fetchProducts)

// The panel stays mounted across a resource refetch (no :key in
// sidebar-v2/index.vue), so a change to which products are affected needs its
// own watcher to refetch rather than only loading once on mount.
watch(() => props.resource.affectedProducts, fetchProducts)

defineExpose({ extraCount, loading })
</script>
