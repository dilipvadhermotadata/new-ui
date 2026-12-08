import { useI18n } from '@/composables/useI18n'

export const getDashboardAccessLevelOptions = () => {
  const { t } = useI18n()

  return [
    { id: 'public', key: 'public', text: t('public') },
    { id: 'private', key: 'private', text: t('private') },
    { id: 'restricted', key: 'restricted', text: t('restricted') },
  ]
}
