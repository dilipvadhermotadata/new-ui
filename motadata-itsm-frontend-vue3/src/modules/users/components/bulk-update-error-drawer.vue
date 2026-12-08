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
                />
              </td>
              <MTooltip placement="topLeft">
                <template #trigger>
                  <td class="text-ellipsis">
                    {{ error.message }}
                  </td>
                </template>
                {{ error.message }}
              </MTooltip>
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
import ResizableTable from '@components/table/resizable-table.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'

defineOptions({ name: 'BulkUpdateErrorDrawer' })

defineProps({
  errors: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()

const isOpen = ref(false)
</script>
