<template>
  <FlotoDrawer :open="isOpen" :scrolled-content="false" @hide="isOpen = false">
    <template v-slot:trigger>
      <a @click="isOpen = true">
        <slot />
      </a>
    </template>
    <template v-slot:title>
      {{ errors.length }}
      {{ t('bulk_update_error', { resource: tc(moduleName, errors.length) }) }}
    </template>
    <FlotoScrollView class="h-full">
      <ResizableTable sticky-headers :use-scroll="false">
        <table class="item-list-table w-full">
          <thead>
            <tr>
              <td class="sticky">
                {{ tc(moduleName) }}
              </td>
              <td class="sticky">{{ t('error') }}</td>
            </tr>
          </thead>
          <tbody>
            <tr v-for="error in errors" :key="error.id">
              <td class="text-ellipsis">
                <ResourceListTitle
                  :name="error.name"
                  :subject="error.subject"
                  open-in-new-tab
                  external-link
                  :link="
                    constants.PROJECT === moduleName &&
                    modulesStore.getModuleRoute('project', 'view', {
                      params: { id: error.id },
                    })
                  "
                />
              </td>
              <td class="text-ellipsis">
                {{ error.message }}
              </td>
            </tr>
          </tbody>
        </table>
      </ResizableTable>
    </FlotoScrollView>
    <template v-slot:actions="{ hide }">
      <MButton @click="hide">{{ t('close') }}</MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
/**
 * Project Bulk Update Error Drawer Component
 * Displays errors from bulk update operations
 */
import { ref, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ResizableTable from '@components/table/resizable-table.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'ProjectBulkUpdateErrorDrawer',
})

// Props
const props = defineProps({
  errors: { type: Array, default: () => [] },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()

const modulesStore = useModulesStore()

const isOpen = ref(false)
</script>
