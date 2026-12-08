<template>
  <FlotoDrawer :open="Boolean(resource)" @hide="emit('hide')">
    <template #title>
      {{ tc('database_health') }}
    </template>
    <DatabaseHealthList :resource="resource" />
    <template #actions>
      <MButton id="done-btn" variant="default" @click="emit('hide')">
        {{ t('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import DatabaseHealthList from './database-health-list.vue'

defineOptions({ name: 'DatabaseHealthDrawer' })

defineProps({
  resource: { type: Object, default: undefined },
})

const emit = defineEmits(['hide'])

const { t, tc } = useI18n()
</script>
