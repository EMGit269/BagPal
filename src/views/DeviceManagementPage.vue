<template>
  <div class="page-container">
    <div class="header">
      <button class="back-btn" @click="goBack">
        <span class="icon">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </span>
        返回
      </button>
      <h1 class="page-title">设备管理</h1>
      <div class="header-action"></div>
    </div>

    <main class="content">
      <!-- 蓝牙设备扫描区域 -->
      <section class="bluetooth-scan-section">
        <div class="section-card scan-card">
          <div class="card-header">
            <div class="card-header-left">
              <div class="bt-icon-wrapper">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6.5 6.5 17.5 17.5"></polyline>
                  <polyline points="6.5 17.5 17.5 6.5"></polyline>
                  <path d="M12 2v20"></path>
                  <path d="M17.5 6.5L12 2 12 12 17.5 17.5 12 22 12 12 6.5 6.5"></path>
                </svg>
              </div>
              <div>
                <h3>蓝牙设备发现</h3>
                <p class="subtitle">扫描并绑定设备</p>
              </div>
            </div>
            <div class="bt-status" :class="{ 'bt-active': isScanning }">
              <span class="bt-status-dot"></span>
              {{ isScanning ? '扫描中' : (bluetoothReady ? '就绪' : '未初始化') }}
            </div>
          </div>

          <button 
            class="scan-btn" 
            :class="{ 'scanning': isScanning }" 
            @click="startBluetoothScan"
            :disabled="isScanning"
          >
            <div class="scan-btn-icon">
              <svg v-if="!isScanning" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="1"></circle>
                <path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5"></path>
                <path d="M3.8 3.8c-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5"></path>
              </svg>
              <div v-else class="scan-spinner"></div>
            </div>
            <span>{{ isScanning ? `扫描中 (${scanCountdown}s)` : '开始扫描蓝牙设备' }}</span>
          </button>

          <!-- 扫描进度条 -->
          <div v-if="isScanning" class="scan-progress">
            <div class="scan-progress-bar" :style="{ width: scanProgress + '%' }"></div>
          </div>

          <!-- 发现的设备列表 -->
          <div v-if="discoveredDevices.length > 0" class="discovered-list">
            <div class="discovered-header">
              <span class="discovered-title">发现的设备</span>
              <span class="discovered-count">{{ discoveredDevices.length }} 台</span>
            </div>
            <div 
              v-for="device in discoveredDevices" 
              :key="device.deviceId"
              class="discovered-item"
              :class="{ 
                'is-esp32': device.isESP32, 
                'is-binding': bindingDeviceId === device.deviceId,
                'is-bound': isDeviceAlreadyBound(device.deviceId)
              }"
              @click="selectScannedDevice(device)"
            >
              <div class="discovered-item-left">
                <div class="discovered-icon" :class="{ 'esp32-icon': device.isESP32 }">
                  <svg v-if="device.isESP32" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                    <path d="M9 1v3"></path>
                    <path d="M15 1v3"></path>
                    <path d="M9 20v3"></path>
                    <path d="M15 20v3"></path>
                    <path d="M1 9h3"></path>
                    <path d="M1 15h3"></path>
                    <path d="M20 9h3"></path>
                    <path d="M20 15h3"></path>
                  </svg>
                  <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6.5 6.5 17.5 17.5"></polyline>
                    <polyline points="6.5 17.5 17.5 6.5"></polyline>
                    <path d="M12 2v20"></path>
                    <path d="M17.5 6.5L12 2 12 12 17.5 17.5 12 22 12 12 6.5 6.5"></path>
                  </svg>
                </div>
                <div class="discovered-info">
                  <div class="discovered-name">
                    {{ device.name }}
                    <span v-if="device.isESP32" class="esp32-badge">ESP32</span>
                  </div>
                  <div class="discovered-id">{{ formatId(device.deviceId) }}</div>
                </div>
              </div>
              <div class="discovered-item-right">
                <div class="rssi-indicator">
                  <div class="rssi-bars">
                    <div class="rssi-bar" :class="{ active: device.rssi > -90 }"></div>
                    <div class="rssi-bar" :class="{ active: device.rssi > -75 }"></div>
                    <div class="rssi-bar" :class="{ active: device.rssi > -60 }"></div>
                    <div class="rssi-bar" :class="{ active: device.rssi > -45 }"></div>
                  </div>
                  <span class="rssi-text">{{ device.rssi }}dBm</span>
                </div>
                <div class="bind-action">
                  <span v-if="isDeviceAlreadyBound(device.deviceId)" class="bound-label">已绑定</span>
                  <span v-else-if="bindingDeviceId === device.deviceId" class="binding-label">
                    <div class="mini-spinner"></div>
                    绑定中
                  </span>
                  <span v-else class="bind-label">绑定</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 扫描中空状态 -->
          <div v-else-if="isScanning" class="scan-empty-hint">
            <div class="ripple-container">
              <div class="ripple"></div>
              <div class="ripple delay-1"></div>
              <div class="ripple delay-2"></div>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="ripple-center-icon">
                <polyline points="6.5 6.5 17.5 17.5"></polyline>
                <polyline points="6.5 17.5 17.5 6.5"></polyline>
                <path d="M12 2v20"></path>
                <path d="M17.5 6.5L12 2 12 12 17.5 17.5 12 22 12 12 6.5 6.5"></path>
              </svg>
            </div>
            <p>正在搜索附近的蓝牙设备...</p>
            <span>请确保 ESP32-C3 设备已开启蓝牙</span>
          </div>

          <!-- 扫描完成无设备 -->
          <div v-else-if="hasScanCompleted && discoveredDevices.length === 0" class="scan-empty-result">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
            <p>未发现设备</p>
            <span>请检查 ESP32-C3 是否已通电并启用蓝牙广播</span>
          </div>
        </div>
      </section>

      <!-- 手动添加设备区域 -->
      <section class="add-device-section">
        <div class="section-card add-card">
          <div class="card-header" @click="toggleManualAdd">
            <div class="card-header-left">
              <h3>手动添加设备</h3>
            </div>
            <svg :class="['toggle-chevron', { 'rotated': showManualAdd }]" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 9l6 6 6-6"/>
            </svg>
          </div>
          <div class="manual-add-content" :class="{ 'is-expanded': showManualAdd }">
            <p class="subtitle">除蓝牙扫描外，也可手动输入设备信息</p>
            <div class="form-grid">
              <div class="input-group">
                <label>设备名称</label>
                <input type="text" v-model="newDevice.name" placeholder="例如：我的智能书包" />
              </div>
              <div class="input-group">
                <label>设备 ID</label>
                <input type="text" v-model="newDevice.id" placeholder="输入设备唯一编码" />
              </div>
            </div>
            <button class="primary-btn" @click="addDevice" :disabled="!newDevice.name || !newDevice.id">
              确认绑定
            </button>
          </div>
        </div>
      </section>

      <!-- 设备列表展示 -->
      <section class="devices-display-section">
        <div class="section-title-row">
          <h3>我的设备</h3>
          <span class="device-count">{{ devices.length }} 台绑定</span>
        </div>

        <div v-if="devices.length === 0" class="empty-state">
          <div class="empty-icon">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"></path></svg>
          </div>
          <p>暂无绑定的设备</p>
          <span class="empty-hint">请扫描蓝牙或在上方手动添加您的第一台设备</span>
        </div>

        <div v-else class="devices-grid">
          <div v-for="device in devices" :key="device.id" class="device-card" @click="goToDetail(device.id)">
            <div class="device-visual">
              <div class="device-icon" :class="{ 'bt-device-icon': device.bleDeviceId }">
                <svg v-if="device.bleDeviceId" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                  <path d="M9 1v3"></path>
                  <path d="M15 1v3"></path>
                  <path d="M9 20v3"></path>
                  <path d="M15 20v3"></path>
                  <path d="M1 9h3"></path>
                  <path d="M1 15h3"></path>
                  <path d="M20 9h3"></path>
                  <path d="M20 15h3"></path>
                </svg>
                <svg v-else viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
              </div>
            </div>
            <div class="device-details">
              <div class="device-name" @click.stop="renameDevice(device)" title="点击重命名">
                {{ device.name }}
                <span v-if="device.bleDeviceId" class="ble-badge">BLE</span>
              </div>
              <div class="device-id">ID: {{ formatId(device.id) }}</div>
            </div>
            <button class="card-delete-btn" @click.stop="showDeleteConfirm(device.id)" title="解除绑定">
              删除
            </button>
          </div>
        </div>
      </section>
    </main>

    <ConfirmDialog
      :visible="confirmDialog.visible"
      :title="confirmDialog.title"
      :message="confirmDialog.message"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
    <RenameDialog
      :visible="renameDialog.visible"
      :title="renameDialog.title"
      :value="renameDialog.value"
      @confirm="confirmRenameDevice"
      @cancel="renameDialog.visible = false"
    />
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { saveDevices, loadDevices, loadDeviceTags, saveDeviceTags } from '../services/fileService'
import { showError, showSuccess, showDelete, showWarning } from '../services/messageService'
import { bluetoothService } from '../services/bluetoothService'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import RenameDialog from '../components/RenameDialog.vue'

