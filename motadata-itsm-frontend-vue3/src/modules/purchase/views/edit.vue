<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <FlotoFixedView>
      <div class="flex flex-col h-full">
        <!-- Fixed Header Section -->
        <div class="flex-shrink-0">
          <MRow v-if="defaultPurchase" :gutter="0">
            <MCol :size="8">
              <FlotoPageHeader
                use-divider
                :back-link="
                  getModuleRoute('purchase', 'view', {
                    params: { id: defaultPurchase.id },
                  })
                "
                :title="`${t('edit_purchase_order')}`"
              >
                <template v-slot:after-title>
                  <div class="inline-flex justify-end">
                    <MButton :loading="processing" type="submit" class="mx-1" @click="submitForm">
                      {{ tc('update') }}
                    </MButton>
                    <FlotoLink
                      :to="
                        getModuleRoute('purchase', 'view', {
                          params: { id: defaultPurchase.id },
                        })
                      "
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
                    v-if="defaultPurchase"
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
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { generateId } from '@utils/id'
import { useAuthComputed } from '@state/auth/helpers'
import { useModules } from '@/composables/useModules'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import PurchaseForm from '../components/purchase-form.vue'
import { getApi, updateApi } from '../purchase-api'

// composables
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { PURCHASE } = Constants
const authComputed = useAuthComputed()
const { t, tc } = useI18n()

// state
const loading = ref(true)
const processing = ref(false)
const defaultPurchase = ref(null)
const formRef = ref(null)

// lifecycle
onMounted(() => {
  getApi(PURCHASE, route.params.id).then(
    (data) => {
      defaultPurchase.value = data
      if ((defaultPurchase.value.signingAuthorities || []).length <= 0) {
        defaultPurchase.value = {
          ...defaultPurchase.value,
          signingAuthorities: [
            {
              guid: generateId(),
              signingPlace: '',
              signingAuthority: '',
            },
          ],
        }
      }
      loading.value = false
    },
    () => router.replace({ name: '404' })
  )
})

// methods
const submitForm = () => {
  formRef.value.submit()
}

const handleFormSubmitted = (purchase) => {
  processing.value = true
  return updateApi(purchase)
    .then((data) => {
      router.push(
        getModuleRoute('purchase', 'view', {
          params: {
            id: data.id,
          },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
