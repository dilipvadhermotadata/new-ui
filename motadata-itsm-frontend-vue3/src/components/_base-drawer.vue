<template>
  <MDrawer
    ref="drawer"
    v-model:open="internalOpen"
    v-bind="attrs"
    @hide="handleHide"
    @show="handleShow"
  >
    <template #trigger="slotProps">
      <slot name="trigger" v-bind="{ ...slotProps, open: show }"><span /></slot>
    </template>
    <template #title>
      <div class="flex items-center justify-between w-full">
        <div class="flex min-w-0 flex-col" :class="!slots.afterTitle ? 'w-11/12' : ''">
          <h5 class="text-ellipsis mb-0">
            <slot name="title" />
          </h5>
          <small
            v-if="slots.subtitle"
            class="mt-1 overflow-hidden whitespace-nowrap font-normal text-ellipsis text-neutral-darker"
          >
            <slot name="subtitle" />
          </small>
        </div>
        <div v-if="slots.afterTitle" class="mr-6">
          <slot name="afterTitle" />
        </div>
      </div>
    </template>
    <Transition mode="out-in" appear name="placeholder">
      <div v-if="drawerLoaded" class="flex h-100 flex-col">
        <div
          class="flex-1 min-h-0 overflow-hidden"
          :class="{ 'p-3': padded }"
          :style="{ paddingBottom: slots.actions ? '65px' : '0' }"
        >
          <!-- Bug 50369: pickers here mount at body, which Ant never repositions on
               inner scroll; the directive shifts them with this viewport. -->
          <FlotoScrollView v-if="scrolledContent" v-floto-popup-scroll class="h-full">
            <div class="w-full flex flex-col scrolled-drawer-content h-full">
              <slot />
            </div>
          </FlotoScrollView>
          <slot v-else />
        </div>
      </div>
    </Transition>
    <div v-if="slots.actions" class="actions">
      <slot name="actions" :hide="hide" />
    </div>
  </MDrawer>
</template>

<script setup>
import { ref, watch, onMounted, useSlots, useAttrs, computed } from 'vue'

defineOptions({
  name: 'FlotoDrawer',
})

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  // eslint-disable-next-line
  scrolledContent: { type: Boolean, default: true },
  /** Off for bodies that draw their own edge-to-edge chrome (a tab strip). */
  padded: { type: Boolean, default: true },
})

const emit = defineEmits(['hide', 'show', 'update:open'])
const slots = useSlots()
const attrs = useAttrs()
const drawer = ref(null)
const drawerLoaded = ref(false)
const internalOpen = ref(props.open)
let initialFocusedElement = null

const focusOut = () => {
  if (initialFocusedElement) {
    initialFocusedElement.focus()
  }
}

const hide = () => {
  internalOpen.value = false
  emit('hide')
  emit('update:open', false)
  focusOut()
}

const show = () => {
  initialFocusedElement = document.activeElement
  internalOpen.value = true
  emit('show')
  emit('update:open', true)
  drawerLoaded.value = true
}

const handleHide = () => {
  internalOpen.value = false
  setTimeout(() => {
    emit('hide')
    emit('update:open', false)
    focusOut()
  }, 500)
}

const handleShow = () => {
  initialFocusedElement = document.activeElement
  internalOpen.value = true
  emit('show')
  emit('update:open', true)
  setTimeout(() => {
    drawerLoaded.value = true
  })
}

watch(
  () => props.open,
  (newValue) => {
    internalOpen.value = newValue
    if (newValue) {
      drawerLoaded.value = true
      show()
    } else {
      hide()
    }
  }
)

watch(
  () => internalOpen.value,
  (newValue) => {
    if (newValue !== props.open) {
      emit('update:open', newValue)
      if (!newValue) {
        emit('hide')
        focusOut()
      } else {
        emit('show')
      }
    }
  }
)
onMounted(() => {
  if (props.open) {
    // drawerLoaded.value = true;
    show()
  }
})

defineExpose({
  hide,
  show,
})
</script>

<style lang="less" scoped>
.actions {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  height: 60px;
  background-color: var(--drawer-background-color);
  z-index: 10;
  border-bottom-left-radius: 15px;

  // Converted from Tailwind @apply to regular CSS
  border-style: solid;
  border-top: 1px solid var(--neutral-lighter, #e8e8e8);
  border-left: 0;
  border-right: 0;
  border-bottom: 0;
  margin-left: 0rem;
  margin-right: 0rem;
  padding-right: 1rem;
}

.drawer-subtitle {
  overflow: hidden;
  font-weight: 400;
  color: var(--detail-text-secondary, var(--text-light-color));
  white-space: nowrap;
}

/* Add safe space so scroll content never goes under the sticky footer */
.scrolled-drawer-content {
  padding-bottom: 16px; /* extra breathing room */
}
</style>
