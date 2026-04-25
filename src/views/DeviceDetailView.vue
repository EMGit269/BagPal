<template>
  <div class="page-container">
    <div class="header">
      <button class="back-btn" @click="goBack">
        <span class="icon">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </span>
        返回
      </button>
      <h1 class="page-title">标签绑定</h1>
      <div class="header-action"></div>
    </div>

    <main class="content">
      <!-- 设备信息 -->
      <div class="device-info">
        <div class="device-id">ID: {{ deviceId }}</div>
      </div>
      <!-- 标签管理 -->
      <section class="binding-section">
        <div class="section-title-row">
          <h3>标签关联管理</h3>
          <span class="badge" :class="{ 'has-active': deviceTags.length > 0 }">
            {{ deviceTags.length }} 个已关联
          </span>
        </div>

        <div class="section-card">
          <div v-if="globalTags.length === 0" class="empty-state mini">
            <div class="empty-icon">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            </div>
            <p>库中尚无标签，请先去添加</p>
          </div>
          
          <div v-else class="selection-grid">
            <div 
              v-for="tag in globalTags" 
              :key="tag.uid"
              class="selection-item"
              :class="{ 'is-selected': deviceTagUids.includes(tag.uid) }"
              @click="toggleTag(tag.uid)"
            >
              <div class="selection-status">
                <div class="status-dot"></div>
              </div>
              <div class="selection-info">
                <div class="tag-name">{{ tag.name }}</div>
                <div class="tag-uid">{{ tag.uid }}</div>
              </div>
              <div class="selection-action">
                <svg v-if="deviceTagUids.includes(tag.uid)" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 快捷操作 -->
      <section class="actions-section">
        <button class="scan-action-btn" @click="handleScan" :disabled="isScanning">
          <span class="btn-icon">
            <svg v-if="!isScanning" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="22" y1="22" x2="16.65" y2="16.65"></line>
            </svg>
            <div v-else class="mini-spinner-white"></div>
          </span>
          {{ isScanning ? '扫描中...' : '立即开启书包扫描' }}
        </button>

        <button class="primary-action-btn secondary" @click="copyConfig">
          <span class="btn-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
          </span>
          复制底座配置 JSON
        </button>
      </section>
    </main>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { loadDevices, loadDeviceTags, saveDeviceTags, loadGlobalTags } from '../services/fileService'
import { showSuccess, showDelete, showError, showWarning } from '../services/messageService'
import { bluetoothService } from '../services/bluetoothService'

export default {
  name: 'DeviceDetailView',
  props: {
    deviceId: {
      type: String,
      required: true
    }
  },
  setup(props) {
    const router = useRouter()
    const devices = ref([])
    const globalTags = ref([])
    const deviceTagUids = ref([])
    onMounted(async () => {
      const savedDevices = await loadDevices()
      const savedDeviceTags = await loadDeviceTags()
      const savedGlobalTags = await loadGlobalTags()
      
      if (savedDevices) devices.value = savedDevices
      if (savedGlobalTags) globalTags.value = savedGlobalTags
      if (savedDeviceTags) deviceTagUids.value = savedDeviceTags[props.deviceId] || []
      
      // 监听蓝牙数据
      window.addEventListener('esp32-data', handleEsp32Data)
      
      // 如果设备已连接，尝试开启通知
      const status = bluetoothService.getBluetoothStatus()
      if (status.connected && status.deviceId) {
        await bluetoothService.startListeningForData(status.deviceId)
      }
    })

    onUnmounted(() => {
      window.removeEventListener('esp32-data', handleEsp32Data)
    })

    const isScanning = ref(false)

    const handleEsp32Data = (event) => {
      const data = event.detail
      console.log('组件收到蓝牙数据:', data)
      isScanning.value = false
      
      if (data.status === 'success') {
        const itemCount = data.items ? data.items.length : 0
        if (itemCount > 0) {
          // 检查是否有我们库中的标签
          const foundUids = data.items.map(i => i.uid)
          const matchedTags = globalTags.value.filter(tag => foundUids.includes(tag.uid))
          
          let message = `扫描成功！发现 ${itemCount} 个标签。`
          if (matchedTags.length > 0) {
            message += `\n识别到物品: ${matchedTags.map(t => t.name).join(', ')}`
          }
          
          showSuccess(message)
          
          // 简单的弹窗显示详细信息
          alert(`书包扫描报告\n----------------\n状态: 正常\n识别物品数: ${itemCount}\n物品列表: ${matchedTags.length > 0 ? matchedTags.map(t => t.name).join(', ') : '未知物品'}\n设备ID: ${data.device_id || '未知'}`)
        } else {
          showWarning('扫描成功，但书包是空的')
          alert('书包扫描报告\n----------------\n未发现任何电子标签物品。')
        }
      } else {
        showError(`扫描失败: ${data.msg || '未知硬件错误'}`)
      }
    }

    const handleScan = async () => {
      isScanning.value = true
      const success = await bluetoothService.sendScanCommand()
      if (!success) {
        isScanning.value = false
      }
    }

    const saveData = async () => {
      const allDeviceTags = await loadDeviceTags() || {}
      allDeviceTags[props.deviceId] = [...deviceTagUids.value]
      await saveDeviceTags(allDeviceTags)
    }

    const deviceName = computed(() => {
      const device = devices.value.find(d => d.id === props.deviceId)
      return device ? device.name : props.deviceId
    })

    const deviceTags = computed(() => globalTags.value.filter(tag => deviceTagUids.value.includes(tag.uid)))

    const toggleTag = async (uid) => {
      const index = deviceTagUids.value.indexOf(uid)
      if (index === -1) {
        deviceTagUids.value.push(uid)
        showSuccess('绑定成功')
      } else {
        deviceTagUids.value.splice(index, 1)
        showDelete('已解绑')
      }
      await saveData()
    }

    const copyConfig = () => {
      const exportData = { 
        device_id: props.deviceId, 
        config_version: "1.0", 
        items: deviceTags.value.map(tag => ({ name: tag.name, uid: tag.uid })) 
      }
      navigator.clipboard.writeText(JSON.stringify(exportData, null, 2))
      showSuccess('配置已复制到剪贴板')
    }

    return { 
      globalTags, 
      deviceTagUids, 
      deviceTags, 
      deviceName, 
      goBack: () => router.push('/tag-management/devices'), 
      toggleTag, 
      copyConfig,
      handleScan,
      isScanning
    }
  }
}
</script>

