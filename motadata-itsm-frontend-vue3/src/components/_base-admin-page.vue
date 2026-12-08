<template>
  <FlotoFixedView
    :gutter="0"
    flatten-nested
    class="floto-admin-page"
    :class="{ 'floto-admin-page--fixed': removeScroll }"
  >
    <div class="flex flex-col overflow-x-hidden h-full">
      <!-- <AdminHeader
        :breadcrumb="breadcrumb"
        :description="pageDescription"
        :hide-breadcrumb="hideBreadcrumb"
      >
        <slot name="back-button">
          <FlotoBackButton v-if="backLink" :to="backLink" class="text-neutral-light mr-2" />
        </slot>
        <slot name="title">
          {{ pageTitle }}
        </slot>
        <template v-if="$slots.breadcrumb" v-slot:breadcrumb>
          <slot name="breadcrumb" />
        </template>
      </AdminHeader> -->
      <slot name="header-content" />
      <div class="mb-4" />
      <!-- <MDivider v-if="showDivider" class="mt-0" /> -->
      <div v-if="removeScroll" class="flex flex-1 flex-col min-h-0">
        <slot />
      </div>
      <FlotoScrollView v-else>
        <MRow :gutter="0" class="overflow-hidden flex-1">
          <MCol class="min-w-0 flex flex-1">
            <div class="w-full flex min-w-0">
              <slot />
            </div>
          </MCol>
        </MRow>
      </FlotoScrollView>
    </div>
  </FlotoFixedView>
</template>

<script setup>
// import AdminHeader from './admin-header.vue'

defineOptions({
  name: 'AdminPage',
})

// backLink / hideBreadcrumb / showDivider are inert while AdminHeader is commented
// out (mid-migration). Kept declared so callers' bindings are absorbed rather than
// leaking onto FlotoFixedView as fallthrough attrs; restore behavior when AdminHeader returns.
defineProps({
  backLink: { type: [String, Object], default: undefined },
  hideBreadcrumb: { type: Boolean, default: false },
  showDivider: { type: Boolean, default: true },
  removeScroll: { type: Boolean, default: false },
})
</script>
