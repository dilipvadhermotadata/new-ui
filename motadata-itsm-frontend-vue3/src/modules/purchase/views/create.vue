<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <!-- Fixed Header Section -->
      <div class="flex-shrink-0">
        <MRow :gutter="0">
          <MCol :size="8">
            <FlotoPageHeader
              use-divider
              :back-link="getModuleRoute('purchase')"
              :title="`${t('create_purchase_order')}`"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton class="!mx-2" :loading="processing" type="submit" @click="submitForm">
                    {{ tc('create') }}
                  </MButton>
                  <FlotoLink
                    :to="getModuleRoute('purchase')"
                    as-button
                    variant="default"
                    class="mx-1"
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>

      <!-- Scrollable Content Section -->
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <div class="flex flex-col h-full">
            <MRow :gutter="0" class="px-2 flex-1">
              <MCol :size="8">
                <PurchaseForm
                  ref="formRef"
                  :default-value="defaultPurchase"
                  @submit="handleFormSubmitted"
                />
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { generateId } from '@utils/id'
import { useAuthStore } from '@state/auth/authStore'
import { useModules } from '@/composables/useModules'
import PurchaseForm from '../components/purchase-form.vue'
import { createApi } from '../purchase-api'
import { useI18n } from '@/composables/useI18n'

// Stores and router
const authStore = useAuthStore()
const router = useRouter()

// Composables
const { getModuleRoute } = useModules()
const { t, tc } = useI18n()

// State
const processing = ref(false)
const formRef = ref(null)

// Computed
const user = computed(() => authStore.user)
const defaultPurchase = computed(() => ({
  requesterId: user.value?.id,
  shippingAddress: {},
  billingAddress: {},
  copyToBilling: true,
  fieldValueDetails: {},
  signingAuthorities: [
    {
      guid: generateId(),
      signingPlace: '',
      signingAuthority: '',
    },
  ],
}))

// Methods
function submitForm() {
  formRef.value?.submit()
}

function handleFormSubmitted(purchase) {
  processing.value = true
  return createApi(purchase)
    .then((data) => {
      router.push(
        getModuleRoute('purchase', 'view', {
          params: { id: data.id },
        })
      )
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