export default {
  name: 'DeviceManagementPage',
  components: { ConfirmDialog, RenameDialog },
  setup() {
    const router = useRouter()
    const devices = ref([])
    const newDevice = ref({ name: '', id: '' })
    const confirmDialog = ref({ visible: false, title: '确认解绑', message: '确定要解绑此设备吗？相关的标签配置也将被移除。', deleteId: null })
    const renameDialog = ref({ visible: false, title: '重命名设备', value: '', device: null })
    
    // 蓝牙扫描相关
    const isScanning = ref(false)
    const bluetoothReady = ref(false)
    const discoveredDevices = ref([])
    const scanCountdown = ref(10)
    const scanProgress = ref(0)
    const hasScanCompleted = ref(false)
    const bindingDeviceId = ref(null)
    const showManualAdd = ref(false)
    
    let scanTimer = null
    let countdownTimer = null
    
    onMounted(async () => {
      const loadedDevices = await loadDevices()
      if (loadedDevices) devices.value = loadedDevices
      
      // 初始化蓝牙
      try {
        const result = await bluetoothService.initBluetooth()
        bluetoothReady.value = result
      } catch (e) {
        console.warn('蓝牙初始化失败:', e)
        bluetoothReady.value = false
      }
    })
    
    onUnmounted(() => {
      if (scanTimer) clearInterval(scanTimer)
      if (countdownTimer) clearInterval(countdownTimer)
    })

    const goBack = () => router.push('/tag-management')
    
    const toggleManualAdd = () => {
      showManualAdd.value = !showManualAdd.value
    }
    
    // 开始蓝牙扫描
    const startBluetoothScan = async () => {
      if (isScanning.value) return
      
      // 重置状态
      discoveredDevices.value = []
      isScanning.value = true
      hasScanCompleted.value = false
      scanCountdown.value = 10
      scanProgress.value = 0
      
      // 初始化蓝牙 (如果未初始化)
      if (!bluetoothReady.value) {
        try {
          const result = await bluetoothService.initBluetooth()
          if (!result) {
            showError('蓝牙初始化失败，请检查蓝牙设置')
            isScanning.value = false
            return
          }
          bluetoothReady.value = true
        } catch (e) {
          showError('蓝牙不可用: ' + (e.message || '请检查设备蓝牙'))
          isScanning.value = false
          return
        }
      }
      
      // 启动倒计时和进度条
      const totalSeconds = 10
      const startTime = Date.now()
      countdownTimer = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000
        const remaining = Math.max(0, totalSeconds - elapsed)
        scanCountdown.value = Math.ceil(remaining)
        scanProgress.value = Math.min(100, (elapsed / totalSeconds) * 100)
        
        if (remaining <= 0) {
          clearInterval(countdownTimer)
        }
      }, 100)
      
      try {
        // 开始扫描
        const foundDevices = await bluetoothService.scanForDevices(
          totalSeconds * 1000,
          (device) => {
            // 实时回调 - 添加到列表
            const exists = discoveredDevices.value.find(d => d.deviceId === device.deviceId)
            if (!exists) {
              discoveredDevices.value.push(device)
              // ESP32设备或疑似开发板排在最前面
              discoveredDevices.value.sort((a, b) => {
                const aMatch = a.isESP32 ? 1 : 0;
                const bMatch = b.isESP32 ? 1 : 0;
                if (aMatch !== bMatch) return bMatch - aMatch;
                return b.rssi - a.rssi
              })
            }
          }
        )
        
        // 扫描完成
        // 扫描完成，显示所有设备但优化排序
        discoveredDevices.value = foundDevices.sort((a, b) => {
          const aMatch = a.isESP32 ? 1 : 0;
          const bMatch = b.isESP32 ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
          return b.rssi - a.rssi
        })
        
      } catch (error) {
        console.error('蓝牙扫描失败:', error)
        showError('蓝牙扫描失败: ' + (error.message || '未知错误'))
      } finally {
        isScanning.value = false
        hasScanCompleted.value = true
        scanProgress.value = 100
        if (countdownTimer) {
          clearInterval(countdownTimer)
          countdownTimer = null
        }
      }
    }
    
    // 检查设备是否已绑定
    const isDeviceAlreadyBound = (bleDeviceId) => {
      return devices.value.some(d => d.bleDeviceId === bleDeviceId || d.id === bleDeviceId)
    }
    
    // 选择扫描到的设备进行绑定
    const selectScannedDevice = async (device) => {
      if (isDeviceAlreadyBound(device.deviceId)) {
        showWarning('该设备已绑定')
        return
      }
      
      if (bindingDeviceId.value) return
      bindingDeviceId.value = device.deviceId
      
      try {
        // 尝试连接设备验证
        const connected = await bluetoothService.connectToDevice(device.deviceId)
        
        // 构建设备信息
        const deviceInfo = {
          name: device.name || 'ESP32-C3 Device',
          id: device.deviceId.substring(0, 17).toUpperCase(), // 使用BLE MAC地址作为ID
          bleDeviceId: device.deviceId,  // 保存完整的BLE设备ID
          bleName: device.name,
          rssi: device.rssi,
          isESP32: device.isESP32,
          boundAt: new Date().toISOString(),
          connectionVerified: connected
        }
        
        // 检查是否已存在
        if (devices.value.some(d => d.id === deviceInfo.id)) {
          showWarning('该设备ID已存在')
          bindingDeviceId.value = null
          return
        }
        
        devices.value.unshift(deviceInfo)
        await saveDevices(devices.value)
        
        if (connected) {
          showSuccess(`设备 "${device.name}" 已绑定并连接成功`)
        } else {
          showSuccess(`设备 "${device.name}" 已绑定（连接验证未完成）`)
        }
        
        // 断开连接（绑定只是记录设备信息，不保持长连接）
        if (connected) {
          await bluetoothService.disconnectDevice(device.deviceId)
        }
        
      } catch (error) {
        console.error('绑定设备失败:', error)
        showError('绑定失败: ' + (error.message || '请重试'))
      } finally {
        bindingDeviceId.value = null
      }
    }

    const addDevice = async () => {
      if (!newDevice.value.name || !newDevice.value.id) return
      if (devices.value.some(d => d.id === newDevice.value.id)) {
        showError('该设备ID已存在')
        return
      }
      devices.value.unshift({ ...newDevice.value })
      newDevice.value = { name: '', id: '' }
      await saveDevices(devices.value)
      showSuccess('设备绑定成功')
    }

    const renameDevice = (device) => {
      renameDialog.value = { visible: true, title: '重命名设备', value: device.name, device }
    }

    const confirmRenameDevice = async (newName) => {
      const device = renameDialog.value.device
      if (device && newName !== device.name) {
        device.name = newName
        await saveDevices(devices.value)
        showSuccess('已重命名')
      }
      renameDialog.value.visible = false
    }

    const showDeleteConfirm = (id) => {
      confirmDialog.value.deleteId = id
      confirmDialog.value.visible = true
    }

    const confirmDelete = async () => {
      const id = confirmDialog.value.deleteId
      devices.value = devices.value.filter(d => d.id !== id)
      const existingDeviceTags = await loadDeviceTags() || {}
      if (existingDeviceTags[id]) {
        delete existingDeviceTags[id]
        await saveDeviceTags(existingDeviceTags)
      }
      await saveDevices(devices.value)
      showDelete('设备已解绑')
      confirmDialog.value.visible = false
    }

    const cancelDelete = () => {
      confirmDialog.value.visible = false
    }

    const goToDetail = (id) => {
      router.push(`/tag-management/devices/${id}`)
    }

    const formatId = (id) => {
      if (!id) return '';
      return id.length > 12 ? id.substring(0, 6) + '...' + id.substring(id.length - 6) : id;
    }

    return { 
      devices, newDevice, goBack, addDevice, renameDevice, renameDialog, confirmRenameDevice, 
      confirmDialog, showDeleteConfirm, confirmDelete, cancelDelete, goToDetail,
      // 蓝牙扫描相关
      isScanning, bluetoothReady, discoveredDevices, scanCountdown, scanProgress,
      hasScanCompleted, bindingDeviceId, showManualAdd,
      startBluetoothScan, selectScannedDevice, isDeviceAlreadyBound, toggleManualAdd, formatId
    }
  }
}
</script>

