<template>
  <FlotoDrawer :open="Boolean(resource)" width="70%" @hide="hideDrawer">
    <template v-slot:title> {{ __tc('stats') }} </template>
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <span />
      </slot>
    </template>
    <pre class="json-display bg-neutral-lightest p-3 overflow-auto whitespace-pre">{{
      formattedJson
    }}</pre>
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ViewStatsDrawer' })

const props = defineProps({
  resource: { type: Object, default: undefined },
})

const emit = defineEmits(['hide'])

const { t, __tc } = useI18n()

const formattedJson = computed(() => {
  return props.resource && props.resource.localMapStatsJson
    ? JSON.parse(props.resource.localMapStatsJson)
    : '' // Pretty-print JSON with 2-space indentation
})

function hideDrawer() {
  emit('hide')
}
</script>

<style scoped>
.json-display {
  white-space: pre;
  border: 1px solid var(--border-color); /* Light border */
}
</style>
