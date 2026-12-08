<template>
  <MRow class="px-2 flex-1 mb-4">
    <MCol :size="withSubmit ? 8 : 12">
      <MRow>
        <MCol :size="4">
          <div class="font-semibold">{{ tc('select_theme') }}</div>
          <FlotoFormItem id="color-picker" :validation-label="tc('select_theme')">
            <FlotoDropdownPicker
              :model-value="selectedColorPallette"
              :allow-clear="false"
              as-input
              :options="colorOptions"
              @update:model-value="handleColorChange"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoForm ref="formRef" @submit="handleFormSubmitted">
        <MRow
          v-for="(pallette, palletteKey) in defaultColorPaletteData"
          :key="palletteKey"
          :gutter="0"
        >
          <MCol v-for="(theme, themeKey) in pallette" :key="themeKey" :size="12" class="mb-4">
            <MRow :gutter="0" class="flex-1">
              <MCol :size="12">
                <h6>{{ tc(themeKey) }}</h6>
                <MDivider class="mt-0" />
              </MCol>
            </MRow>
            <MRow
              v-for="(group, groupKey) in GroupBy(theme, 'groupName')"
              :key="groupKey"
              :gutter="0"
              class="flex-1"
            >
              <MCol :size="12" class="mx-2 mb-1 !flex">
                <div class="font-semibold">{{ groupKey }}</div>
                <MTooltip>
                  <template #trigger>
                    <MIcon name="info-circle" class="mx-1 mb-0 text-primary" />
                  </template>
                  {{ tooltipText(groupKey) }}
                </MTooltip>
              </MCol>
              <MCol
                v-for="(item, key) in GroupBy(theme, 'groupName')[groupKey]"
                :key="key"
                :size="3"
              >
                <MRow v-if="showItem(item)" :gutter="0">
                  <MCol class="mx-2">
                    <FlotoFormItem
                      id="name-input"
                      :key="`${palletteKey}@@${themeKey}@@${item.key}`"
                      :label="item.title"
                      :placeholder="item.title"
                      rules="required"
                      v-model="formData[`${palletteKey}@@${themeKey}@@${item.key}`]"
                    >
                      <ColorPicker
                        :key="`${palletteKey}@@${themeKey}@@${item.key}`"
                        v-model="formData[`${palletteKey}@@${themeKey}@@${item.key}`]"
                        class="mx-1"
                        hide-arrow
                      >
                        <template #trigger>
                          <MInput
                            read-only
                            :value="formData[`${palletteKey}@@${themeKey}@@${item.key}`]"
                            :style="{
                              borderLeft: `20px solid ${
                                formData[`${palletteKey}@@${themeKey}@@${item.key}`]
                              } !important`,
                              borderColor: `${
                                formData[`${palletteKey}@@${themeKey}@@${item.key}`]
                              } !important`,
                            }"
                          />
                        </template>
                      </ColorPicker>
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
        <template #submit="{ submit }">
          <template v-if="withSubmit">
            <MDivider />
            <div class="text-right">
              <MButton id="create-update-btn" @click="submit">
                {{ tc('update') }}
              </MButton>
              <MButton id="preview-btn" variant="default" class="ml-2" @click="handlePreview">
                {{ tc('preview') }}
              </MButton>
              <MButton id="reset-btn" variant="default" class="ml-2" @click="handleReset">
                {{ tc('reset') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" variant="default" as-button>
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
          <!-- a comment-only slot makes MForm fall back to its own submit button -->
          <span v-else />
        </template>
      </FlotoForm>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, reactive, computed, watch, inject } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useBrandingMethods, useBrandingStore } from '@/state/branding/helpers'
import GroupBy from 'lodash/groupBy'
import CloneDeep from 'lodash/cloneDeep'
import ColorPicker from '@components/color-picker.vue'
import {
  blueMagentaColorPallette,
  greenColorPallette,
  redColorPallette,
  orangeColorPallette,
  blueColorPallette,
} from '../../helpers/color-pallette'
import {
  defaultColorPalette,
  transformColorPaletteForClient,
  transformColorPaletteForServer,
} from './utils'