<style scoped>
.page-container {
  width: 100%;
  margin: 0 auto;
  padding: 32px 24px 80px 24px;
  background-color: var(--bg-card);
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
  background-color: var(--bg-card);
  margin: -32px -24px 32px -24px;
  padding: 24px 24px 16px 24px;
}
.back-btn { display: flex; align-items: center; gap: 6px; padding: 8px 12px 8px 0; background: transparent; border: none; color: var(--text-muted); font-size: 14px; font-weight: 600; transition: all 0.2s; cursor: pointer; }
.back-btn:hover { color: var(--text-main); transform: translateX(-2px); }
.page-title { font-size: 20px; font-weight: 700; color: var(--text-main); margin: 0; }
.header-action { width: 80px; }

.content { display: flex; flex-direction: column; gap: 24px; }

/* ===== 蓝牙扫描区域样式 ===== */
.bluetooth-scan-section { }

.section-card { background: var(--bg-card); border-radius: 20px; padding: 24px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03); border: 1px solid var(--border-color); }
.scan-card { 
  background: var(--bg-page);
  border: 1px solid var(--border-color);
}

.card-header { 
  display: flex; 
  justify-content: space-between; 
  align-items: center; 
  margin-bottom: 20px;
}
.card-header-left { display: flex; align-items: center; gap: 14px; }
.card-header h3 { margin: 0; font-size: 17px; color: var(--text-main); font-weight: 800; }
.subtitle { margin: 2px 0 0; font-size: 12px; color: var(--text-muted); }

