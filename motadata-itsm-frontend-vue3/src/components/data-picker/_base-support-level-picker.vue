<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" />
</template>

<script setup>
import { computed } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()

const SupportLevelOptions = () => [
  { id: 'tier0', key: 'tier0', text: `${t('tier')} 0` },
  { id: 'tier1', key: 'tier1', text: `${t('tier')} 1` },
  { id: 'tier2', key: 'tier2', text: `${t('tier')} 2` },
  { id: 'tier3', key: 'tier3', text: `${t('tier')} 3` },
  { id: 'tier4', key: 'tier4', text: `${t('tier')} 4` },
]

const options = computed(() => cloneDeep(SupportLevelOptions()))

defineOptions({ name: 'FlotoSupportLevelPicker' })
</script>
