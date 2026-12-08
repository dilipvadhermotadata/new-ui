import { colors } from '@/utils/color'
import { getRootPluaralTranslator } from '@/utils/get-module-translator'
const __tc = getRootPluaralTranslator()

export default function projectStatus() {
  return [
    {
      id: 'open',
      key: 'open',
      text: __tc('open'),
      color: colors['secondary-yellow'],
    },
    {
      id: 'planning',
      key: 'planning',
      text: __tc('planning'),
      color: colors.primary,
    },
    {
      id: 'implementation',
      key: 'implementation',
      text: __tc('implementation'),
      color: colors.success,
    },
    {
      id: 'cancelled',
      key: 'cancelled',
      text: __tc('cancelled'),
      color: colors.error,
    },
    { id: 'closed', key: 'closed', text: __tc('closed'), color: colors.success },
  ]
}
