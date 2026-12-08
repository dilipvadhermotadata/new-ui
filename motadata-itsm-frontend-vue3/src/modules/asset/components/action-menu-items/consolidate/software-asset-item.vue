<template>
  <div class="hierarchy-item">
    <div class="request-item-container" :class="{ 'shadow-md': isPrimary }">
      <div class="flex w-full">
        <div class="flex flex-col flex-1 min-w-0 -mx-2">
          <a
            target="__blank"
            :href="
              $router.resolve(
                modulesStore.getModuleRoute('asset', 'view', {
                  params: { id: asset.id, assetType: moduleName },
                })
              ).href
            "
          >
            <h5 class="subject-title font-normal text-ellipsis pl-2">
              {{ asset.name ? `${asset.name} : ` : '' }}
              {{ asset.displayName }}
            </h5>
          </a>
          <small class="text-neutral-light pl-2">
            {{ datetime(asset.createdAt) }}
          </small>
        </div>
        <div class="flex justify-end actions bg-white">
          <slot name="actions" />
        </div>
      </div>

      <div class="flex mt-2">
        <MTooltip class="inline-flex items-center">
          <template v-slot:trigger>
            <MIcon name="status" class="mr-2 text-neutral-light" size="lg" />
            <FlotoStatusPicker
              :model-value="asset.statusId"
              :module-name="Constants.ASSET"
              disabled
            />
          </template>
          {{ t('status') }}
        </MTooltip>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@/constants'
const { t, tc } = useI18n()

defineProps({
  asset: { type: Object, required: true },
  isPrimary: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
})

const modulesStore = useModulesStore()
</script>

<style lang="less" scoped>
.request-item-container {
  padding: 12px;
  background: @white;
  border: 1px solid var(--border-color);
  border-radius: 4px;

  .actions {
    opacity: 0;
  }

  // &:hover {
  //   .actions {
  //     opacity: 1;
  //   }
  // }
}
</style>
