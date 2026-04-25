<template>
  <div class="page-container">
    <div class="header">
      <div class="header-main">
        <div class="header-left">
          <h1 class="brand">BagPal</h1>
          <p class="tagline">你的智能书包管家</p>
        </div>
        <div class="header-right">
          <div class="time-box">
            <p class="current-time">{{ currentTime }}</p>
            <p class="current-date">{{ currentDate }}</p>
          </div>
        </div>
      </div>
      <div class="header-bottom-info">
        <div class="info-item" v-if="weather">
          <span class="info-icon" style="font-size: 14px; line-height: 1;">
            {{ weather.weather[0].icon }}
          </span>
          <span>{{ Math.round(weather.main.temp) }}°C {{ weather.weather[0].description }}</span>
        </div>
        <div class="info-item" v-else>
          <span class="info-icon animate-pulse">☁️</span>
          <span>获取天气中...</span>
        </div>
        <div class="info-item">
          <span class="info-icon">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
          </span>
          <span>{{ locationText }}</span>
        </div>
      </div>
    </div>
    
    <main class="content">
      <!-- 快捷入口区 -->
      <section class="quick-actions-section animation-fade-in">
        <router-link to="/tag-management" class="quick-action-card">
          <div class="qa-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
          </div>
          <div class="qa-info">
            <h4>设备标签</h4>
            <p>硬件配置</p>
          </div>
        </router-link>
        
        <router-link to="/schedule" class="quick-action-card">
          <div class="qa-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          </div>
          <div class="qa-info">
            <h4>日程管理</h4>
            <p>检测目标</p>
          </div>
        </router-link>
      </section>

      <!-- 快速扫描区 -->
      <section class="scan-section animation-fade-in">
        <div 
          class="scan-card" 
          :class="{ 'drag-over': isDragOver }"
          @click="scanData(true)"
        >
          <div class="scan-card-top">
            <div class="scan-ring">
              <div class="scan-core">
                <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2"/></svg>
              </div>
            </div>
            <div class="scan-info">
              <h2 v-if="isDragOver">松开扫描重点</h2>
              <h2 v-else class="scan-title">
                {{ isScanning ? '扫描中...' : '立即扫描' }}
                <div v-if="isScanning" class="mini-spinner"></div>
              </h2>
              
              <p v-if="isDragOver">拖入日程后自动筛选</p>
              <p v-else-if="connectedDeviceName" :class="['connected-device-text', { 'is-online': isDeviceActuallyConnected }]">
                <span :class="['status-dot', isDeviceActuallyConnected ? 'online' : 'offline']"></span> 
                {{ isDeviceActuallyConnected ? '已连接: ' + connectedDeviceName : '设备未连接 (点击扫描重连)' }}
              </p>
              <p v-else>拖动行程至此处快速检测</p>
            </div>
          </div>
          
          <div class="priority-status-container" :class="{ 'is-expanded': !isDragOver && currentPriorityTags.length > 0 && rfidData }">
            <div class="priority-status-wrapper">
              <div class="priority-extended-header">本次重点检测</div>
              <div class="priority-status-pills">
                <span v-for="tagUid in currentPriorityTags" :key="tagUid" class="priority-pill" :class="getPriorityTagStatus(tagUid) ? 'pill-present' : 'pill-missing'">
                  {{ getTagName(tagUid) }} 
                  <svg v-if="getPriorityTagStatus(tagUid)" viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 2px;"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  <svg v-else viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 2px;"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 自动扫描信息 -->
        <div v-if="lastAutoScan" class="auto-scan-info">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          最近自动检测：{{ lastAutoScan.time }} | 由 "{{ lastAutoScan.title }}" 触发 ({{ lastAutoScan.location }})
        </div>
      </section>

      <!-- 近期日程 -->
      <section class="recent-schedules-section" v-if="recentSchedules.length > 0">
        <div class="section-header">
          <h3>近期日程</h3>
          <div style="display: flex; gap: 8px;">
            <router-link to="/scan-logs" class="see-all" style="background: #f0f0f0; color: #666;">扫描日志</router-link>
            <router-link to="/schedule" class="see-all">全部</router-link>
          </div>
        </div>
        <div class="recent-grid">
          <div 
             v-for="s in recentSchedules" 
             :key="s.id" 
             class="recent-card" 
             :class="{ 'is-dragging': activeDragId === s.id }"
             :style="activeDragId === s.id ? `transform: translate(${dragPos.x}px, ${dragPos.y}px) rotate(${dragPos.x * 0.05}deg); z-index: 50; transition: none;` : `transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);`"
             @mousedown="handleDragStart($event, s)"
             @touchstart="handleDragStart($event, s)"
             @click="handleCardClick($event, s.id)"
          >
            <div class="recent-top-right">
              <span class="recent-type-icon">
                <svg v-if="s.type === 'specific'" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                <svg v-else-if="s.type === 'cycle'" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 1l4 4-4 4"></path><path d="M3 11V9a4 4 0 014-4h14"></path><path d="M7 23l-4-4 4-4"></path><path d="M21 13v2a4 4 0 01-4 4H3"></path></svg>
                <svg v-else viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"></path><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
              </span>
              <span class="recent-type-text">{{ getTypeText(s) }}</span>
            </div>
            <div class="recent-main">
              <div class="recent-title">{{ s.title }}</div>
              <div class="recent-time">{{ s.type === 'specific' ? s.date : '' }} {{ s.time }}</div>
              <div class="recent-tags" v-if="s.targetTags && s.targetTags.length" @click.stop>
                <div 
                  v-for="uid in s.targetTags" 
                  :key="uid" 
                  class="recent-tag-chip"
                  :class="{ 'is-missing': rfidData && lastScannedScheduleId === s.id && !getPriorityTagStatus(uid) }"
                >
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:2px"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
                  {{ getTagName(uid) }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 当前状态汇总 -->
      <section class="status-summary" v-if="rfidData">
        <div class="device-info-card">
          <div class="device-header">
            <div class="device-name">
              <span class="dot"></span>
              {{ rfidData.device_name || '未知设备' }}
            </div>
            <div class="current-device-text">当前设备</div>
          </div>
          <div class="device-meta">
            <span class="meta-item"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg> UID: {{ rfidData.device_id }}</span>
            <span class="meta-item"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> 更新: {{ rfidData.scan_time }}</span>
          </div>

          <div class="stats-grid">
            <div class="stat-item">
              <span class="stat-label">总计物品</span>
              <span class="stat-val">{{ rfidData.summary.total }}</span>
            </div>
            <div class="stat-item highlight">
              <span class="stat-label">已检测到</span>
              <span class="stat-val">{{ rfidData.summary.present_count }}</span>
            </div>
            <div class="stat-item warning" v-if="rfidData.summary.missing_count > 0">
              <span class="stat-label">未检测到</span>
              <span class="stat-val">{{ rfidData.summary.missing_count }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 物品列表 -->
      <section class="items-section" v-if="rfidData">
        <div class="section-header">
          <h3>物品详情</h3>
          <div class="sort-trigger" @click="toggleDropdown">
            <span>{{ getSortOptionLabel(sortOption) }}</span>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>
            
            <div v-if="dropdownOpen" class="sort-menu">
              <div 
                v-for="option in sortOptions" 
                :key="option.value"
                class="sort-menu-item"
                :class="{ active: sortOption === option.value }"
                @click.stop="selectOption(option.value)"
              >
                {{ option.label }}
              </div>
            </div>
          </div>
        </div>

        <div class="items-grid">
          <div 
            v-for="item in sortedItems" 
            :key="item.uid"
            class="item-card"
            :class="{ 'is-missing': !item.present, 'is-priority': currentPriorityTags.includes(item.uid) }"
          >
            <div class="item-visual" :style="item.image ? { padding: 0 } : {}">
              <img v-if="item.image" :src="item.image" class="item-image-preview" />
              <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="icon-grey"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
            </div>
            <div class="item-info">
              <div class="name-row">
                <span class="item-name">
                  {{ item.name }}
                </span>
                <span :class="['status-dot', item.present ? 'present' : 'missing']" :title="item.present ? '已检测到' : '未检测到'">
                </span>
              </div>
              <div class="item-uid">{{ item.uid }}</div>
            </div>
          </div>
        </div>
      </section>

      <section class="empty-state-home" v-else>
        <div class="empty-visual">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity: 0.3"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"></path></svg>
        </div>
        <p style="color: var(--text-muted); font-weight: 600;">尚未扫描设备，请点击上方按钮开始</p>
      </section>
    </main>

    <!-- 扫描结果弹窗 -->
    <div v-if="showResultPopup" class="modal-overlay" @click="showResultPopup = false">
      <div class="modal-content scan-result-modal" @click.stop>
        <div class="modal-header">
          <div class="header-icon success" v-if="rfidData && rfidData.summary.missing_count === 0">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
          </div>
          <div class="header-icon warning" v-else-if="rfidData && rfidData.summary.missing_count > 0">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
          </div>
          <div class="header-icon info" v-else>
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          </div>
          <h3>扫描完成</h3>
          <p v-if="rfidData">{{ rfidData.summary.missing_count === 0 ? '所有物品已就绪，可以出发！' : `有 ${rfidData.summary.missing_count} 件物品未找到` }}</p>
        </div>
        <div class="modal-body" v-if="rfidData">
          <div class="result-stats">
            <div class="result-stat-item">
              <span class="val">{{ rfidData.summary.total }}</span>
              <span class="lab">总计</span>
            </div>
            <div class="result-stat-item present">
              <span class="val">{{ rfidData.summary.present_count }}</span>
              <span class="lab">获得</span>
            </div>
            <div class="result-stat-item missing" v-if="rfidData.summary.missing_count > 0">
              <span class="val">{{ rfidData.summary.missing_count }}</span>
              <span class="lab">缺失</span>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="modal-btn primary" @click="showResultPopup = false">查看详情</button>
        </div>
      </div>
    </div>

    <!-- 错误报告弹窗 (用户要求使用弹窗返回错误) -->
    <div v-if="showErrorPopup" class="modal-overlay" @click="showErrorPopup = false">
      <div class="modal-content error-modal" @click.stop>
        <div class="modal-header">
          <div class="header-icon warning">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
          </div>
          <h3>通信失败</h3>
          <p>由于以下原因，App 无法与挂件完成交互：</p>
        </div>
        <div class="modal-body">
          <div class="error-detail-box">
             {{ errorMessage }}
          </div>
          <div class="error-advice">
            <p>💡 建议排查方案：</p>
            <ul>
              <li>检查挂件是否通电且就在手机附近</li>
              <li>确保手机系统蓝牙设置中**已忘记**该设备</li>
              <li>尝试关闭并重新开启手机蓝牙</li>
            </ul>
          </div>
        </div>
        <div class="modal-footer">
          <button class="modal-btn" @click="showErrorPopup = false">返回检查</button>
        </div>
      </div>
    </div>

  </div>
</template>

<script>
import { Geolocation } from '@capacitor/geolocation'
import { NativeGeocoder } from '@capgo/nativegeocoder'
import { LocalNotifications } from '@capacitor/local-notifications'
import { ref, computed, onMounted, onUnmounted, onActivated } from 'vue'
import { useDateTime } from '../services/dateTimeService'
import { useRouter } from 'vue-router'
import { loadDevices, readDataFromFile, saveDataToFile, loadDeviceTags, loadGlobalTags } from '../services/fileService'
import { showSuccess, showError, showWarning, showInfo } from '../services/messageService'
import { getWeatherForDisplay } from '../services/weatherService'
import { bluetoothService } from '../services/bluetoothService'

export default {
  name: 'HomeView',
  setup() {
    const router = useRouter()
    const rfidData = ref(null)
    const { currentDate, currentTime } = useDateTime()
    const DEV_DATA_FILE = 'dev_data.json'
    const CURRENT_DATA_FILE = 'current_dev_data.json'
    const isScanning = ref(false)
    const isAutoScan = ref(false)
    const showResultPopup = ref(false)
    const showErrorPopup = ref(false)
    const errorMessage = ref('')
    const connectedDeviceName = ref('')
    
    const isDeviceActuallyConnected = ref(false)

    // 获取已连接设备的名称
    const updateConnectedDeviceText = async () => {
      try {
        const savedDevices = await loadDevices() || [];
        const currentId = localStorage.getItem('last_esp32_id');
        
        if (currentId) {
          const device = savedDevices.find(d => d.id === currentId);
          connectedDeviceName.value = device ? device.name : currentId;
          
          // 检查真实连接
          const isConnected = await bluetoothService.checkActualConnection(currentId);
          isDeviceActuallyConnected.value = isConnected;
          
          if (!isConnected) {
             // 如果未物理连接，也可以尝试简单 ping 一下或不做处理，
             // 这里主要反映系统层面的连接
          }
        } else {
          connectedDeviceName.value = '';
          isDeviceActuallyConnected.value = false;
        }
      } catch (e) {
        console.error('获取关联设备失败', e);
        isDeviceActuallyConnected.value = false;
      }
    }

    const triggerError = (msg) => {
      errorMessage.value = msg
      showErrorPopup.value = true
    }
    
    const locationText = ref('定位中...')
    let locationPromise = null

    const fetchLocation = async () => {
      // 如果已经在定位中了，直接返回当前的 Promise 等待其完成
      if (locationPromise) return locationPromise

      locationPromise = (async () => {
        // 默认位置：南京坐标
        let lat = 32.0603
        let lon = 118.7969
        let isFallback = false
        let simplifiedQuery = "南京 玄武" // 预设一个简化的查询词

        // 提取核心天气获取逻辑
        const fetchWeatherData = async (latitude, longitude, textQuery = null) => {
          try {
            // 优先通过经纬度获取
            let weatherData = await getWeatherForDisplay(`${longitude.toFixed(2)},${latitude.toFixed(2)}`)
            
            // 如果经纬度查询失败（某些偏僻位置），尝试使用简化的文字关键词查询
            if (!weatherData && textQuery) {
              console.log(`经纬度查询无果，尝试文字查询: ${textQuery}`)
              weatherData = await getWeatherForDisplay(textQuery)
            }

            if (weatherData) {
              weather.value = weatherData
            }
          } catch (weatherErr) {
            console.error('Weather fetch failed', weatherErr)
          }
        }

        try {
          const hasPerm = await Geolocation.checkPermissions()
          if (hasPerm.location !== 'granted') {
            const req = await Geolocation.requestPermissions()
            if (req.location !== 'granted') {
              isFallback = true
              locationText.value = '未授权定位'
              await fetchWeatherData(lat, lon, simplifiedQuery)
              return
            }
          }

          const pos = await Geolocation.getCurrentPosition({ timeout: 5000 })
          lat = pos.coords.latitude
          lon = pos.coords.longitude
          isFallback = false
          
          // 尝试反向地理编码
          try {
            const res = await NativeGeocoder.reverseGeocode({
              latitude: lat,
              longitude: lon,
              useLocale: true,
              maxResults: 1
            })
            if (res && res.addresses && res.addresses.length > 0) {
              const addr = res.addresses[0]
              // 用于展示的完整地址：包含路名
              const fullAddress = [addr.locality, addr.subLocality, addr.thoroughfare].filter(Boolean).join(' ')
              // 用于天气的简化关键词：仅城市+地区
              simplifiedQuery = [addr.locality, addr.subLocality].filter(Boolean).join(' ')
              
              if (fullAddress) {
                locationText.value = fullAddress.length > 14 ? fullAddress.substring(0, 14) + '...' : fullAddress
              }
            } else {
              // 虽然成功但没拿到具体地址，先保持经纬度
              locationText.value = `${lat.toFixed(2)}, ${lon.toFixed(2)}`
            }
          } catch (nativeErr) {
            console.warn('NativeGeocoder failed:', nativeErr)
            // 如果原生反向地理编码失败，暂时显示经纬度，后续通过天气 API 的城市名尝试修复
            locationText.value = `${lat.toFixed(2)}, ${lon.toFixed(2)}`
          }

          // 调用天气服务 (传入经纬度 + 备选的简化查询词)
          await fetchWeatherData(lat, lon, simplifiedQuery)
          
          // 兜底策略：如果经过上面的操作还显示的是经纬度，且天气服务拿到了城市名，则用更友好的城市名替换
          if (locationText.value.includes(',') && weather.value?.cityName) {
            locationText.value = weather.value.cityName
          }

        } catch (e) {
          console.error('定位逻辑异常:', e)
          isFallback = true
          locationText.value = '定位失败 (使用默认)'
          await fetchWeatherData(lat, lon, simplifiedQuery)
        }
      })()

      try {
        await locationPromise
      } finally {
        locationPromise = null
      }
      return locationText.value
    }

    const weather = ref(null)
    const sortOption = ref('noSignalFirst')
    const globalTags = ref([])
    const isDragOver = ref(false)
    const currentPriorityTags = ref([])
    const lastScannedScheduleId = ref(null)
    const dropdownOpen = ref(false)
    const sortOptions = [
      { value: 'noSignalFirst', label: '优先显示未检测' },
      { value: 'detectedFirst', label: '优先显示已检测' },
      { value: 'nameAsc', label: '按名称A-Z' }
    ]

    const SCHEDULES_FILE = 'schedules.json'
    const schedules = ref([])

    const lastAutoScan = ref(null)
    const lastMinute = ref('')

    const checkAutoScan = async () => {
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const dateStr = `${year}-${month}-${day}`
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

      // 不再物理删除，改由 computed 属性在视图层过滤
      // const initialCount = schedules.value.length
      // schedules.value = schedules.value.filter(s => {
      //   if (s.type === 'specific') {
      //     const sTime = new Date(`${s.date} ${s.time}`).getTime()
      //     if (now.getTime() - sTime > 60 * 60 * 1000) return false
      //   }
      //   return true
      // })
      // if (schedules.value.length !== initialCount) {
      //   await saveDataToFile(SCHEDULES_FILE, schedules.value)
      // }

      const parseTimeMinutes = (tStr) => {
        if (!tStr) return 0;
        const [h, m] = tStr.split(':').map(Number);
        return h * 60 + m;
      }
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      for (const s of schedules.value) {
        let isMatch = false
        
        if (s.type === 'specific') {
          if (s.date && s.time) {
            const eventTime = new Date(`${s.date}T${s.time}:00`);
            const triggerTime = new Date(eventTime.getTime() - (parseInt(s.reminder) || 0) * 60000);
            if (now.getFullYear() === triggerTime.getFullYear() && 
                now.getMonth() === triggerTime.getMonth() && 
                now.getDate() === triggerTime.getDate() && 
                now.getHours() === triggerTime.getHours() && 
                now.getMinutes() === triggerTime.getMinutes()) {
              isMatch = true;
            }
          }
        } else if (s.type === 'cycle') {
          if (s.time && s.weekDays) {
            const sTimeMins = parseTimeMinutes(s.time);
            const reminderMins = parseInt(s.reminder) || 0;
            let eventDay = now.getDay();
            
            let checkMins = nowMinutes + reminderMins;
            if (checkMins >= 1440) {
              checkMins -= 1440;
              eventDay = (eventDay + 1) % 7;
            }
            if (checkMins === sTimeMins && s.weekDays.includes(String(eventDay))) {
              isMatch = true;
            }
          }
        } else if (s.type === 'travel') {
          if (s.startDate <= dateStr && s.endDate >= dateStr && s.startTime && s.endTime) {
            const startMins = parseTimeMinutes(s.startTime);
            const endMins = parseTimeMinutes(s.endTime);
            if (nowMinutes >= startMins && nowMinutes <= endMins) {
              const interval = parseInt(s.detectionInterval) || 30;
              if ((nowMinutes - startMins) % interval === 0) {
                isMatch = true;
              }
            }
          }
        }

        if (isMatch) {
          if (!lastAutoScan.value || lastAutoScan.value.scheduleId !== s.id || lastAutoScan.value.timeStr !== timeStr) {
            if (s.targetTags && s.targetTags.length > 0) {
              currentPriorityTags.value = [...s.targetTags]
            } else {
              currentPriorityTags.value = []
            }
            lastScannedScheduleId.value = s.id
            await scanData(false, true)
            lastAutoScan.value = {
              scheduleId: s.id,
              title: s.title,
              time: `${dateStr} ${timeStr}`,
              timeStr: timeStr,
              location: locationText.value
            }
            
            try {
              const summary = rfidData.value?.summary
              if (summary) {
                // Save scan result
                s.scanResult = {
                  present_count: summary.present_count,
                  missing_count: summary.missing_count,
                  time: `${dateStr} ${timeStr}`,
                  items: rfidData.value.items.map(i => ({ uid: i.uid, present: i.present }))
                }
                if (s.type === 'specific') {
                  s.hasBeenScanned = true
                }
                await saveDataToFile(SCHEDULES_FILE, schedules.value)

                const missingText = summary.missing_count > 0 
                  ? `【警报】有 ${summary.missing_count} 件重点物品未检测到，请注意检查！`
                  : `扫描完成，全部重点物品就绪 (${summary.present_count}件)`
                
                await LocalNotifications.schedule({
                  notifications: [{
                    title: `[自动检测] ${s.title}`,
                    body: missingText,
                    id: Math.floor(Math.random() * 100000),
                    schedule: { at: new Date(Date.now() + 1000) }
                  }]
                })
              }
            } catch (notifyErr) {
              console.log('Local notification or save failed', notifyErr)
            }
          }
        }
      }
    }

    // 每分钟检查一次自动扫描
    const checkMinuteChange = () => {
      const now = new Date()
      const minStr = `${now.getHours()}:${now.getMinutes()}`
      if (minStr !== lastMinute.value) {
        lastMinute.value = minStr
        checkAutoScan()
      }
    }
    
    // 启动分钟检查定时器
    let minuteInterval = null
    onMounted(() => {
      minuteInterval = setInterval(checkMinuteChange, 1000)
    })
    
    onUnmounted(() => {
      if (minuteInterval) {
        clearInterval(minuteInterval)
      }
    })

    const loadSchedules = async () => {
      const data = await readDataFromFile(SCHEDULES_FILE)
      if (Array.isArray(data)) {
        schedules.value = data
      } else {
        schedules.value = []
      }
    }

    const recentSchedules = computed(() => {
      const now = new Date()
      return [...schedules.value]
        .filter(s => {
          if (s.type === 'specific') {
            const sTime = new Date(`${s.date} ${s.time}`).getTime()
            // 如果单次日程过期超过 1 小时，首页不再展示
            if (now.getTime() - sTime > 60 * 60 * 1000) return false
          }
          return true
        })
        .sort((a, b) => {
          if (a.type === 'specific' && b.type === 'specific') {
            return new Date(`${a.date} ${a.time}`) - new Date(`${b.date} ${b.time}`)
          }
          return a.type === 'specific' ? -1 : 1
        })
        .slice(0, 2)
    })

    const getTypeText = (s) => {
      if (s.type === 'travel') {
        const mins = parseInt(s.detectionInterval) || 30
        const intervalStr = mins < 60 ? `${mins}分` : `${mins / 60}小`
        return `行程·${intervalStr}`
      }
      return { specific: '单次', cycle: '周期' }[s.type]
    }

    const toggleDropdown = () => dropdownOpen.value = !dropdownOpen.value
    const selectOption = (value) => {
      sortOption.value = value
      dropdownOpen.value = false
    }
    const getSortOptionLabel = (val) => sortOptions.find(o => o.value === val)?.label

    const loadGlobalTagsData = async () => {
      const gTags = await loadGlobalTags()
      if (gTags) globalTags.value = gTags
    }

    const getTagName = (uid) => {
      const tag = globalTags.value.find(t => t.uid === uid)
      return tag ? tag.name : '未知标签'
    }

    const activeDragId = ref(null)
    const dragPos = ref({ x: 0, y: 0 })
    const dragStart = ref({ x: 0, y: 0 })
    const wasDragged = ref(false)

    const handleDragStart = (e, s) => {
      // Prevent highlighting text or firing native HTML5 dragging
      if (e.type === 'mousedown') {
        e.preventDefault()
      }
      
      const touch = e.touches ? e.touches[0] : e
      activeDragId.value = s.id
      dragPos.value = { x: 0, y: 0 }
      dragStart.value = { x: touch.clientX, y: touch.clientY }
      wasDragged.value = false

      const handleMove = (ev) => {
        if (ev.type === 'touchmove') ev.preventDefault()
        
        const t = ev.touches ? ev.touches[0] : ev
        dragPos.value = {
          x: t.clientX - dragStart.value.x,
          y: t.clientY - dragStart.value.y
        }
        
        const scanCard = document.querySelector('.scan-card')
        if (scanCard) {
          const rect = scanCard.getBoundingClientRect()
          const hoverX = t.clientX
          const hoverY = t.clientY
          if (hoverX >= rect.left && hoverX <= rect.right && hoverY >= rect.top && hoverY <= rect.bottom) {
            isDragOver.value = true
          } else {
            isDragOver.value = false
          }
        }
      }

      const handleEnd = async () => {
        const dist = Math.sqrt(dragPos.value.x ** 2 + dragPos.value.y ** 2)
        if (dist > 5) wasDragged.value = true

        const droppedOnTarget = isDragOver.value

        if (droppedOnTarget) {
          isDragOver.value = false
          if (s.targetTags && s.targetTags.length > 0) {
            currentPriorityTags.value = [...s.targetTags]
          } else {
            currentPriorityTags.value = []
          }
          lastScannedScheduleId.value = s.id
        }

        // MUST clear drag state immediately so it doesn't get stuck visually
        activeDragId.value = null
        dragPos.value = { x: 0, y: 0 }

        document.removeEventListener('mousemove', handleMove)
        document.removeEventListener('mouseup', handleEnd)
        document.removeEventListener('touchmove', handleMove)
        document.removeEventListener('touchend', handleEnd)

        // Then execute scan after UI reflects the drop
        if (droppedOnTarget) {
          await scanData(false, false)
        }
      }

      document.addEventListener('mousemove', handleMove)
      document.addEventListener('mouseup', handleEnd)
      document.addEventListener('touchmove', handleMove, { passive: false })
      document.addEventListener('touchend', handleEnd)
    }

    const handleCardClick = (e, id) => {
      if (wasDragged.value) {
        wasDragged.value = false
        return
      }
      router.push(`/edit-schedule/${id}`)
    }

    const getPriorityTagStatus = (uid) => {
      if (!rfidData.value) return false
      const item = rfidData.value.items.find(i => i.uid === uid)
      return item ? item.present : false
    }

    const parseBLEData = async (bleJson) => {
      try {
        const deviceTags = await loadDeviceTags() || {}
        const globalTags = await loadGlobalTags() || []
        const devices = await loadDevices() || []
        
        // 自动提取UID列表
        const detectedUids = bleJson.items ? bleJson.items.map(item => item.uid) : []
        const deviceId = bleJson.device_id || 'UNKNOWN'
        
        const items = []
        // 获取该设备绑定的所有标签
        const deviceBoundTags = deviceTags[deviceId] || []
        
        // 如果设备没有绑定的标签，尝试寻找全局标签
        if (deviceBoundTags.length === 0) {
          globalTags.forEach(tag => {
            items.push({ name: tag.name, uid: tag.uid, present: detectedUids.includes(tag.uid), image: tag.image })
          })
        } else {
          deviceBoundTags.forEach(tagUid => {
            const tag = globalTags.find(t => t.uid === tagUid)
            if (tag) {
              items.push({ name: tag.name, uid: tag.uid, present: detectedUids.includes(tag.uid), image: tag.image })
            }
          })
        }

        // 处理那些被扫描到但没在绑定列表里的标签
        detectedUids.forEach(uid => {
          if (!items.find(i => i.uid === uid)) {
            const globalTag = globalTags.find(t => t.uid === uid)
            if (globalTag) {
              items.push({ 
                name: globalTag.name, 
                uid: uid, 
                present: true,
                isStranger: false,
                image: globalTag.image
              })
            }
          }
        })
        
        const device = devices.find(d => d.id === deviceId || d.bleDeviceId === deviceId)
        const now = new Date()
        const pad = (n) => n.toString().padStart(2, '0')
        
        rfidData.value = {
          device_name: device?.name || '智能书包挂件',
          device_id: deviceId,
          scan_time: `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
          summary: {
            total: items.length,
            present_count: items.filter(i => i.present).length,
            missing_count: items.filter(i => !i.present && !i.isStranger).length
          },
          items: items.sort((a, b) => (b.present ? 1 : 0) - (a.present ? 1 : 0))
        }

        // 保存日志
        let logs = await readDataFromFile('scan_logs.json') || []
        let schedInfo = null
        if (lastScannedScheduleId.value) {
            const s = schedules.value.find(x => x.id === lastScannedScheduleId.value)
            if (s) {
              schedInfo = { id: s.id, type: s.type, title: s.title, hasBeenScanned: s.hasBeenScanned }
              // Record result onto the schedule itself natively here
              s.scanResult = {
                present_count: rfidData.value.summary.present_count,
                missing_count: rfidData.value.summary.missing_count,
                time: rfidData.value.scan_time,
                items: rfidData.value.items.map(i => ({ uid: i.uid, present: i.present }))
              }
              await saveDataToFile(SCHEDULES_FILE, schedules.value)
            }
        }
        
        logs.unshift({
            id: Date.now().toString() + Math.random().toString(36).slice(2,6),
            isAuto: false, // 这里的 isAuto 会在外部被重写
            schedule: schedInfo,
            time: rfidData.value.scan_time,
            location: locationText.value,
            summary: rfidData.value.summary,
            items: rfidData.value.items
        })
        await saveDataToFile('scan_logs.json', logs)
        
        return true
      } catch (e) {
        console.error('BLE数据解析失败', e)
        return false
      }
    }

    const parseMockData = async (content) => {
      try {
        const mock = JSON.parse(content)
        await parseBLEData(mock)
      } catch (e) {
        showError('模拟数据解析失败')
      }
    }

    const scanData = async (clearPriority = true, isAuto = false) => {
      if (isScanning.value) return
      
      console.log('--- 开始执行 scanData ---');
      showInfo(isAuto ? '正在触发自动扫描...' : '正在准备扫描...')

      // 解决自动扫描时定位尚未就绪的问题
      if (isAuto && (locationText.value === '定位中...' || locationPromise)) {
        await fetchLocation()
      }

      if (clearPriority === true) {
        currentPriorityTags.value = []
        lastScannedScheduleId.value = null
      }

      // Clear the previous scan result from the interface immediately
      rfidData.value = null
      
      // 不再在前端强制校验连接状态，交由 sendScanCommand 自动处理/报错
      isScanning.value = true
      isAutoScan.value = isAuto
      
      // 容错保护
      const safetyTimer = setTimeout(() => {
        if (isScanning.value) {
          isScanning.value = false;
        }
      }, 10000);

      try {
        const bluetoothResult = await bluetoothService.sendScanCommand()
        await updateConnectedDeviceText() // 扫描操作后立即刷新连接状态显示
        if (!bluetoothResult) {
          isScanning.value = false
          clearTimeout(safetyTimer);
          return
        }

        setTimeout(() => {
          if (isScanning.value) {
            isScanning.value = false;
            showWarning('响应超时');
          }
        }, 8000);
      } catch (err) {
        isScanning.value = false;
        clearTimeout(safetyTimer);
      }
    }

    const sortedItems = computed(() => {
      if (!rfidData.value) return []
      return [...rfidData.value.items].sort((a, b) => {
        const aPrio = currentPriorityTags.value.includes(a.uid) ? 1 : 0
        const bPrio = currentPriorityTags.value.includes(b.uid) ? 1 : 0
        if (aPrio !== bPrio) return bPrio - aPrio
        
        if (sortOption.value === 'noSignalFirst') return (a.present ? 1 : 0) - (b.present ? 1 : 0)
        if (sortOption.value === 'detectedFirst') return (b.present ? 1 : 0) - (a.present ? 1 : 0)
        return a.name.localeCompare(b.name)
      })
    })

    onMounted(async () => {
      try {
        await LocalNotifications.requestPermissions()
      } catch (e) { console.log('Notification permission error', e) }
      
      // 初始化蓝牙服务
      await bluetoothService.initBluetooth()
      await updateConnectedDeviceText() // 更新设备显示
      
      // 添加ESP32数据接收事件监听器
      if (typeof window !== 'undefined') {
        window.addEventListener('esp32-data', handleESP32Data);
      }
      
      await loadGlobalTagsData()
      await loadSchedules()
      fetchLocation()
    })

    onActivated(async () => {
      await loadSchedules()
      await loadGlobalTagsData()
      await updateConnectedDeviceText()
    })

    onUnmounted(() => {
      // 移除事件监听器
      if (typeof window !== 'undefined') {
        window.removeEventListener('esp32-data', handleESP32Data);
      }
    })

    // 处理ESP32返回的数据
    const handleESP32Data = async (event) => {
      const data = event.detail;
      console.log('收到ESP32原始数据通知:', data);
      
      isScanning.value = false;

      if (data && data.status === 'success') {
        const result = await parseBLEData(data);
        if (result && rfidData.value) {
          const summary = rfidData.value.summary;
          
          // 如果是自动扫描，只在有缺失物品时显示弹窗，或者始终显示（遵从用户要求）
          showResultPopup.value = true;
          showSuccess(isAutoScan.value ? '自动检测完成' : '扫描成功');

          // 发送手机通知
          try {
            const title = isAutoScan.value ? '🎒 自动扫描报告' : '🎒 扫描报告';
            const body = summary.missing_count > 0 
              ? `有 ${summary.missing_count} 件物品未检测到，请检查！`
              : `所有物品已就绪 (${summary.total}件)`;

            await LocalNotifications.schedule({
              notifications: [{
                title: title,
                body: body,
                id: Math.floor(Math.random() * 100000),
                schedule: { at: new Date(Date.now() + 500) }
              }]
            });
          } catch (e) {
            console.error('发送通知失败', e);
          }
        }
      } else if (data && data.status === 'error') {
        triggerError(data.msg || '未知错误');
      }
    }

    return { 
      rfidData, currentDate, currentTime, weather, locationText,
      sortOption, dropdownOpen, sortOptions, sortedItems,
      toggleDropdown, selectOption, getSortOptionLabel, scanData,
      recentSchedules, getTypeText, getTagName, getPriorityTagStatus,
      activeDragId, dragPos, handleDragStart, handleCardClick,
      isDragOver, currentPriorityTags, lastAutoScan, lastScannedScheduleId,
      isScanning, showResultPopup, showErrorPopup, errorMessage,
      connectedDeviceName, isDeviceActuallyConnected
    }
  }
}
</script>

<style scoped>
.page-container {
  width: 100%;
  margin: 0 auto;
  padding: 32px 24px;
  background-color: var(--bg-card);
  flex: 1;
  min-height: 0;
}


.header-bottom-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
  padding-top: 12px;
  border-top: 1px dotted var(--border-color);
  width: 100%;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.animate-pulse {
  animation: animate-pulse 1.5s infinite ease-in-out;
}

@keyframes animate-pulse {
  0%, 100% { opacity: 0.4; transform: scale(0.92); }
  50% { opacity: 1; transform: scale(1.05); }
}

.info-icon {
  display: flex;
  color: #aaa;
}


/* Scan Section */
.scan-section { margin-bottom: 40px; }

.quick-actions-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 24px;
}
.quick-action-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--bg-card);
  padding: 16px;
  border-radius: 20px;
  text-decoration: none;
  box-shadow: 0 4px 15px rgba(0,0,0,0.03);
  border: 1px solid var(--border-color);
  transition: all 0.2s;
}
.quick-action-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0,0,0,0.06);
  border-color: var(--primary);
}
.qa-icon {
  width: 40px;
  height: 40px;
  background: transparent;
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.qa-info h4 {
  margin: 0 0 2px 0;
  font-size: 14px;
  font-weight: 800;
  color: var(--text-main);
}
.qa-info p {
  margin: 0;
  font-size: 10px;
  color: var(--text-muted);
  font-weight: 600;
}

.scan-card {
  background: var(--bg-card);
  border-radius: 32px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 30px rgba(0,0,0,0.04);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all 0.3s;
}

.scan-card-top {
  display: flex;
  align-items: flex-start;
  gap: 24px;
  width: 100%;
}

.scan-card.drag-over {
  border-color: var(--primary);
  background: var(--bg-page);
  transform: scale(1.02);
  box-shadow: 0 12px 40px var(--primary);
}

.scan-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
}

.mini-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--border-color);
  border-top: 2px solid var(--text-main);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.connected-device-text {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px !important;
  color: var(--text-muted) !important;
  font-weight: 500;
}

.connected-device-text.is-online {
  color: #4CAF50 !important;
}

.status-dot.online {
  width: 6px;
  height: 6px;
  background-color: #4CAF50;
  border-radius: 50%;
  box-shadow: 0 0 4px rgba(76, 175, 80, 0.4);
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.priority-status-container {
  display: grid;
  grid-template-rows: 0fr;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  margin-top: 0;
  opacity: 0;
}

.priority-status-container.is-expanded {
  grid-template-rows: 1fr;
  margin-top: 8px;
  opacity: 1;
}

.priority-status-wrapper {
  min-height: 0;
  overflow: hidden;
}

.priority-status-container.is-expanded .priority-status-wrapper {
  border-top: 1px dashed var(--border-color);
  margin-top: 8px;
  padding-top: 8px;
}

.priority-extended-header {
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 700;
  margin-bottom: 6px;
  text-align: left;
}

.priority-status-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-start;
  /* removing margin-top so we don't disrupt overflow sizing */
}

.priority-pill {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 6px;
  letter-spacing: 0.5px;
}

.priority-pill.pill-present {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}

.priority-pill.pill-missing {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}

.scan-card:hover {  border-color: var(--primary); }

.scan-ring {
  width: 72px;
  height: 72px;
  background: var(--primary);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #000000; /* Pure Black */
  box-shadow: 0 8px 32px var(--primary);
}

.scan-info {
  margin-top: 14px; /* perfectly centers initial text block with the 72px scan-ring */
  flex: 1;
  text-align: left;
}

.scan-info h2 { font-size: 20px; font-weight: 900; color: var(--text-main); margin: 0; text-align: left; }
.scan-info p { margin: 4px 0 0; font-size: 14px; color: var(--text-muted); text-align: left; }

/* Status Summary */
.status-summary { margin-bottom: 32px; }

.device-info-card {
  background: var(--bg-card);
  border-radius: 24px;
  padding: 16px 20px;
  margin-bottom: 20px;
  border: 1px solid var(--border-color);
  box-shadow: 0 10px 30px rgba(0,0,0,0.04);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.device-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.device-name {
  font-size: 16px;
  font-weight: 900;
  color: var(--text-main);
  display: flex;
  align-items: center;
  gap: 10px;
}

.dot { width: 8px; height: 8px; background: var(--primary); border-radius: 50%; box-shadow: 0 0 8px var(--primary); }

.current-device-text {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
}

.device-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 4px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 500;
  font-family: 'Outfit', sans-serif;
  letter-spacing: 0.5px;
}

.stats-grid { 
  display: grid; 
  grid-template-columns: repeat(3, 1fr); 
  gap: 12px; 
  margin-top: 12px; 
  padding-top: 16px; 
  border-top: 1px solid var(--border-color); 
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.stat-label { display: block; font-size: 11px; color: var(--text-muted); font-weight: 600; }
.stat-val { font-size: 26px; font-weight: 900; color: var(--text-main); margin-top: 2px; }

.stat-item.highlight .stat-val { color: #ffd600; }
.stat-item.warning .stat-val { color: #f44336; }

/* Recent Schedules */
.recent-schedules-section { margin-bottom: 32px; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.section-header h3 { font-size: 18px; font-weight: 800; color: var(--text-main); margin: 0; }
.see-all { font-size: 13px; color: #000000; font-weight: 800; text-decoration: none; padding: 4px 14px; background: var(--primary); border-radius: 20px; transition: all 0.2s; border: none; }
.see-all:hover { transform: scale(1.05); box-shadow: 0 4px 12px rgba(255, 214, 0, 0.3); }

.recent-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: stretch; }
.recent-card { 
  display: flex; 
  flex-direction: column;
  padding: 16px; 
  background: var(--bg-card); 
  border-radius: 24px; 
  border: 1px solid var(--border-color); 
  transition: all 0.3s;
  cursor: grab;
  position: relative;
  box-shadow: 0 6px 24px rgba(0,0,0,0.04);
  user-select: none;
  touch-action: none;
  min-width: 0;
  overflow: hidden;
}
.recent-card:active { cursor: grabbing; }
.recent-card:hover {  box-shadow: 0 10px 30px rgba(0,0,0,0.08); }
.recent-card.is-dragging { cursor: grabbing; box-shadow: 0 20px 40px rgba(0,0,0,0.1); }

.recent-top-right {
  position: absolute;
  top: 20px;
  right: 16px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.recent-type-icon { 
  display: flex; 
  align-items: center; 
  justify-content: center; 
  color: #bbb;
}

.recent-type-text {
  font-size: 10px;
  font-weight: 700;
  color: #bbb;
}



.recent-main { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; text-align: left; }
.recent-title { 
  font-size: 14px; 
  font-weight: 800; 
  color: var(--text-main); 
  margin-bottom: 4px; 
  white-space: nowrap; 
  overflow: hidden; 
  text-overflow: ellipsis; 
  width: 100%;
  padding-right: 48px;
  box-sizing: border-box;
}
.recent-time { font-size: 11px; color: var(--text-muted); font-weight: 500; margin-bottom: 2px; }
.recent-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.recent-tag-chip {
  display: inline-flex;
  align-items: center;
  font-size: 10px;
  font-weight: 800;
  color: var(--text-main);
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  padding: 3px 8px;
  border-radius: 6px;
  user-select: none;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
}

.recent-tag-chip.is-missing {
  color: #ff4d4f;
  border-color: rgba(255, 77, 79, 0.3);
  background-color: rgba(255, 77, 79, 0.1);
}
.recent-tag-chip.is-missing svg {
  color: #ff4d4f;
}

.auto-scan-info {
  margin-top: 16px;
  font-size: 11px;
  color: #888;
  display: flex;
  align-items: center;
  gap: 6px;
  justify-content: center;
  font-weight: 600;
}

@media (max-width: 600px) {
  .recent-grid { gap: 10px; }
}

/* Items grid */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.section-header h3 { font-size: 18px; font-weight: 800; color: var(--text-main); }

.sort-trigger {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-muted);
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 10px;
  background: var(--border-color);
}

.sort-menu {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 8px;
  background: var(--bg-card);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  border: 1px solid var(--border-color);
  width: 160px;
  z-index: 100;
  overflow: hidden;
}

.sort-menu-item {
  padding: 12px 16px;
  color: #666;
  transition: all 0.2s;
}

.sort-menu-item:hover { background: var(--bg-page); color: var(--text-main); }
.sort-menu-item.active { background: var(--primary); color: #000; font-weight: 700; }

.items-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }

.item-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: var(--bg-card);
  border-radius: 20px;
  border: 1px solid var(--border-color);
  transition: all 0.3s;
}

.item-card.is-missing { background: var(--bg-page); border-style: dashed; }
.item-card.is-priority { border-color: var(--primary); background: var(--bg-card); }
.item-card.is-priority.is-missing { border-color: #ff9800; background: var(--bg-page); }

.item-visual {
  width: 48px;
  height: 48px;
  background: var(--bg-page);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border-color);
  color: var(--text-muted);
  overflow: hidden;
}

.item-image-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.name-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.item-name {
  font-weight: 800;
  color: var(--text-main);
  font-size: 16px;
  letter-spacing: -0.3px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  display: inline-block;
}

.status-dot.present {
  background-color: #10b981; /* Green dot */
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.4);
}

.status-dot.missing {
  background-color: #ef4444; /* Red dot */
  box-shadow: 0 0 8px rgba(239, 68, 68, 0.4);
}

.status-dot.online {
  background-color: #10b981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.4);
}

.status-dot.offline {
  background-color: #999;
}

.item-uid {
  font-size: 11px;
  color: #aaa;
  font-family: 'Outfit', sans-serif;
  font-weight: 500;
  text-align: left;
}

.empty-state-home {
  text-align: center;
  padding: 64px 24px;
  color: #ccc;
}

.empty-visual { font-size: 48px; margin-bottom: 16px; }

@media (max-width: 600px) {
  .items-grid { grid-template-columns: 1fr; }
}

/* Modal and Overlays */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 24px;
}

.modal-content {
  background: var(--bg-card);
  border-radius: 32px;
  width: 100%;
  max-width: 340px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  animation: modalIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes modalIn {
  from { opacity: 0; transform: scale(0.8) translateY(20px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.modal-header {
  padding: 32px 24px 16px;
  text-align: center;
}

.header-icon {
  width: 64px;
  height: 64px;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
}

.header-icon.success { background: #f0fdf4; color: #166534; }
.header-icon.warning { background: #fff1f2; color: #9f1239; }
.header-icon.info { background: #eff6ff; color: #1e40af; }

.modal-header h3 { margin: 0; font-size: 20px; font-weight: 800; color: var(--text-main); }
.modal-header p { margin: 8px 0 0; font-size: 14px; color: var(--text-muted); }

.modal-body {
  padding: 0 24px 24px;
}

.result-stats {
  display: flex;
  justify-content: center;
  gap: 24px;
  background: var(--bg-page);
  padding: 16px;
  border-radius: 20px;
}

.result-stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.result-stat-item .val { font-size: 20px; font-weight: 900; color: #1a1a1a; }
.result-stat-item .lab { font-size: 11px; color: #999; font-weight: 700; }
.result-stat-item.present .val { color: #166534; }
.result-stat-item.missing .val { color: #9f1239; }

.modal-footer {
  padding: 16px 24px 24px;
}

.modal-btn {
  width: 100%;
  padding: 16px;
  border-radius: 16px;
  border: none;
  font-size: 16px;
  font-weight: 800;
  cursor: pointer;
  transition: all 0.2s;
}

.modal-btn.primary {
  background: var(--primary);
  color: #000;
}

.modal-btn.primary:active { transform: scale(0.98); opacity: 0.9; }

/* Scanning Overlay */
.scan-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--bg-page);
  opacity: 0.9;
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1100;
}

.scan-loader {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.loading-ring {
  width: 50px;
  height: 50px;
  border: 4px solid var(--border-color);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text { font-size: 18px; font-weight: 800; color: var(--text-main); }
.loading-sub { font-size: 13px; color: #999; }

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Error Modal Styles */
.error-detail-box {
  background: #fff0f0;
  border: 1px dashed #ffa39e;
  padding: 16px;
  border-radius: 12px;
  color: #ff4d4f;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  word-break: break-all;
  margin-bottom: 20px;
}

.error-advice {
  text-align: left;
}

.error-advice p {
  font-size: 13px;
  font-weight: 800;
  color: #666;
  margin-bottom: 8px;
}

.error-advice ul {
  padding-left: 20px;
  margin: 0;
}

.error-advice li {
  font-size: 12px;
  color: #888;
  margin-bottom: 4px;
}

</style>
