<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" />
</template>

<script setup>
import { computed } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import { getRootPluaralTranslator } from '@/utils/get-module-translator'

defineOptions({ name: 'FlotoUCResponseEscalationLevelPicker' })

const _t = getRootPluaralTranslator()

const UCEscalationLevelOptions = () => [
  { id: 'level_1_violated', key: 'level_1_violated', text: `${_t('level')} 1` },
  { id: 'level_2_violated', key: 'level_2_violated', text: `${_t('level')} 2` },
  { id: 'level_3_violated', key: 'level_3_violated', text: `${_t('level')} 3` },
  { id: 'level_4_violated', key: 'level_4_violated', text: `${_t('level')} 4` },
  { id: 'level_5_violated', key: 'level_5_violated', text: `${_t('level')} 5` },
]

const options = computed(() => cloneDeep(UCEscalationLevelOptions()))
</script>