defineOptions({ name: 'ThemeColorPalette' })

const props = defineProps({
  portal: { type: String, required: true },
  withSubmit: { type: Boolean, default: true },
  themeColorPalette: { type: [Object, String], default: undefined },
})

const emit = defineEmits(['change'])

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const brandingStore = useBrandingStore()
const branding = computed(() => brandingStore.branding)
const { updateBranding, fetchBranding } = useBrandingMethods()
const route = useRoute()
// Provided app-wide by FlotoThemeComponent (views/layouts/main.vue).
const themeComponentContext = inject('themeComponentContext', null)

const colorOptions = [
  { text: tc('blue_magenta'), key: 'blue_magenta', color: '#69568C' },
  { text: tc('green'), key: 'green', color: '#609E55' },
  { text: tc('red'), key: 'red', color: '#D20C40' },
  { text: tc('orange'), key: 'orange', color: '#F37123' },
  { text: tc('blue'), key: 'blue', color: '#009ddc' },
]

const colorPalletteValueMap = {
  blue_magenta: blueMagentaColorPallette,
  green: greenColorPallette,
  red: redColorPallette,
  orange: orangeColorPallette,
  blue: blueColorPallette,
}

const defaultColorPaletteData = defaultColorPalette

const formData = reactive({})
const isPreview = ref(false)
const selectedColorPallette = ref('')
const formRef = ref(null)

watch(
  () => branding.value?.themeColorPalette,
  (newValue) => {
    if (!props.withSubmit && props.themeColorPalette) {
      Object.assign(
        formData,
        props.themeColorPalette[props.portal] || CloneDeep(transformColorPaletteForClient())
      )
    } else {
      Object.assign(
        formData,
        (newValue || {})[props.portal] || CloneDeep(transformColorPaletteForClient())
      )
    }
  },
  { deep: true, immediate: true }
)

// emit a plain copy — formData is a reactive proxy the parent must not alias
watch(formData, () => emit('change', { ...formData }), { immediate: true })

function handleFormSubmitted() {
  const currentBranding = branding.value
  updateBranding({
    payload: {
      ...currentBranding,
      themeColorPalette: {
        ...((currentBranding || {}).themeColorPalette || {}),
        [props.portal]: { ...formData },
      },
    },
    msg: tc('theme'),
  })
    .then((data) => {
      fetchBranding()
      Object.assign(formData, data.themeColorPalette[props.portal])
    })
    .catch(() => {
      handleReset()
    })
}

function handlePreview() {
  isPreview.value = true
  const formattedValue = transformColorPaletteForServer({ ...formData })
  const encodedData = encodeURIComponent(btoa(JSON.stringify(formattedValue)))
  if (props.portal === 'support-portal') {
    window.open(`/support-portal/?colorpalette=${encodedData}`, '_blank')
  } else {
    window.open(`${route.path}?colorpalette=${encodedData}`, '_blank')
  }
}

function handleReset() {
  isPreview.value = false
  selectedColorPallette.value = ''
  Object.assign(formData, CloneDeep(transformColorPaletteForClient()))
  // Standalone admin theme page only (`withSubmit`). In the branding drawer this edits a
  // *different* portal's palette, so repainting would restyle the page being viewed.
  if (props.withSubmit) themeComponentContext?.updateThemeStyle()
}

function showItem(item) {
  return typeof item !== 'function'
}

function handleColorChange(val) {
  selectedColorPallette.value = val
  Object.assign(formData, colorPalletteValueMap[val])
}

function tooltipText(groupKey) {
  switch (groupKey) {
    case 'Primary':
      return t('primary_theme_title')
    case 'Secondary':
      return t('secondary_theme_title')
    case 'Neutral':
      return t('neutral_theme_title')
    default:
      return ''
  }
}

defineExpose({ handlePreview, handleReset })
</script>
