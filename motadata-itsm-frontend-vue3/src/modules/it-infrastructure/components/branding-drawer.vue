<template>
  <FlotoAnchorLink :aria-label="tc('support_portal_branding')" @click="triggerAction">
    <slot name="trigger">
      <a class="mr-2">
        <MIcon name="medal" class="mr-2" />
      </a>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      width="70%"
      @cancel="handleDrawer"
      @hide="handleDrawer"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        {{ tc('support_portal_branding') }}
      </template>
      <div class="w-full mx-3">
        <div class="tabs flex flex-col h-100">
          <MAffix>
            <MTab v-model:activeKey="currentTabKey" size="small" class="affixed-tab">
              <MTabPane key="details" :tab="tc('details', 2)" />
              <MTabPane key="theme" :tab="tc('theme')" />
              <MTabPane key="static-pages" :tab="tc('static_pages')" />
            </MTab>
          </MAffix>
          <div class="my-4">
            <BrandingDetails
              v-if="currentTabKey === 'details'"
              v-model="formData"
              is-support-portal-config-drawer
              :with-submit="false"
            />
            <Theme
              v-if="currentTabKey === 'theme'"
              ref="themeRef"
              :with-submit="false"
              :theme-color-palette="formData.themeColorPalette"
              :portal="portal"
              @change="handleChange"
            />
            <StaticPages
              v-if="currentTabKey === 'static-pages'"
              ref="staticPagesRef"
              :with-submit="false"
              :model-value="formData.pagesCustomization"
              @update:model-value="handleStaticPageChange"
            />
          </div>
        </div>
      </div>

      <template v-slot:actions="{ submit, hide }">
        <MButton id="submit-btn" variant="primary" :loading="processing" @click="submit">
          {{ tc('update') }}
        </MButton>
        <template v-if="currentTabKey === 'theme'">
          <MButton id="preview-btn" class="mx-1" variant="default" @click="handlePreview">
            {{ tc('preview') }}
          </MButton>
          <MButton id="reset-btn" variant="default" class="mx-1" @click="handleReset">
            {{ tc('reset') }}
          </MButton>
        </template>
        <MButton
          v-if="currentTabKey === 'static-pages'"
          class="mx-1"
          variant="default"
          @click="() => handleRestToDefault()"
        >
          {{ tc('reset_to_default') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getBrandingByIdApi,
  updateBrandingByIdApi,
} from '@/modules/it-infrastructure/api/support-portal-crud-api'
import BrandingDetails from '@/modules/organization/views/branding-details.vue'
import Theme from '@/modules/organization/views/theme/theme.vue'
import StaticPages from '@/modules/organization/views/theme/static-pages.vue'

defineOptions({ name: 'BrandingDrawer' })

const props = defineProps({
  brandingId: { type: Number, required: true },
})

const emit = defineEmits(['trigger'])

const { tc } = useI18n()

const portal = 'support-portal'
const loading = ref(true)
const isDrawerOpen = ref(false)
const processing = ref(false)
const formData = ref({})
const currentTabKey = ref('details')
const themeRef = ref(null)
const staticPagesRef = ref(null)

function handleDrawer() {
  isDrawerOpen.value = false
  currentTabKey.value = 'details'
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    getBrandingByIdApi(props.brandingId).then((data) => {
      formData.value = data
      isDrawerOpen.value = true
    })
  }, 100)
}

function handleSubmit() {
  processing.value = true
  updateBrandingByIdApi(formData.value, props.brandingId)
    .then((data) => {
      handleDrawer()
    })
    .finally(() => {
      processing.value = false
    })
}

function handleChange(data) {
  formData.value.themeColorPalette = {
    ...formData.value.themeColorPalette,
    [portal]: data,
  }
}

function handleStaticPageChange(data) {
  formData.value = {
    ...formData.value,
    pagesCustomization: data,
  }
}

function handleRestToDefault() {
  staticPagesRef.value?.handleRestToDefault()
}

function handlePreview() {
  themeRef.value?.handlePreview()
}

function handleReset() {
  themeRef.value?.handleReset()
}
</script>
