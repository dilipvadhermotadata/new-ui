<template>
  <MDropdown trigger="click" placement="bottomRight" @click.stop>
    <template #trigger>
      <MButton variant="transparent" shape="square" size="small" class="mr-2">
        <MIcon name="ellipsis-v" />
      </MButton>
    </template>
    <template #menu>
      <MMenu>
        <MMenuItem @click="handleAction('scheduler')">
          <MIcon name="calendar-alt" class="mr-2" />
          {{ t('scheduler') }}
        </MMenuItem>
        <MMenuItem v-if="showSyncNow" @click="handleAction('sync')">
          <MIcon name="sync" class="mr-2" />
          {{ t('sync_now') }}
        </MMenuItem>
        <MMenuItem @click="handleAction('preview')">
          <MIcon name="eye" class="mr-2" />
          {{ t('preview_chunks') }}
        </MMenuItem>
        <MMenuItem class="text-secondary-red" @click="handleAction('delete')">
          <MIcon name="trash-alt" class="mr-2 text-secondary-red" />
          {{ t('delete') }}
        </MMenuItem>
      </MMenu>
    </template>
  </MDropdown>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'WebsiteActionMenu',
})

const { t } = useI18n()

defineProps({
  showSyncNow: { type: Boolean, default: false },
})

const emit = defineEmits(['scheduler', 'sync', 'preview', 'delete'])

const handleAction = (action) => {
  emit(action)
}
</script>
