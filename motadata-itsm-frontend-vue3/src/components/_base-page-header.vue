<template>
  <MRow :gutter="0" class="page-header">
    <MCol class="flex min-w-0 p-3" :class="{ 'px-0': !props.usePadding }">
      <MRow :gutter="0" class="w-full flex-no-wrap">
        <!-- Not rendered at all without a back button: an empty column still
             occupies a flex slot, so headers with no back link (panels, embedded
             views) started their title off the container's own gutter. -->
        <MCol
          v-if="hasBackButton"
          auto-size
          class="!flex-none flex items-center"
          :class="{
            'items-center': !hasDefaultSlot,
            'items-start': hasDefaultSlot,
          }"
        >
          <div class="mb-0 h3-div">
            <slot name="back-button">
              <FlotoBackButton
                v-if="props.backLink"
                :to="props.backLink"
                class="text-neutral-light mx-2"
              />
            </slot>
          </div>
        </MCol>
        <MCol class="min-w-0">
          <div
            class="flex flex-1"
            :class="{
              'items-center': !hasDefaultSlot,
              'items-start': hasDefaultSlot,
            }"
          >
            <div class="flex flex-1 flex-col min-w-0">
              <div class="h3-div flex items-center mb-0 font-semibold header-section-m">
                <slot name="before-title"></slot>
                <div class="flex-1 min-w-0 head-title-m">
                  <div class="flex items-center min-w-0">
                    <div class="flex items-center min-w-0 overflow-hidden text-neutral">
                      <slot name="resource-name"></slot>
                      <MTooltip placement="bottomLeft">
                        <template v-slot:trigger>
                          <span class="truncate">
                            {{ trimmedTitle }}
                          </span>
                        </template>
                        {{ props.title }}
                      </MTooltip>
                      <slot name="title" />
                    </div>
                    <slot name="title-append"></slot>
                  </div>
                </div>
              </div>
              <div :class="{ 'my-1': hasDefaultSlot }">
                <slot />
              </div>
            </div>
            <div class="flex items-center">
              <slot name="after-title"></slot>
            </div>
          </div>
        </MCol>
      </MRow>
    </MCol>
    <slot name="additional-rows" />
    <MCol v-if="props.useDivider" :size="12">
      <MDivider
        :class="{
          '!mt-0 !mb-0': props.isAdditionalInfoExpanded,
          ' !mt-0 !mb-2': !props.isAdditionalInfoExpanded,
        }"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, useSlots } from 'vue'

defineOptions({
  name: 'FlotoPageHeader',
})

const props = defineProps({
  backLink: { type: [String, Object], default: undefined },
  title: { type: String, default: undefined },
  useDivider: { type: Boolean, default: false },
  isAdditionalInfoExpanded: { type: Boolean, default: false },
  usePadding: { type: Boolean, default: true },
})

const slots = useSlots()
const hasDefaultSlot = computed(() => !!slots.default)
const hasBackButton = computed(() => !!slots['back-button'] || !!props.backLink)

const trimmedTitle = computed(() => {
  if ((props.title || '').length > 100) {
    return `${props.title.substring(0, 100)}...`
  }
  return props.title
})
</script>