.bt-icon-wrapper {
  width: 44px;
  height: 44px;
  background: var(--primary);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #000;
  box-shadow: 0 4px 12px rgba(255, 214, 0, 0.25);
}

.bt-status {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 20px;
  background: var(--bg-card);
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
  transition: all 0.3s;
}
.bt-status.bt-active {
  background: #e8f5e9;
  color: #43a047;
}
.bt-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ddd;
  transition: all 0.3s;
}
.bt-active .bt-status-dot {
  background: #43a047;
  animation: pulse-dot 1.5s ease-in-out infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.3); }
}

/* 扫描按钮 */
.scan-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 16px 24px;
  background: var(--primary);
  color: #000;
  border: none;
  border-radius: 16px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 16px rgba(255, 214, 0, 0.3);
}
.scan-btn:hover:not(:disabled) {
  box-shadow: 0 6px 24px rgba(66, 133, 244, 0.4);
  transform: translateY(-1px);
}
.scan-btn:active:not(:disabled) {
  transform: translateY(0);
}
.scan-btn:disabled {
  cursor: not-allowed;
  opacity: 0.9;
}
.scan-btn.scanning {
  background: linear-gradient(135deg, #43a047 0%, #66bb6a 100%);
  box-shadow: 0 4px 16px rgba(67, 160, 71, 0.3);
}

.scan-btn-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.scan-spinner {
  width: 20px;
  height: 20px;
  border: 2.5px solid rgba(255, 255, 255, 0.3);
  border-top: 2.5px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 扫描进度条 */
.scan-progress {
  margin-top: 12px;
  height: 4px;
  background: rgba(66, 133, 244, 0.1);
  border-radius: 4px;
  overflow: hidden;
}
.scan-progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #4285f4, #5b9ef4, #4285f4);
  background-size: 200% 100%;
  border-radius: 4px;
  transition: width 0.15s ease-out;
  animation: shimmer 2s ease-in-out infinite;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* 发现设备列表 */
.discovered-list {
  margin-top: 20px;
}
.discovered-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding: 0 4px;
}
.discovered-title {
  font-size: 13px;
  font-weight: 700;
  color: #666;
}
.discovered-count {
  font-size: 12px;
  background: rgba(66, 133, 244, 0.1);
  color: #4285f4;
  padding: 3px 10px;
  border-radius: 20px;
  font-weight: 700;
}

.discovered-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px;
  background: var(--bg-page);
  border-radius: 16px;
  border: 1px solid var(--border-color);
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.discovered-item:hover {
  border-color: #4285f4;
  box-shadow: 0 4px 16px rgba(66, 133, 244, 0.1);
}
.discovered-item.is-esp32 {
  border-color: var(--border-color);
  background: var(--bg-card);
}
.discovered-item.is-esp32:hover {
  border-color: #4285f4;
  box-shadow: 0 4px 20px rgba(66, 133, 244, 0.15);
}
.discovered-item.is-bound {
  opacity: 0.6;
  cursor: default;
}
.discovered-item.is-binding {
  border-color: var(--primary);
  box-shadow: 0 4px 20px rgba(255, 214, 0, 0.15);
}

.discovered-item-left { display: flex; align-items: center; gap: 14px; flex: 1; min-width: 0; }
.discovered-item-right { display: flex; align-items: center; gap: 14px; flex-shrink: 0; }

.discovered-icon {
  width: 42px;
  height: 42px;
  background: var(--bg-page);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  flex-shrink: 0;
  transition: all 0.2s;
}
.discovered-icon.esp32-icon {
  background: var(--primary);
  color: #000;
}

.discovered-info { flex: 1; min-width: 0; }
.discovered-name {
  font-weight: 700;
  font-size: 14px;
  color: var(--text-main);
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.discovered-id {
  font-size: 11px;
  color: #aaa;
  font-family: 'Outfit', sans-serif;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.esp32-badge {
  display: inline-flex;
  padding: 1px 7px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 800;
  background: var(--primary);
  color: #000;
  letter-spacing: 0.3px;
  flex-shrink: 0;
}

/* 信号强度指示 */
.rssi-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}
.rssi-bars {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 16px;
}
.rssi-bar {
  width: 3px;
  background: #eee;
  border-radius: 2px;
  transition: all 0.3s;
}
.rssi-bar:nth-child(1) { height: 4px; }
.rssi-bar:nth-child(2) { height: 7px; }
.rssi-bar:nth-child(3) { height: 11px; }
.rssi-bar:nth-child(4) { height: 16px; }
.rssi-bar.active { background: #4285f4; }
.rssi-text { font-size: 9px; color: #bbb; font-weight: 600; }

/* 绑定操作标签 */
.bind-action { min-width: 48px; text-align: center; }
.bind-label {
  display: inline-block;
  padding: 6px 16px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  background: #ffd600;
  color: #000;
  transition: all 0.2s;
}
.discovered-item:hover .bind-label {
  box-shadow: 0 2px 8px rgba(255, 214, 0, 0.3);
}
.bound-label {
  display: inline-block;
  padding: 6px 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  background: #f5f5f5;
  color: #aaa;
}
.binding-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  background: #fffdf0;
  color: #d4a017;
}
.mini-spinner {
  width: 12px;
  height: 12px;
  border: 2px solid rgba(212, 160, 23, 0.2);
  border-top: 2px solid #d4a017;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

/* 扫描中动画 */
.scan-empty-hint {
  text-align: center;
  padding: 32px 16px;
}
.scan-empty-hint p {
  margin: 16px 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: #666;
}
.scan-empty-hint span {
  font-size: 12px;
  color: #aaa;
}

.ripple-container {
  width: 80px;
  height: 80px;
  position: relative;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ripple {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px solid rgba(66, 133, 244, 0.15);
  animation: ripple-expand 2s ease-out infinite;
}
.ripple.delay-1 { animation-delay: 0.6s; }
.ripple.delay-2 { animation-delay: 1.2s; }

@keyframes ripple-expand {
  0% { transform: scale(0.5); opacity: 1; }
  100% { transform: scale(2); opacity: 0; }
}

.ripple-center-icon {
  color: #4285f4;
  z-index: 1;
  animation: bt-pulse 2s ease-in-out infinite;
}
@keyframes bt-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* 扫描完成无结果 */
.scan-empty-result {
  text-align: center;
  padding: 32px 16px;
  color: #ccc;
}
.scan-empty-result p {
  margin: 12px 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: #999;
}
.scan-empty-result span {
  font-size: 12px;
  color: #ccc;
}

/* ===== 手动添加区域 ===== */
.add-card { background: linear-gradient(135deg, #ffffff 0%, #fafafa 100%); }
.add-card .card-header { cursor: pointer; margin-bottom: 0; }

.toggle-chevron {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  color: #bbb;
}
.toggle-chevron.rotated {
  transform: rotate(180deg);
}

.manual-add-content {
  max-height: 0;
  overflow: hidden;
  opacity: 0;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}
.manual-add-content.is-expanded {
  max-height: 300px;
  opacity: 1;
  margin-top: 16px;
}

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
.input-group label { display: block; font-size: 13px; font-weight: 600; color: #444; margin-bottom: 8px; }
.input-group input { width: 100%; padding: 12px 14px; border-radius: 10px; border: 1px solid #e5e5e5; background: #fff; font-size: 14px; transition: all 0.2s; box-sizing: border-box; }
.input-group input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(255, 214, 0, 0.15); outline: none; }

.primary-btn { width: 100%; padding: 14px; border-radius: 12px; background: var(--primary); color: #000000; border: none; font-weight: 800; font-size: 15px; cursor: pointer; transition: all 0.2s; }
.primary-btn:hover:not(:disabled) {  box-shadow: 0 4px 16px rgba(255, 214, 0, 0.3); }
.primary-btn:disabled { background: #eee; color: #aaa; cursor: not-allowed; }

/* ===== 设备列表 ===== */
.section-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.section-title-row h3 { font-size: 16px; color: #666; margin: 0; }
.device-count { font-size: 12px; background: #eee; padding: 4px 10px; border-radius: 20px; color: #888; }

.devices-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
.device-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  background: white;
  border-radius: 18px;
  border: 1px solid #f0f0f0;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  position: relative;
}

.device-card:hover { border-color: var(--primary);  box-shadow: 0 4px 12px rgba(255, 214, 0, 0.1); }

.device-visual { width: 48px; height: 48px; background: #f5f5f5; border-radius: 14px; display: flex; align-items: center; justify-content: center; color: #666; flex-shrink: 0; }
.device-icon { width: 48px; height: 48px; background: var(--primary); border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #000000; }
.device-icon.bt-device-icon {
  background: linear-gradient(135deg, #4285f4 0%, #5b9ef4 100%);
  color: white;
}
.device-details { flex: 1; min-width: 0; }
.device-name { 
  font-weight: 800; 
  font-size: 16px; 
  color: #1a1a1a; 
  margin-bottom: 2px; 
  cursor: pointer; 
  white-space: nowrap; 
  overflow: hidden; 
  text-overflow: ellipsis;
  display: flex;
  align-items: center;
  gap: 6px;
}
.device-name:active { opacity: 0.5; }
.device-id { font-size: 11px; color: #aaa; font-family: 'Outfit', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.ble-badge {
  display: inline-flex;
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 9px;
  font-weight: 800;
  background: linear-gradient(135deg, #4285f4 0%, #5b9ef4 100%);
  color: white;
  letter-spacing: 0.3px;
  flex-shrink: 0;
}

.card-delete-btn {
  padding: 6px 14px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  color: #e57373;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
}

.card-delete-btn:active {
  color: #f44336;
}

.empty-state { text-align: center; padding: 48px 24px; background: #fff; border-radius: 20px; border: 2px dashed #f0f0f0; color: #ddd; }
.empty-icon { margin-bottom: 12px; display: flex; justify-content: center; }
.empty-state p { margin: 0; font-weight: 600; color: #aaa; }
.empty-hint { font-size: 12px; color: #ccc; }

@media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; } .devices-grid { grid-template-columns: 1fr; } }
</style>