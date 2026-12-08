<template>
  <div class="flex items-center min-w-0">
    <div
      v-if="modelValue"
      id="import-filter-applied"
      class="flex items-center min-w-0 max-w-60 rounded border border-solid border-neutral-lighter pl-2"
    >
      <FlotoAnchorLink
        class="text-ellipsis min-w-0 text-primary!"
        :aria-label="modelValue.fileName"
        :title="modelValue.fileName"
        @click="isDrawerOpen = true"
      >
        {{ modelValue.fileName }}
      </FlotoAnchorLink>
      <MButton
        id="import-filter-clear"
        shape="circle"
        variant="transparent"
        :shadow="false"
        :aria-label="t('remove_file')"
        :loading="clearing"
        @click="clear"
      >
        <MIcon name="times" />
      </MButton>
    </div>
    <MButton
      v-else
      id="import-filter-btn"
      variant="default"
      class="!inline-flex items-center justify-center"
      @click="isDrawerOpen = true"
    >
      <MIcon name="filter-import" class="mr-1 shrink-0" />
      {{ t('import') }}
    </MButton>
    <ImportFilterDrawer
      v-if="drawerMounted"
      :open="isDrawerOpen"
      :type="type"
      :initial-state="modelValue?.state"
      @hide="isDrawerOpen = false"
      :import-fn="applyFn"
    />
  </div>
</template>

<script setup>
import { defineAsyncComponent, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

// Mounted in every endpoint/patch picker but rarely opened
const ImportFilterDrawer = defineAsyncComponent(() => import('./import-filter-drawer.vue'))

defineOptions({ name: 'ImportFilter' })

const props = defineProps({
  modelValue: { type: Object, default: null },
  type: { type: String, required: true },
  // Applies the filter (null clears it) and resolves once the list has reloaded
  applyFn: { type: Function, required: true },
})

const { t } = useI18n()

const isDrawerOpen = ref(false)
const drawerMounted = ref(false)
watch(isDrawerOpen, (isOpen) => {
  if (isOpen) {
    drawerMounted.value = true
  }
})
const clearing = ref(false)

async function clear() {
  clearing.value = true
  try {
    await props.applyFn(null)
  } finally {
    clearing.value = false
  }
}
</script>
