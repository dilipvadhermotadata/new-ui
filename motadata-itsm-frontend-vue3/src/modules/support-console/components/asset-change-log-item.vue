<template>
  <div
    class="p-4"
    :class="{
      'bg-gradient bordered border-neutral-light rounded': markBgColor,
    }"
  >
    <MRow>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="t('status')">
          {{ changeLogArchive.archiveAssetChangeLog ? t('enabled') : t('disabled') }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="tc('asset_change_log_time')">
          <template v-if="changeLogArchive.archiveAssetChangeLogTime">
            {{ changeLogArchive.archiveAssetChangeLogTime }}
            {{ tc(changeLogArchive.archiveAssetChangeLogTimeUnit) }}
          </template>
          <template v-else> --- </template>
        </FlotoFormItemReadOnly>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'AssetChangeLogItem' })

defineProps({
  changeLogArchive: { type: Object, required: true },
  markBgColor: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
</script>
