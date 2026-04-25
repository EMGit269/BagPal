// 消息提示服务
let messageInstance = null;

// 显示消息提示
export const showMessage = (message, type = 'info', duration = 3000) => {
  // 清除之前的消息
  if (messageInstance) {
    clearTimeout(messageInstance);
  }
  
  // 创建消息元素
  const messageElement = document.createElement('div');
  messageElement.className = `message-toast ${type}`;
  messageElement.style.position = 'fixed';
  messageElement.style.top = '20px';
  messageElement.style.left = '50%';
  messageElement.style.transform = 'translateX(-50%)';
  messageElement.style.padding = '12px 24px';
  messageElement.style.borderRadius = '25px';
  messageElement.style.color = 'white';
  messageElement.style.fontSize = '14px';
  messageElement.style.fontWeight = '500';
  messageElement.style.zIndex = '9999';
  messageElement.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
  messageElement.style.animation = 'slideDown 0.3s ease-out, fadeOut 0.3s ease-in 2.7s';
  messageElement.style.animationFillMode = 'forwards';
  
  // 设置不同类型的背景色
  switch (type) {
    case 'success':
      messageElement.style.backgroundColor = '#4CAF50';
      break;
    case 'error':
    case 'delete':
      messageElement.style.backgroundColor = '#f44336';
      break;
    case 'warning':
      messageElement.style.backgroundColor = '#ff9800';
      break;
    default:
      messageElement.style.backgroundColor = '#2196F3';
  }
  
  // 添加内容
  messageElement.innerHTML = `
    <style>
      @keyframes slideDown {
        from {
          opacity: 0;
          transform: translateX(-50%) translateY(-20px);
        }
        to {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
      }
      @keyframes fadeOut {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
          transform: translateX(-50%) translateY(-20px);
        }
      }
    </style>
    <div class="message-content">${message}</div>
  `;
  
  // 添加到页面
  document.body.appendChild(messageElement);
  
  // 3秒后移除
  messageInstance = setTimeout(() => {
    if (messageElement.parentNode) {
      messageElement.parentNode.removeChild(messageElement);
    }
    messageInstance = null;
  }, duration);
};

// 显示成功消息
export const showSuccess = (message) => {
  showMessage(message, 'success');
};

// 显示错误消息
export const showError = (message) => {
  showMessage(message, 'error');
};

// 显示删除/移除相关消息 (红色)
export const showDelete = (message) => {
  showMessage(message, 'delete');
};

// 显示警告消息
export const showWarning = (message) => {
  showMessage(message, 'warning');
};

// 显示信息消息
export const showInfo = (message) => {
  showMessage(message, 'info');
};
