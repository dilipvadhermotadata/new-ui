<template>
  <div
    role="listitem"
    class="flex flex-col service-catalog-item p-3 rounded bordered relative service-catalog-item-hover"
    :class="{ active }"
  >
    <div class="absolute top-0 end-0 mt-2 me-2 z-20 transition-opacity">
      <HoverAction v-if="!disabled" class="flex justify-end items-center item-action">
        <template v-slot="{ stickAction, unstickAction }">
          <span class="flex items-center">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  :aria-label="t('duplicate')"
                  class="icon-button button-neutral-lighter rounded"
                  variant="default"
                  :class="{
                    'text-neutral-light cursor-not-allowed': isCloning,
                  }"
                  @click="!isCloning && $emit('clone')"
                >
                  <MIcon
                    :id="`duplicate-btn-${service.name}`"
                    name="copy"
                    class="text-neutral-light"
                    size="lg"
                  />
                </MButton>
              </template>
              {{ t('duplicate') }}
            </MTooltip>
            <FlotoDeleteBtn
              :message="t('confirm_delete_item', { item: t('service') })"
              only-icon
              size="lg"
              @confirm="$emit('remove')"
              @trigger="persistHover(stickAction)"
              @cancel="unpersistHover(unstickAction)"
            />
          </span>
        </template>
      </HoverAction>
      <div v-else class="favourite-items item-action">
        <MTooltip v-if="loggedIn">
          <template v-slot:trigger>
            <a @click.stop.prevent="$emit('favourite')">
              <MIcon
                name="star"
                :type="isFavourite ? 'fas' : 'fal'"
                :class="isFavourite ? '!text-secondary-yellow' : '!text-light'"
              />
            </a>
          </template>
          {{ t('favourite') }}
        </MTooltip>
      </div>
    </div>
    <component
      :is="avoidRedirection ? 'div' : disabled ? 'FlotoLink' : 'div'"
      :aria-label="service.name"
      :tabindex="avoidRedirection ? '-1' : disabled ? '0' : '-1'"
      v-bind="
        disabled
          ? {
              to: modulesStore.getModuleRoute(
                isPortalLogin ? 'support-portal' : 'service-catalog',
                'request-service',
                {
                  params: {
                    id: service.id,
                    ...(searchTerm ? { searchTerm } : {}),
                    ...(filterType ? { filterType } : {}),
                  },
                }
              ),
            }
          : {}
      "
      class="cursor-pointer"
      @click="$emit('service-click', service)"
    >
      <div class="flex justify-start items-center w-full">
        <component
          :is="avoidRedirection ? 'div' : !disabled ? 'FlotoLink' : 'div'"
          :aria-label="service.name"
          tabindex="-1"
          class="flex items-center justify-center w-full"
          v-bind="
            !disabled
              ? {
                  to: modulesStore.getModuleRoute(
                    isPortalLogin ? 'support-portal' : 'service-catalog',
                    'edit',
                    {
                      params: {
                        id: service.id,
                        ...(searchTerm ? { searchTerm } : {}),
                        ...(filterType ? { filterType } : {}),
                      },
                    }
                  ),
                }
              : {}
          "
        >
          <div class="rounded bg-neutral-lightest p-2">
            <img loading="lazy" class="rounded" :src="service.image" height="32" width="32" />
          </div>
          <div class="flex flex-col justify-center ms-2 w-full max-w-[85%]">
            <MTooltip>
              <template v-slot:trigger>
                <h6 class="m-0 text-ellipsis text-start">
                  {{ service.name }}
                </h6>
              </template>
              {{ service.name }}
            </MTooltip>
            <div class="flex justify-between items-baseline w-full mt-1">
              <span class="text-neutral-light text-sm">
                {{ categoryName }}
              </span>
              <span v-if="service.amount" class="text-primary font-semibold whitespace-nowrap">
                {{ formatCurrency(service.amount, service.currencyId, 'code') }}
              </span>
            </div>
          </div>
        </component>
      </div>
    </component>
  </div>
</template>

<script setup>
defineOptions({ name: 'ServiceCatalogItem' })

import { ref, computed } from 'vue'
import HoverAction from '@/components/hoverable-action.vue'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { useAuthComputed } from '@/state/auth/helpers'
import { useCategoryComputed } from '@/state/category'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

const props = defineProps({
  service: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  avoidRedirection: { type: Boolean, default: false },
  isFavourite: { type: Boolean, default: false },
  searchTerm: { type: String, default: undefined },
  filterType: { type: String, default: undefined },
  isCloning: { type: Boolean, default: false },
})

const emit = defineEmits(['clone', 'remove', 'favourite', 'service-click'])

const active = ref(false)

// Use auth and category composables
const { loggedIn, isPortalLogin } = useAuthComputed()
const { getCategoriesByModule } = useCategoryComputed()
const modulesStore = useModulesStore()
const { t } = useI18n()

const serviceCatalogCategories = getCategoriesByModule.value(constants.SERVICE_CATALOG) || []

// Computed property for category name
const categoryName = computed(() => {
  const category = serviceCatalogCategories.find((c) => c.id === props.service.categoryId)
  return category ? category.name : '---'
})

// Methods
const persistHover = (fn) => {
  active.value = true
  fn()
}

const unpersistHover = (fn) => {
  active.value = false
  fn()
}

const { formatCurrency } = useCurrencyFormatter()
</script>

<style lang="less">
.item-action:not(.sticky-action) {
  opacity: 0;
  transition: opacity 0.2s;
}

.service-catalog-item-hover:hover .item-action:not(.sticky-action) {
  opacity: 1 !important;
}
</style>
