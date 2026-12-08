<template>
  <FlotoDrawer :open="Boolean(resource)" width="70%" @hide="hideDrawer">
    <template v-slot:title> {{ tc('service', 2) }} </template>
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <span />
      </slot>
    </template>
    <ServiceopsServicesList :resource="resource" @view-chart="emit('view-chart', $event)" />
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>
<script setup>
import { useI18n } from '@/composables/useI18n'
import ServiceopsServicesList from './serviceops-services-list.vue'

defineOptions({ name: 'ServiceopsServicesDrawer' })

const { t, tc } = useI18n()

defineProps({
  resource: { type: Object, default: undefined },
})

const emit = defineEmits(['hide', 'view-chart'])

function hideDrawer() {
  emit('hide')
}
</script>
