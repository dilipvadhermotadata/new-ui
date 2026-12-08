import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'

export function transformTelegramFromTicket(telegramfromticket) {
  return {
    id: telegramfromticket.id,
    clientId: telegramfromticket.clientId
      ? getDecryptedPassword(telegramfromticket.clientId)
      : undefined,
    enabled: !telegramfromticket.disabled,
  }
}

export function transformTelegramFromTicketForServer(telegramfromticket) {
  return {
    clientId: telegramfromticket.clientId
      ? getEncryptedPassword(telegramfromticket.clientId)
      : undefined,
    disabled: !telegramfromticket.enabled,
  }
}
