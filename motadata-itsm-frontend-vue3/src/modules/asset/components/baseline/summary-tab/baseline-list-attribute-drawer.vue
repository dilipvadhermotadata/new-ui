<template>
  <a @click="triggerAttribute">
    <slot>
      <MTooltip>
        <template v-slot:trigger>
          <MButton variant="transparent" class="small-icon-button">
            <MIcon name="eye" size="lg" />
          </MButton>
        </template>
        {{ t('view') }}
      </MTooltip>
    </slot>
    <FlotoDrawer width="55%" :open="isDrawerOpen" class="flex" @hide="handleDrawerHide">
      <template v-slot:title>
        {{ tc('attribute', 2) }}
      </template>
      <template v-slot:trigger>
        <span />
      </template>
      <BaselineAttributeComponent :model-value="attributes" disabled />
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ tc('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BaselineAttributeComponent from '@components/baseline-attribute-component/baseline-attribute-component.vue'

defineOptions({ name: 'BaselineListAttributeDrawer' })

const props = defineProps({
  attributes: { type: Array, default: () => [] },
})

const emit = defineEmits(['trigger'])
const { t, tc } = useI18n()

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
