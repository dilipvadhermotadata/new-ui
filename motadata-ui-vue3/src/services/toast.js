import { message } from 'ant-design-vue'

message.config({
  top: '10px',
  duration: 3,
  maxCount: 3
});

export function useToasts() {
  return {
    successToast: createToast('success'),
    errorToast: createToast('error'),
    warningToast: createToast('warning'),
    loadingToast: createToast('loading'),
    infoToast: createToast('info')
  };
}

function createToast(type) {
  if (!message[type]) {
    throw new Error(`Message of ${type} is not defined`);
  }

  let defaultDuration = type === 'loading' ? 0 : 3;

  return (content = '', duration = defaultDuration, onClose) => {
    message[type](content, duration, onClose);

    setTimeout(() => {
      const toastElement = document.querySelector('.ant-message-custom-content span');
      if (toastElement) {
        toastElement.setAttribute('role', 'alert');
      }
    }, 0);
  };
}
