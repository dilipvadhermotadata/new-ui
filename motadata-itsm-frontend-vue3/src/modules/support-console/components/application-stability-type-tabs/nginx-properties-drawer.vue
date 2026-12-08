<template>
  <FlotoDrawer :open="Boolean(resource)" width="70%" @hide="hideDrawer">
    <template v-slot:title> {{ tc('property', 2) }} </template>
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <span />
      </slot>
    </template>
    <NginxPropertiesList :resource="resource" />
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>
<script setup>
import { useI18n } from '@/composables/useI18n'
import NginxPropertiesList from './nginx-properties-list.vue'

defineOptions({ name: 'NginxTopicsDrawer' })

const { t, tc } = useI18n()

defineProps({
  resource: { type: Object, default: undefined },
})

const emit = defineEmits(['hide'])

function hideDrawer() {
  emit('hide')
}
</script>
