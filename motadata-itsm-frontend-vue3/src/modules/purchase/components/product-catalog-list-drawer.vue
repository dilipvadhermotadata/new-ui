<template>
  <FlotoAnchorLink :aria-label="tc('product_catalog')" @click="trigger">
    <slot>
      <MTooltip>
        <template #trigger>
          <MIcon name="info-circle" class="mr-2 cursor-pointer text-primary center" />
        </template>
        {{ tc('product_catalog') }}
      </MTooltip>
    </slot>
    <FlotoDrawer v-if="isDrawerOpen" :open="isDrawerOpen" width="75%" @hide="handleHide">
      <template #title>
        {{ tc('product_catalog') }}
      </template>
      <ProductCatalogList disabled />
      <template #actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import ProductCatalogList from '@/modules/asset-management/views/product-catalog-list.vue'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

const isDrawerOpen = ref(false)

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function handleHide() {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}
</script>
