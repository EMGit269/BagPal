<template>
  <div v-if="visible" class="message-toast" :class="type">
    <div class="message-content">
      {{ message }}
    </div>
  </div>
</template>

<script>
export default {
  name: 'MessageToast',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    message: {
      type: String,
      default: ''
    },
    type: {
      type: String,
      default: 'info',
      validator: (value) => ['info', 'success', 'error', 'warning'].includes(value)
    }
  }
}
</script>

<style scoped>
.message-toast {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 24px;
  border-radius: 25px;
  color: white;
  font-size: 14px;
  font-weight: 500;
  z-index: 9999;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  animation: slideDown 0.3s ease-out, fadeOut 0.3s ease-in 2.7s;
  animation-fill-mode: forwards;
}

.message-toast.info {
  background-color: #2196F3;
}

.message-toast.success {
  background-color: #4CAF50;
}

.message-toast.error {
  background-color: #f44336;
}

.message-toast.warning {
  background-color: #ff9800;
}

.message-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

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