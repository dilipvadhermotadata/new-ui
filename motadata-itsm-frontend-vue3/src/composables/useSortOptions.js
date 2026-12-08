import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

export const SORT_TYPE = {
  NAME_ASC: 'name_asc',
  NAME_DESC: 'name_desc',
  DEFAULT: 'default',
}

const SORT_BY_MAP = {
  [SORT_TYPE.NAME_ASC]: '-name',
  [SORT_TYPE.NAME_DESC]: 'name',
}

export function useSortOptions() {
  const { t } = useI18n()

  const sortOptions = computed(() => [
    { text: `${t('name_atoz')}`, key: SORT_TYPE.NAME_ASC },
    { text: `${t('name_ztoa')}`, key: SORT_TYPE.NAME_DESC },
    { text: t('default'), key: SORT_TYPE.DEFAULT },
  ])

  // Maps a sort option key to the backend `sort_by` param (undefined for default)
  const getSortBy = (sortType) => SORT_BY_MAP[sortType]

  return { sortOptions, getSortBy }
}
