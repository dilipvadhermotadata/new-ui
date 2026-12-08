<template>
  <div class="flex flex-col flex-1 min-w-0 h-full">
    <div class="box-header flex justify-between items-center min-w-0">
      <div class="box-title flex pb-1">{{ tc('contact_us') }}</div>
      <!-- <div class="box-action">
        <MIcon name="headphone" size="2x" />
      </div> -->
    </div>
    <MDivider class="!mt-1 !my-4 !lightest" />
    <div class="flex flex-col">
      <div v-if="branding.contactNumber" class="flex items-center flex-1 pb-2">
        <div class="icon-container mb-2">
          <MIcon name="phone" size="lg" />
        </div>
        <div class="item-name items-center text-ellipsis" :title="branding.contactNumber">
          <a :href="`tel:${branding.contactNumber}`" class="ml-1 ltr-value">
            {{ branding.contactNumber }}
          </a>
        </div>
      </div>
      <div v-if="branding.email" class="flex items-center pb-2">
        <div class="icon-container">
          <MIcon name="envelope" size="lg" />
        </div>
        <div class="item-name items-center text-ellipsis" :title="branding.email">
          <a :href="`mailto:${branding.email}`" class="ml-1">
            {{ branding.email }}
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useBrandingComputed } from '@state/branding/helpers'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ContactUsCard',
})

// Composables
const { tc } = useI18n()
const { branding } = useBrandingComputed()
</script>

<style lang="less" scoped>
.box-header {
  & .box-title {
    font-size: 0.898rem;
    font-weight: 500;
    color: var(--primary-alt);
  }

  & .box-action {
    color: var(--primary);
  }
}

.icon-container {
  color: var(--primary-alt);
}

.item-name {
  padding-left: 0.25rem;
  padding-right: 0.25rem;

  a {
    color: var(--text-color);
  }
}
</style>
