<template>
  <MCollapse
    :bordered="false"
    expand-icon-position="end"
    :active-key="open ? ['panel'] : []"
    class="admin-category-section"
    @change="$emit('toggle')"
  >
    <!-- <template #expandIcon="{ isActive }">
      <MIcon
        :name="isActive ? 'chevron-right' : 'chevron-left'"
        size="sm"
        class="admin-category-section__chevron"
      />
    </template> -->
    <MCollapsePanel key="panel" class="admin-category-section__panel">
      <template #header>
        <div class="admin-category-section__header">
          <span v-if="category.iconProps?.name" class="admin-category-section__icon">
            <MIcon :name="category.iconProps.name" size="lg" />
          </span>
          <div class="admin-category-section__text">
            <h3 class="admin-category-section__title">{{ category.heading }}</h3>
            <p v-if="category.description" class="admin-category-section__subtitle">
              {{ category.description }}
            </p>
          </div>
        </div>
      </template>
      <MRow :gutter="[16, 16]">
        <MCol
          v-for="item in category.items"
          :key="item.key || item.title"
          :size="4"
          :lg="4"
          :sm="6"
          :xs="12"
          class="flex"
        >
          <AdminModuleCard :item="item" :highlight-term="highlightTerm" flat class="w-full" />
        </MCol>
      </MRow>
    </MCollapsePanel>
  </MCollapse>
</template>

<script setup>
import AdminModuleCard from './admin-module-card.vue'

defineOptions({ name: 'AdminCategorySection' })

defineProps({
  // Enriched + filtered category from useAdminModules().
  category: { type: Object, required: true },
  highlightTerm: { type: String, default: undefined },
  // Open state is owned by the parent so only one section is expanded at a time.
  open: { type: Boolean, default: false },
})

defineEmits(['toggle'])
</script>
