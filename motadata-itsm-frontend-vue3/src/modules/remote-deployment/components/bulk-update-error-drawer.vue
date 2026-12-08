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
              <!-- eslint-disable-next-line -->
              <td class="text-ellipsis">
                <ResourceListTitle
                  :name="error.name"
                  :subject="error.subject"
                  open-in-new-tab
                  external-link
                  :link="
                    modulesStore.getModuleRoute('remote-deployment', 'view', {
                      params: { id: error.id, configType: moduleName },
                    })
                  "
                />
              </td>
              <td class="text-ellipsis" :title="error.message">
                {{ error.message }}
              </td>
            </tr>
          </tbody>
        </table>
      </ResizableTable>
    </FlotoScrollView>
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('close') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import ResizableTable from '@components/table/resizable-table.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'

defineOptions({ name: 'BulkUpdateErrorDrawer' })

const props = defineProps({
  errors: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const isOpen = ref(false)
const { t, tc } = useI18n()
const modulesStore = useModulesStore()
</script>
