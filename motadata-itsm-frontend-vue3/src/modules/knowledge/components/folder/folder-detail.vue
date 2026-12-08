<template>
  <div class="border-neutral-lighter border-solid border-b border-t-0 border-l-0 border-r-0 mb-2">
    <div class="flex items-center justify-start">
      <h5 class="font-semibold text-primary mb-0">{{ folder.name }}</h5>
      <div v-if="!isPortalLogin && !folder.isTrash" class="ml-2">
        <MButton
          shape="circle"
          variant="neutral-lighter"
          :shadow="false"
          class="mx-1"
          @click="emit('edit')"
        >
          <MIcon name="pencil" size="md" />
        </MButton>
      </div>
    </div>
    <div class="my-2">
      {{ folder.description }}
    </div>
    <div v-if="!isPortalLogin" class="my-4 flex">
      <div class="flex-1">
        <div class="flex items-center">
          <MIcon name="document" class="text-neutral-light mx-2" size="lg" />
          <div class="flex flex-col">
            <small class="text-neutral-light">
              {{ t('read_permission') }}
            </small>
            <div>
              {{ readPermission }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!isPortalLogin" class="flex-1">
        <div class="flex items-center">
          <MIcon name="file-edit" class="text-neutral-light mx-2" size="lg" />
          <div class="flex flex-col">
            <small class="text-neutral-light">
              {{ t('write_permission') }}
            </small>
            <div>
              {{ writePermission }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 - 2025-09-10
// Original: /vue2-code/src/modules/knowledge/components/folder/folder-detail.vue
// Changes: Converted to <script setup>, replaced Vuex authComputed with Pinia useAuthStore,
// updated i18n usage to use t(), preserved business logic.

import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers.js'
import { readPermissions, writePermissions } from './helpers/utils'

const emit = defineEmits(['edit'])

const props = defineProps({
  folder: { type: Object, required: true },
})

const { isPortalLogin } = useAuthComputed()

const { t } = useI18n()

const readPermission = computed(() => {
  return (readPermissions().find((p) => p.key === props.folder.readPermission) || {}).text
})

const writePermission = computed(() => {
  return (writePermissions().find((p) => p.key === props.folder.writePermission) || {}).text
})
</script>

<style scoped></style>