<style scoped>
.page-container {
  width: 100%;
  margin: 0 auto;
  padding: 32px 24px 80px 24px;
  background-color: #ffffff;
  flex: 1;
  min-height: 0;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32px;
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: #ffffff;
  margin: -32px -24px 32px -24px;
  padding: 24px 24px 16px 24px;
}
.back-btn { display: flex; align-items: center; gap: 6px; padding: 8px 12px 8px 0; background: transparent; border: none; color: #666; font-size: 14px; font-weight: 600; transition: all 0.2s; cursor: pointer; }
.back-btn:hover { color: #1a1a1a; transform: translateX(-2px); }
.page-title { font-size: 18px; font-weight: 800; color: #1a1a1a; margin: 0; text-align: center; flex: 1; }
.header-action { width: 80px; }

.content { display: flex; flex-direction: column; gap: 24px; }

.device-info {
  padding: 0 0 16px 0;
}

.device-info .device-id {
  font-size: 12px;
  color: #999;
  font-family: 'Outfit', sans-serif;
}
.section-card { background: white; border-radius: 24px; padding: 12px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.02); border: 1px solid #f2f2f2; }
.section-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding: 0 4px; }
.section-title-row h3 { font-size: 16px; font-weight: 700; color: #1a1a1a; margin: 0; }
.badge { background: #f5f5f5; font-size: 11px; padding: 4px 12px; border-radius: 20px; color: #999; font-weight: 600; transition: all 0.3s; }
.badge.has-active { background: #fffbe6; color: #d4a017; }

.selection-grid { display: flex; flex-direction: column; gap: 4px; }
.selection-item { 
  display: flex; 
  align-items: center; 
  gap: 16px; 
  padding: 16px 20px; 
  background: transparent; 
  border-radius: 18px; 
  cursor: pointer; 
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}
.selection-item:active { transform: scale(0.98); background: #fafafa; }
.selection-item.is-selected { background: #fffdf2; }

.selection-status { width: 8px; height: 32px; display: flex; align-items: center; }
.status-dot { width: 4px; height: 4px; border-radius: 50%; background: #eee; transition: all 0.3s; }
.is-selected .status-dot { height: 16px; width: 4px; border-radius: 4px; background: #ffd600; }

.selection-info { flex: 1; min-width: 0; }
.selection-info .tag-name { font-weight: 700; font-size: 15px; color: #333; margin-bottom: 2px; }
.is-selected .selection-info .tag-name { color: #000; }
.selection-info .tag-uid { font-size: 12px; color: #bbb; font-family: 'Outfit', sans-serif; }

.selection-action { color: #ddd; transition: all 0.3s; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; }
.is-selected .selection-action { color: #ffd600; }

.primary-action-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 16px 24px;
  background: #f5f5f5;
  color: #666;
  border: none;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.primary-action-btn:active {
  transform: scale(0.97);
}

.scan-action-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 18px 24px;
  background: linear-gradient(135deg, #4285f4 0%, #34a853 100%);
  color: #ffffff;
  border: none;
  border-radius: 20px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 8px 20px rgba(66, 133, 244, 0.25);
  margin-bottom: 12px;
}

.scan-action-btn:active:not(:disabled) {
  transform: scale(0.96);
  box-shadow: 0 4px 10px rgba(66, 133, 244, 0.2);
}

.scan-action-btn:disabled {
  opacity: 0.8;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.mini-spinner-white {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffd600;
}

.toggle-icon svg { transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
.toggle-icon svg.rotated { transform: rotate(180deg); }

@media (max-width: 600px) { .selection-grid { grid-template-columns: 1fr; } .tags-grid { grid-template-columns: 1fr; } }
</style>