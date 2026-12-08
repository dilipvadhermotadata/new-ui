<template>
  <FlotoAnchorLink :aria-label="t('view')" @click="trigger">
    <slot>
      <MIcon name="eye" class="mr-2 cursor-pointer text-primary center" />
    </slot>
    <FlotoDrawer :open="isDrawerOpen" width="65%" @hide="handleHide">
      <template v-slot:title>
        {{ `${status === 'failed' ? t('error') : t('success')}` }}
      </template>
      <div>
        <span v-for="m in message.split('@__@') || []" :key="m">
          <ul class="sorted-list">
            <li>{{ m }}</li>
          </ul>
        </span>
      </div>

      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ViewErrorDrawer',
})

const props = defineProps({
  message: { type: String, default: '' },
  status: { type: String, default: undefined },
})

const { t } = useI18n()
const isDrawerOpen = ref(false)

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function handleHide() {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}
</script>
