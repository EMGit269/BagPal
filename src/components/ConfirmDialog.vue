<template>
  <transition name="confirm-fade">
    <div v-if="visible" class="confirm-dialog-overlay" @click="cancel">
      <div class="confirm-dialog-card" @click.stop>
        <div class="confirm-icon-wrapper">
          <slot name="icon">
            <div class="default-info-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
            </div>
          </slot>
        </div>
        <div class="confirm-content">
          <h3 class="confirm-title">{{ title }}</h3>
          <p class="confirm-message">{{ message }}</p>
        </div>
        <div class="confirm-footer">
          <button class="action-btn cancel-btn" @click="cancel">
            {{ cancelText }}
          </button>
          <button class="action-btn confirm-btn" @click="confirm">
            {{ confirmText }}
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
export default {
  name: 'ConfirmDialog',
  props: {
    visible: { type: Boolean, default: false },
    title: { type: String, default: '确认操作' },
    message: { type: String, default: '确定要执行此操作吗？' },
    confirmText: { type: String, default: '确定' },
    cancelText: { type: String, default: '取消' }
  },
  emits: ['confirm', 'cancel'],
  setup(props, { emit }) {
    return {
      confirm: () => emit('confirm'),
      cancel: () => emit('cancel')
    }
  }
}
</script>

<style scoped>
.confirm-dialog-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
  padding: 20px;
}

.confirm-dialog-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 28px;
  width: 100%;
  max-width: 320px;
  padding: 32px 24px 24px;
  text-align: center;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  transform-origin: center;
  box-sizing: border-box;
}

.confirm-icon-wrapper {
  margin-bottom: 20px;
  display: flex;
  justify-content: center;
}

.default-info-icon {
  width: 56px;
  height: 56px;
  background: linear-gradient(135deg, #ffd600, #ffb300);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #000;
  box-shadow: 0 8px 20px rgba(255, 214, 0, 0.3);
}

.confirm-title {
  font-size: 20px;
  font-weight: 800;
  color: #111;
  margin: 0 0 10px;
  letter-spacing: -0.5px;
}

.confirm-message {
  font-size: 15px;
  line-height: 1.6;
  color: #666;
  margin: 0 0 28px;
  padding: 0 10px;
}

.confirm-footer {
  display: flex;
  gap: 12px;
}

.action-btn {
  flex: 1;
  padding: 14px;
  border-radius: 16px;
  font-size: 15px;
  font-weight: 700;
  border: none;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.cancel-btn {
  background: #f0f0f0;
  color: #666;
}

.cancel-btn:active {
  background: #e5e5e5;
  transform: scale(0.96);
}

.confirm-btn {
  background: #000;
  color: #fff;
}

.confirm-btn:active {
  background: #333;
  transform: scale(0.96);
}

/* Animations */
.confirm-fade-enter-active, .confirm-fade-leave-active {
  transition: opacity 0.3s ease;
}

.confirm-fade-enter-from, .confirm-fade-leave-to {
  opacity: 0;
}

.confirm-fade-enter-active .confirm-dialog-card {
  animation: dialog-bounce 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.confirm-fade-leave-active .confirm-dialog-card {
  transition: transform 0.2s ease, opacity 0.2s ease;
  transform: scale(0.9);
  opacity: 0;
}

@keyframes dialog-bounce {
  from { opacity: 0; transform: scale(0.8) translateY(20px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
</style>