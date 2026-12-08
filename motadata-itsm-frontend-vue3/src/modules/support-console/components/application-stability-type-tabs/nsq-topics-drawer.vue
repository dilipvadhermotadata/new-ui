<template>
  <FlotoDrawer :open="Boolean(resource)" width="70%" @hide="hideDrawer">
    <template v-slot:title> {{ tc('topic', 2) }} </template>
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <span />
      </slot>
    </template>
    <NsqTopicsList :resource="resource" />
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import NsqTopicsList from './nsq-topics-list.vue'

defineOptions({ name: 'NsqTopicsDrawer' })

defineProps({
  resource: { type: Object, default: undefined },
})

const emit = defineEmits(['hide'])

const { t, tc } = useI18n()

function hideDrawer() {
  emit('hide')
}
</script>
