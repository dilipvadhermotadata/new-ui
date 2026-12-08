import { notification } from 'ant-design-vue'

let notificationKey = 1;

export function useNotifications() {
  return {
    successNotification: createNotification('success'),
    errorNotification: createNotification('error'),
    warningNotification: createNotification('warning'),
    infoNotification: createNotification('info')
  };
}

function createNotification(type) {
  if (!notification[type]) {
    throw new Error(`Notification of ${type} is not defined`);
  }

  return (options = {}) => {
    const globalOptions = {
      message: '',
      description: '',
      duration: 3,
      placement: 'topRight',
      onClose: null,
      key: notificationKey++,
      ...options
    };

    setTimeout(() => {
      const notificationElement = document.querySelector('.ant-notification span');
      if (notificationElement) {
        notificationElement.setAttribute('role', 'alert');
      }
    }, 0);

    return notification[type](globalOptions);
  };
}
