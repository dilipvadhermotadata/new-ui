<template>
  <FlotoScrollDropdown ref="dropdownRef" avoid-keyboard-navigation @show="handleShow">
    <template v-slot:trigger="triggerSlotData">
      <DropdownTrigger
        :toggle="triggerSlotData.toggle"
        as-input
        :selected-item="selectedItem"
        :placeholder="placeholder || t('select')"
        @reset="handleChange(undefined)"
      />
    </template>
    <div class="p-2 pb-0">
      <FlotoFormItem
        ref="searchBox"
        v-model="searchTerm"
        class="search-box"
        :auto-focus="false"
        :placeholder="t('search')"
      >
        <template v-slot:prefix>
          <MIcon name="search" />
        </template>
      </FlotoFormItem>
    </div>
    <div v-for="(group, key) in groupedOptions" :key="key">
      <MMenu
        :selected-keys="
          value && value.qualContext ? [`${value.qualContext}$#$${value.qualification}`] : undefined
        "
        :class="menuClass"
      >
        <MMenuItem :class="{ 'cursor-default': true, [menuItemSelectedClass]: true }">
          <h6 class="py-0 my-0">{{ tc(key) }}</h6>
        </MMenuItem>
        <MMenuItem
          v-for="item in group"
          :key="item.value"
          :class="{
            'scroll-dropdown-menu-item': true,
            [menuItemClass]: true,
            [menuItemDisabledClass]: item.disabled,
            [menuItemSelectedClass]:
              value &&
              value.qualContext &&
              item.value === `${value.qualContext}$#$${value.qualification}`,
            'value-active-item': Array.isArray(value)
              ? value.indexOf(item.key) >= 0
              : value === item.key,
          }"
          @click="handleChange(item.value)"
        >
          {{ item.label }}
        </MMenuItem>
      </MMenu>
    </div>
  </FlotoScrollDropdown>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DropdownTrigger from '@components/DropdownTrigger.vue'
import GroupBy from 'lodash/groupBy'
import { searchList } from '@utils/arr'

defineOptions({ name: 'QualificationInputDropdown' })

const props = defineProps({
  options: { type: Array, required: true },
  value: { type: Object, default: undefined },
  placeholder: { type: String, default: undefined },
})

const emit = defineEmits(['change'])

const { t, tc } = useI18n()

const dropdownRef = ref(null)
const searchBox = ref(null)
const searchTerm = ref('')

const menuClass = 'ant-dropdown-menu'
const menuItemClass = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'

const formatedOptions = computed(() => {
  return props.options.map((o) => ({
    ...o,
    value: `${o.groupName}$#$${o.value}`,
  }))
})

const groupedOptions = computed(() => {
  let col = formatedOptions.value
  if (searchTerm.value) {
    col = searchList(formatedOptions.value, searchTerm.value, 'label')
  }
  return GroupBy(col, 'groupName')
})

const selectedItem = computed(() => {
  if (formatedOptions.value.length && props.value && props.value.qualContext) {
    const option = (formatedOptions.value || []).find((p) => {
      const optionKey = p.value
      return optionKey === `${props.value.qualContext}$#$${props.value.qualification}`
    })
    return {
      ...(option || {}),
      ...(option
        ? {
            text: `${tc((option.groupName || '').replace('_fields', ''))} - ${option.label}`,
          }
        : {}),
    }
  }
  return undefined
})

const handleShow = () => {
  setTimeout(() => {
    searchBox.value && searchBox.value.focus()
  }, 200)
}

const handleChange = (value) => {
  if (value) {
    emit('change', {
      qualContext: value.split('$#$')[0],
      qualification: value.split('$#$')[1],
    })
    if (dropdownRef.value && typeof dropdownRef.value.hide === 'function') {
      dropdownRef.value.hide()
    }
  } else {
    emit('change', undefined)
  }
}
</script>
