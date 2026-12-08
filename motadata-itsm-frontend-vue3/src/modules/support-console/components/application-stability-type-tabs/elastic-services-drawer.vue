<template>
  <FlotoDrawer :open="Boolean(resource)" width="70%" @hide="hideDrawer">
    <template v-slot:title> {{ tc('property', 2) }} </template>
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <span />
      </slot>
    </template>
    <ElasticServicesList :resource="resource" />
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import ElasticServicesList from './elastic-services-list.vue'

defineOptions({ name: 'ElasticServicesDrawer' })

defineProps({
  resource: { type: Object, default: undefined },
})

const emit = defineEmits(['hide'])

const { t, tc } = useI18n()

function hideDrawer() {
  emit('hide')
}
</script>
