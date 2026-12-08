import notification from 'ant-design-vue/es/notification'

export function useNotifications() {
  const errorNotification = (args = {}) => {
    return notification.error({
      message: 'Error',
      description: '',
      duration: 5,
      class: 'error-notification',
      ...args,
    })
  }

  const successNotification = (args = {}) => {
    return notification.success({
      message: 'Success',
      description: '',
      duration: 5,
      class: 'success-notification',
      ...args,
    })
  }

  const infoNotification = (args = {}) => {
    return notification.info({
      message: 'Info',
      description: '',
      duration: 5,
      class: 'info-notification',
      ...args,
    })
  }

  return {
    errorNotification,
    successNotification,
    infoNotification,
  }
}
