<template>
  <PropertyComponentProvider>
    <ListContainer
      ref="listRef"
      v-bind="$attrs"
      :module-name="moduleName"
      :resource-id="resourceId"
      :resource="resource"
      :fetch-fn="fetchFn"
      :delete-fn="deleteFn"
      :create-fn="createFn"
      :update-fn="updateFn"
      :searchable="searchable"
      :type="type"
      :can-create="canCreate"
      :can-edit="canEdit"
      :can-delete="canDelete"
      :as-table="asTable"
      :has-actions="hasActions"
      :headerless="headerless"
    >
      <template v-for="name in Object.keys($slots)" :key="name" #[name]="scope">
        <slot :name="name" v-bind="scope || {}" />
      </template>
    </ListContainer>
  </PropertyComponentProvider>
</template>

<script setup>
import { ref } from 'vue'
import PropertyComponentProvider from './property-component-provider.vue'
import ListContainer from './list-container.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: /vue2-code/src/modules/asset/components/propery-component-list/propery-component-list-container.vue
// Changes: Converted to Composition API, preserved all functionality
// Verified: All props and component structure preserved

defineOptions({
  name: 'PropertyComponentListContainer',
  inheritAttrs: false,
})

// Props
defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  createFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  searchable: { type: Boolean, default: false },
  type: { type: String, required: true },
  canCreate: { type: Boolean, default: false },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  asTable: { type: Boolean, default: false },
  hasActions: { type: Boolean, default: true },
  // Drops the list's own search/add row; the caller draws those controls.
  headerless: { type: Boolean, default: false },
})

const listRef = ref(null)
defineExpose({ showCreateForm: () => listRef.value?.showCreateForm() })
</script>
