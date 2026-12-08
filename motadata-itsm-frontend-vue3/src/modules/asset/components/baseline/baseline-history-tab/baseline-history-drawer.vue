<template>
  <a class="mr-2" @click="triggerAttribute">
    <slot>
      <MButton variant="transparent" class="small-icon-button">
        <MIcon name="eye" size="lg" />
      </MButton>
    </slot>
    <FlotoDrawer width="55%" :open="isDrawerOpen" class="flex" @hide="handleDrawerHide">
      <template v-slot:title> {{ item && item.name }} : {{ tc('attribute', 2) }} </template>
      <template v-slot:trigger>
        <span />
      </template>
      <!-- <SelectedBaselineAttributeList :items="attributes" baseline-history /> -->
      <BaselineAttributeComponent :model-value="attributes" disabled />
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BaselineAttributeComponent from '@components/baseline-attribute-component/baseline-attribute-component.vue'

defineOptions({ name: 'BaselineHistoryDrawer' })

const props = defineProps({
  attributes: { type: Array, default: () => [] },
  item: { type: Object, default: undefined },
})

const { t, tc } = useI18n()

const emit = defineEmits(['trigger'])

const isDrawerOpen = ref(false)

function handleDrawerHide() {
  isDrawerOpen.value = false
}

function triggerAttribute() {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}
</script>
