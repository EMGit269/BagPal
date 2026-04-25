<template>
  <div v-if="visible" class="rename-overlay" @click="cancel">
    <div class="rename-dialog" @click.stop>
      <div class="rename-header">
        <h3>{{ title }}</h3>
        <button class="close-btn" @click="cancel">✕</button>
      </div>
      <div class="rename-body">
        <input
          ref="inputRef"
          type="text"
          v-model="localValue"
          :placeholder="placeholder"
          @keyup.enter="confirm"
          class="rename-input"
        />
      </div>
      <div class="rename-footer">
        <button class="btn-cancel" @click="cancel">取消</button>
        <button class="btn-confirm" @click="confirm" :disabled="!localValue.trim()">确认</button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, watch, nextTick } from 'vue'

export default {
  name: 'RenameDialog',
  props: {
    visible: { type: Boolean, default: false },
    title: { type: String, default: '重命名' },
    value: { type: String, default: '' },
    placeholder: { type: String, default: '请输入新名称' }
  },
  emits: ['confirm', 'cancel'],
  setup(props, { emit }) {
    const localValue = ref('')
    const inputRef = ref(null)

    watch(() => props.visible, (val) => {
      if (val) {
        localValue.value = props.value
        nextTick(() => {
          inputRef.value?.focus()
          inputRef.value?.select()
        })
      }
    })

    const confirm = () => {
      if (localValue.value.trim()) {
        emit('confirm', localValue.value.trim())
      }
    }
    const cancel = () => emit('cancel')

    return { localValue, inputRef, confirm, cancel }
  }
}
</script>

<style scoped>
.rename-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  animation: overlayIn 0.2s ease;
}

@keyframes overlayIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.rename-dialog {
  background: #fff;
  border-radius: 20px;
  width: 85%;
  max-width: 340px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  animation: dialogIn 0.3s cubic-bezier(0.23, 1, 0.32, 1);
  overflow: hidden;
}

@keyframes dialogIn {
  from { opacity: 0; transform: scale(0.9) translateY(20px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.rename-header {
  padding: 20px 20px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.rename-header h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: #1a1a1a;
}

.close-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: #f5f5f5;
  color: #999;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.close-btn:active {
  background: #eee;
  color: #666;
}

.rename-body {
  padding: 16px 20px 8px;
}

.rename-input {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid #f0f0f0;
  border-radius: 14px;
  font-size: 16px;
  font-weight: 500;
  color: #1a1a1a;
  background: #fafafa;
  box-sizing: border-box;
  transition: all 0.2s;
  outline: none;
}

.rename-input:focus {
  border-color: #ffd600;
  background: #fff;
  box-shadow: 0 0 0 4px rgba(255, 214, 0, 0.12);
}

.rename-input::placeholder {
  color: #ccc;
}

.rename-footer {
  padding: 12px 20px 20px;
  display: flex;
  gap: 10px;
}

.rename-footer button {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background: #f5f5f5;
  color: #666;
}

.btn-cancel:active {
  background: #eee;
}

.btn-confirm {
  background: #ffd600;
  color: #000;
}

.btn-confirm:active {
  background: #ffc107;
}

.btn-confirm:disabled {
  background: #f0f0f0;
  color: #ccc;
  cursor: not-allowed;
}
</style>
