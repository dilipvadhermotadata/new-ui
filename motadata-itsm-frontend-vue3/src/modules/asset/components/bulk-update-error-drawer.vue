<template>
  <FlotoDrawer :open="isOpen" :scrolled-content="false" @hide="isOpen = false">
    <template v-slot:trigger>
      <a @click="isOpen = true">
        <slot />
      </a>
    </template>
    <template v-slot:title>
      {{ errors.length }}
      {{
        t('bulk_update_error', {
          resource: tc(moduleName === Constants.CMDB ? 'ci' : moduleName, errors.length),
        })
      }}
    </template>
    <FlotoScrollView class="h-full">
      <ResizableTable sticky-headers :use-scroll="false">
        <table class="item-list-table w-full">
          <thead>
            <tr>
              <td class="sticky">
                {{ moduleName === Constants.CMDB ? tc('ci') : tc(moduleName) }}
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
                    [
                      Constants.ASSET_HARDWARE,
                      Constants.ASSET_SOFTWARE,
                      Constants.ASSET_NON_IT,
                      Constants.ASSET_CONSUMABLE,
                    ].indexOf(moduleName) >= 0
                      ? modulesStore.getModuleRoute('asset', 'view', {
                          params: { assetType: moduleName, id: error.id },
                        })
                      : modulesStore.getModuleRoute('cmdb', 'view', {
                          params: { id: error.id, ciType: moduleName },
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
      <MButton variant="default" @click="hide">
        {{ t('close') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, inject } from 'vue'
import ResizableTable from '@components/table/resizable-table.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'

defineProps({
  errors: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const modulesStore = useModulesStore()

const isOpen = ref(false)
</script>
