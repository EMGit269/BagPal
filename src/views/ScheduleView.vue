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
    </div>

    <main class="content">
      <!-- 快速操作：新增日程与同步 -->
      <section class="action-section animation-fade-in">
        <div class="action-grid">
          <router-link to="/add-schedule" class="add-schedule-card">
            <div class="add-icon">+</div>
            <div class="add-info">
              <h3>添加计划</h3>
              <p>设置检测提醒</p>
            </div>
            
          </router-link>

          <button @click="syncCalendar" class="sync-calendar-card" :disabled="isSyncing">
            <div class="sync-icon" :class="{ 'spinning': isSyncing }">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2v6h-6"></path><path d="M3 12a9 9 0 0115-6.7L21 8"></path><path d="M3 22v-6h6"></path><path d="M21 12a9 9 0 01-15 6.7L3 16"></path></svg>
            </div>
            <div class="sync-info">
              <h3>{{ isSyncing ? '同步中...' : '同步日历' }}</h3>
              <p>未来30天行程</p>
            </div>
          </button>
        </div>
      </section>

      <!-- 日程列表 -->
      <section class="schedule-section">
        <div class="section-header">
          <h3>日程概览</h3>
          <div class="header-actions" style="display: flex; align-items: center; gap: 12px;">
            <button class="view-toggle-btn" @click="viewMode = viewMode === 'list' ? 'calendar' : 'list'" :title="viewMode === 'list' ? '切换到日历视图' : '切换到列表视图'">
              <svg v-if="viewMode === 'list'" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
              <svg v-else viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
            </button>
            <div class="filter-dropdown-container">
              <span class="badge filter-trigger" @click.stop="filterDropdownOpen = !filterDropdownOpen">
                {{ filterText }} 
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"></path></svg>
              </span>
              <div class="filter-menu" v-if="filterDropdownOpen">
                <div class="filter-menu-item" :class="{ active: filterOption === 'all' }" @click="selectFilter('all')">全部日程</div>
                <div class="filter-menu-divider">按类型</div>
                <div class="filter-menu-item" :class="{ active: filterOption === 'type_specific' }" @click="selectFilter('type_specific')">单次日程</div>
                <div class="filter-menu-item" :class="{ active: filterOption === 'type_cycle' }" @click="selectFilter('type_cycle')">周期循环</div>
                <div class="filter-menu-item" :class="{ active: filterOption === 'type_travel' }" @click="selectFilter('type_travel')">多日行程</div>
                <div class="filter-menu-divider">按状态</div>
                <div class="filter-menu-item" :class="{ active: filterOption === 'status_pending' }" @click="selectFilter('status_pending')">等待检测</div>
                <div class="filter-menu-item" :class="{ active: filterOption === 'status_ongoing' }" @click="selectFilter('status_ongoing')">正在进行</div>
                <div class="filter-menu-item" :class="{ active: filterOption === 'status_detected' }" @click="selectFilter('status_detected')">历史记录</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 日历视图 -->
        <div v-if="viewMode === 'calendar'" class="calendar-view animation-fade-in">
          <div class="calendar-header">
            <button @click="changeMonth(-1)" class="month-btn">&lt;</button>
            <h4>{{ currentMonthDisplay }}</h4>
            <button @click="changeMonth(1)" class="month-btn">&gt;</button>
          </div>
          <div class="calendar-weekdays">
            <span v-for="day in ['日','一','二','三','四','五','六']" :key="day">{{ day }}</span>
          </div>
          <div class="calendar-grid">
            <div 
              v-for="(day, index) in calendarDays" 
              :key="index"
              class="calendar-day"
              :class="{ 
                'not-current': !day.isCurrentMonth, 
                'is-today': day.isToday,
                'is-selected': day.date === selectedDate
              }"
              @click="day.isCurrentMonth ? selectedDate = day.date : null"
            >
              <span class="day-number">{{ day.day }}</span>
              <div v-if="day.hasSchedule && day.isCurrentMonth" class="schedule-dot"></div>
            </div>
          </div>
        </div>

        <div v-if="displaySchedules.length === 0" class="empty-state">
          <div class="empty-visual">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          </div>
          <p v-if="viewMode === 'list'">目前还没有日程安排</p>
          <p v-else>这一天没有安排</p>
          <span v-if="viewMode === 'list'" class="empty-hint">点击上方卡片创建您的第一个计划</span>
        </div>

        <div v-else class="schedules-group-container">
          <div v-for="group in groupedSchedules" :key="group.title" class="schedule-group">
            <h4 class="group-title">{{ group.title }} <span class="group-count">{{ group.list.length }}项</span></h4>
            <div class="schedules-grid">
              <div 
                v-for="schedule in group.list" 
                :key="schedule.id" 
                class="schedule-card" 
                :class="{ 'is-scanned': group.type === 'detected' }"
                @click="group.type === 'detected' ? null : editSchedule(schedule)"
              >
                <div class="schedule-top-right">
                  <span class="schedule-type-icon">
                    <svg v-if="schedule.type === 'specific'" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                    <svg v-else-if="schedule.type === 'cycle'" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 1l4 4-4 4"></path><path d="M3 11V9a4 4 0 014-4h14"></path><path d="M7 23l-4-4 4-4"></path><path d="M21 13v2a4 4 0 01-4 4H3"></path></svg>
                    <svg v-else viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"></path><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                  </span>
                  <span class="schedule-type-text">{{ getTypeText(schedule) }}</span>
                </div>
                
                <div class="schedule-main">
                  <div class="schedule-header-row">
                    <h4 class="schedule-title">{{ schedule.title }}</h4>
                  </div>

                  <div class="schedule-meta">
                    <div class="meta-item">
                      <span class="meta-icon">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                      </span>
                      <span v-if="schedule.type === 'specific'">{{ formatDateTime(schedule.date, schedule.time) }}</span>
                      <span v-else-if="schedule.type === 'cycle'">{{ formatWeekDays(schedule.weekDays) }} {{ schedule.time }}</span>
                      <span v-else>{{ schedule.startDate }} ({{ schedule.startTime }}) — {{ schedule.endDate }} ({{ schedule.endTime }})</span>
                    </div>
                    
                    <div class="meta-item reminder" v-if="schedule.reminder > 0">
                      <span class="meta-icon">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 01-3.46 0"></path></svg>
                      </span>
                      提前 {{ schedule.reminder }} 分钟提醒
                    </div>

                    <div class="meta-item reminder" v-if="schedule.type === 'travel'">
                      <span class="meta-icon">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                      </span>
                      每 {{ formatInterval(schedule.detectionInterval) }} 自动检测一次
                    </div>

                    <div class="meta-item tags" v-if="schedule.targetTags && schedule.targetTags.length > 0">
                      <span class="meta-icon">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
                      </span>
                      <div class="tag-chips">
                        <span class="tag-chip" v-for="tagUid in schedule.targetTags" :key="tagUid">{{ getTagName(tagUid) }}</span>
                      </div>
                    </div>

                    <div class="meta-item note" v-if="schedule.note">
                      <span class="meta-icon">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                      </span>
                      <span>{{ schedule.note }}</span>
                    </div>

                    <!-- 检测结果 -->
                    <div class="scan-result-box" v-if="schedule.scanResult">
                      <span class="meta-icon" style="color: var(--primary);">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                      </span>
                      <div class="result-text">
                        最新检测：{{ schedule.scanResult.time }}<br/>
                        <span v-if="schedule.scanResult.missing_count > 0">
                          缺失 <span class="text-danger">{{ schedule.scanResult.missing_count }}</span> 项 / 检测到 <span class="text-success">{{ schedule.scanResult.present_count }}</span> 项
                        </span>
                        <span v-else>
                          全部 <span class="text-success">{{ schedule.scanResult.present_count }}</span> 项物品均已就绪
                        </span>
                      </div>
                    </div>

                  </div>
                </div>

                <button class="card-delete-btn" @click.stop="showDeleteConfirm(schedule.id)" title="删除日程">
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- Sync Modal -->
    <div v-if="showSyncModal" class="sync-modal-overlay">
      <div class="sync-modal animation-fade-in">
        <h3 style="margin: 0 0 20px 0; font-size: 18px; font-weight: 800; color: #1a1a1a;">同步日历</h3>
        
        <button class="ai-filter-btn" @click="aiFilterSync" :disabled="isAiProcessing">
           <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 6px;"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"></path></svg> 
           {{ isAiProcessing ? 'AI 分析中...' : '智能甄别与补全 @_@' }}
        </button>

        <div class="sync-list">
           <label v-for="ev in pendingSyncEvents" :key="ev.id" class="sync-item">
              <input type="checkbox" v-model="ev.selected" class="sync-checkbox" />
              <div class="sync-item-info">
                 <div style="font-weight: 700; font-size: 15px; color: #333;">{{ ev.title }}</div>
                 <div style="font-size: 12px; color: #888; margin-top: 4px;">{{ ev.startDate || ev.date }} <span v-if="ev.note">- {{ ev.note }}</span></div>
                 <div v-if="ev.targetTagNames && ev.targetTagNames.length" style="margin-top: 8px; display: flex; gap: 6px; flex-wrap: wrap;">
                    <span v-for="tag in ev.targetTagNames" class="tag-chip" style="font-size: 11px; padding: 2px 8px; background: #FFF9E6; color: #D4A000; border-radius: 10px;">{{ tag }}</span>
                 </div>
              </div>
           </label>
        </div>

        <div class="sync-actions">
           <button class="btn-cancel" @click="showSyncModal = false">取消</button>
           <button class="btn-confirm" @click="confirmSync">确认导入 ({{ pendingSyncEvents.filter(e=>e.selected).length }})</button>
        </div>
      </div>
    </div>

    <ConfirmDialog
      :visible="confirmDialog.visible"
      :title="confirmDialog.title"
      :message="confirmDialog.message"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted, onActivated } from 'vue'
import { useDateTime } from '../services/dateTimeService'
import { useRouter } from 'vue-router'
import { saveDataToFile, readDataFromFile, loadGlobalTags } from '../services/fileService'
import { showSuccess, showError, showDelete } from '../services/messageService'
import { calendarService } from '../services/calendarService'
import { aiService } from '../services/aiService'
import ConfirmDialog from '../components/ConfirmDialog.vue'

export default {
  name: 'ScheduleView',
  components: { ConfirmDialog },
  setup() {
    const router = useRouter()
    const SCHEDULES_FILE = 'schedules.json'
    const schedules = ref([])
    const globalTags = ref([])
    const isSyncing = ref(false)
    const { currentDate, currentTime } = useDateTime()
    const confirmDialog = ref({ visible: false, title: '确认删除', message: '确定要移除这项计划吗？', deleteId: null })

    const showSyncModal = ref(false)
    const pendingSyncEvents = ref([])
    const isAiProcessing = ref(false)

    const loadGlobalTagsData = async () => {
      try {
        const data = await loadGlobalTags()
        if (data) {
          globalTags.value = data
        } else {
          console.warn('loadGlobalTags returned no data')
        }
      } catch (err) {
        console.error('Failed to load global tags:', err)
        showError('系统标签加载失败')
      }
    }
    
    const getTagName = (uid) => {
      if (!uid) return '无标签'
      if (!globalTags.value || globalTags.value.length === 0) return '载入中...'
      const tag = globalTags.value.find(t => t.uid === uid)
      return tag ? tag.name : '未知标签'
    }

    const syncCalendar = async () => {
      isSyncing.value = true
      try {
        let events = await calendarService.fetchEvents(30) // Fetch next 30 days
        if (events.length === 0) {
          showSuccess('近30天内未发现日历日程')
          return
        }

        // Mark them all as selected by default
        pendingSyncEvents.value = events.map(e => ({ ...e, selected: true }))
        showSyncModal.value = true
      } catch (error) {
        console.error('Calendar sync error:', error)
        showError('无法读取系统日历，请检查权限。')
      } finally {
        isSyncing.value = false
      }
    }

    const aiFilterSync = async () => {
      if (!pendingSyncEvents.value.length) return
      isAiProcessing.value = true
      try {
        const results = await aiService.processCalendarSync(pendingSyncEvents.value)
        results.forEach(res => {
          const ev = pendingSyncEvents.value.find(e => e.id === res.id)
          if (ev) {
            ev.selected = res.keep
            if (res.keep && res.update) {
              if (res.update.type) ev.type = res.update.type
              if (res.update.note) ev.note = res.update.note
              if (res.update.targetTagNames) ev.targetTagNames = res.update.targetTagNames
              if (res.update.detectionInterval) ev.detectionInterval = res.update.detectionInterval
            }
          }
        })
        showSuccess('AI 智能分析与推断完成')
      } catch (err) {
        console.error(err)
        showError('AI 筛选请求失败，请检查网络')
      } finally {
        isAiProcessing.value = false
      }
    }

    const confirmSync = async () => {
      const toAdd = pendingSyncEvents.value.filter(e => e.selected)
      if (toAdd.length === 0) {
        showSyncModal.value = false
        return
      }

      const updatedSchedules = [...schedules.value]
      let addedCount = 0

      for (const event of toAdd) {
        const exists = schedules.value.some(s => 
          s.title === event.title && 
          (s.date === event.date || s.startDate === event.startDate)
        )
        if (!exists) {
          const { selected, targetTagNames, ...cleanEvent } = event
          
          // Map tag names to UIDs
          if (targetTagNames && targetTagNames.length > 0) {
            cleanEvent.targetTags = targetTagNames.map(name => {
              const found = globalTags.value.find(t => t.name === name)
              return found ? found.uid : null
            }).filter(Boolean)
          }
          
          updatedSchedules.push(cleanEvent)
          addedCount++
        }
      }

      if (addedCount > 0) {
        schedules.value = updatedSchedules
        await saveDataToFile(SCHEDULES_FILE, schedules.value)
        showSuccess(`成功导入 ${addedCount} 项新日程`)
      } else {
        showSuccess('所有选中的日程已在列表中')
      }
      showSyncModal.value = false
    }



    const loadSchedules = async () => {
      const data = await readDataFromFile(SCHEDULES_FILE)
      if (Array.isArray(data)) {
        schedules.value = data
      } else if (data === null || typeof data === 'undefined') {
        schedules.value = []
      } else {
        // Handle corrupted or incorrect data format
        console.warn('Schedules data is not an array, resetting to empty.');
        schedules.value = []
      }
    }

    const saveSchedules = async () => {
      await saveDataToFile(SCHEDULES_FILE, schedules.value)
    }

    const formatInterval = (val) => {
      const minutes = parseInt(val) || 30
      if (minutes < 60) return `${minutes}分钟`
      return `${minutes / 60}小时`
    }

    const getTypeText = (s) => {
      if (s.type === 'travel') {
        return `行程 · ${formatInterval(s.detectionInterval)}`
      }
      return { specific: '单次', cycle: '周期' }[s.type]
    }
    const editSchedule = (schedule) => router.push(`/edit-schedule/${schedule.id}`)
    const showDeleteConfirm = (id) => {
      confirmDialog.value.deleteId = id
      confirmDialog.value.visible = true
    }
    const confirmDelete = async () => {
      schedules.value = schedules.value.filter(s => s.id !== confirmDialog.value.deleteId)
      await saveSchedules()
      showDelete('日程已移除')
      confirmDialog.value.visible = false
    }

    const formatDateTime = (date, time) => `${date} ${time}`
    const formatWeekDays = (weekDays) => {
      const labels = { '0': '周日', '1': '周一', '2': '周二', '3': '周三', '4': '周四', '5': '周五', '6': '周六' }
      return weekDays.map(day => labels[day]).join('、')
    }

    const viewMode = ref('list')
    const currentMonthDate = ref(new Date())
    
    const _now = new Date()
    const todayStr = `${_now.getFullYear()}-${String(_now.getMonth()+1).padStart(2, '0')}-${String(_now.getDate()).padStart(2, '0')}`
    const selectedDate = ref(todayStr)

    const currentMonthDisplay = computed(() => {
      const year = currentMonthDate.value.getFullYear()
      const month = currentMonthDate.value.getMonth() + 1
      return `${year}年 ${month}月`
    })

    const changeMonth = (delta) => {
      const newDate = new Date(currentMonthDate.value)
      newDate.setMonth(newDate.getMonth() + delta)
      currentMonthDate.value = newDate
    }

    const calendarDays = computed(() => {
      const year = currentMonthDate.value.getFullYear()
      const month = currentMonthDate.value.getMonth()
      const firstDay = new Date(year, month, 1)
      const lastDay = new Date(year, month + 1, 0)
      
      const days = []
      const startDayOfWeek = firstDay.getDay()
      const prevMonthLastDay = new Date(year, month, 0).getDate()
      for (let i = startDayOfWeek - 1; i >= 0; i--) {
        days.push({ day: prevMonthLastDay - i, isCurrentMonth: false })
      }
      
      for (let i = 1; i <= lastDay.getDate(); i++) {
        const d = new Date(year, month, i)
        const dateString = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        const dayOfWeek = String(d.getDay())
        
        const hasSchedule = schedules.value.some(s => {
          if (s.type === 'specific' && s.date === dateString) return true
          if (s.type === 'cycle' && s.weekDays && s.weekDays.includes(dayOfWeek)) return true
          if (s.type === 'travel' && s.startDate <= dateString && s.endDate >= dateString) return true
          return false
        })
        
        days.push({
          date: dateString,
          day: i,
          isCurrentMonth: true,
          hasSchedule,
          isToday: dateString === todayStr
        })
      }
      return days
    })

    const displaySchedules = computed(() => {
      const sorted = [...schedules.value].sort((a, b) => {
        if (a.type === 'specific' && b.type === 'specific') return new Date(`${a.date} ${a.time}`) - new Date(`${b.date} ${b.time}`)
        return (a.type === 'specific' ? -1 : 1)
      })
      if (viewMode.value === 'list') return sorted
      
      const d = new Date(selectedDate.value)
      const dayOfWeek = String(d.getDay())
      return sorted.filter(s => {
        if (s.type === 'specific' && s.date === selectedDate.value) return true
        if (s.type === 'cycle' && s.weekDays && s.weekDays.includes(dayOfWeek)) return true
        if (s.type === 'travel' && s.startDate <= selectedDate.value && s.endDate >= selectedDate.value) return true
        return false
      })
    })

    const filterOption = ref('all')
    const filterDropdownOpen = ref(false)
    const selectFilter = (option) => {
      filterOption.value = option
      filterDropdownOpen.value = false
    }

    const filterMap = {
      all: '计划',
      type_specific: '单次',
      type_cycle: '周期',
      type_travel: '多日',
      status_pending: '等待',
      status_ongoing: '进行中',
      status_detected: '历史'
    }

    const groupedSchedules = computed(() => {
      const ongoing = []
      const pending = []
      const detected = []
      
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const dateStr = `${year}-${month}-${day}`

      displaySchedules.value.forEach(s => {
        let status = ''
        if (s.type === 'cycle') {
          status = 'ongoing'
        } else if (s.type === 'travel') {
          if (s.startDate > dateStr) {
            status = 'pending'
          } else if (s.endDate < dateStr) {
            status = 'detected'
          } else {
            status = 'ongoing'
          }
        } else {
          // Specific
          const schedTime = new Date(`${s.date} ${s.time}`)
          if (schedTime < now) {
            status = 'detected'
          } else {
            status = 'pending'
          }
        }

        const f = filterOption.value
        let keep = false
        if (f === 'all') keep = true
        else if (f === 'type_specific' && s.type === 'specific') keep = true
        else if (f === 'type_cycle' && s.type === 'cycle') keep = true
        else if (f === 'type_travel' && s.type === 'travel') keep = true
        else if (f === 'status_pending' && status === 'pending') keep = true
        else if (f === 'status_ongoing' && status === 'ongoing') keep = true
        else if (f === 'status_detected' && status === 'detected') keep = true
        
        if (keep) {
          if (status === 'ongoing') ongoing.push(s)
          else if (status === 'pending') pending.push(s)
          else if (status === 'detected') detected.push(s)
        }
      })
      
      return [
        { title: '正在进行', type: 'ongoing', list: ongoing },
        { title: '等待检测', type: 'pending', list: pending },
        { title: '已检测', type: 'detected', list: detected }
      ].filter(g => g.list.length > 0)
    })

    const filterText = computed(() => {
      let count = 0
      groupedSchedules.value.forEach(g => count += g.list.length)
      if (filterOption.value === 'all') return `${count} 项计划`
      return `${count} 项${filterMap[filterOption.value]}`
    })

    const closeDropdown = (e) => {
      if (!e.target.closest('.filter-dropdown-container')) {
        filterDropdownOpen.value = false
      }
    }

    onMounted(async () => {
      await Promise.all([
        loadSchedules(),
        loadGlobalTagsData()
      ])
      window.addEventListener('click', closeDropdown)
    })
    
    // 因为 App.vue 使用了 keep-alive，所以加入 onActivated 钩子，每次切换到这个页面时重新拉取最新的文件数据
    onActivated(async () => {
      await loadSchedules()
    })

    onUnmounted(() => {
      window.removeEventListener('click', closeDropdown)
    })

    return { schedules, isSyncing, syncCalendar, currentDate, currentTime, editSchedule, showDeleteConfirm, confirmDelete, cancelDelete: () => confirmDialog.value.visible = false, confirmDialog, formatDateTime, formatWeekDays, displaySchedules, getTypeText, formatInterval, getTagName, viewMode, selectedDate, currentMonthDisplay, changeMonth, calendarDays, groupedSchedules, filterOption, filterDropdownOpen, selectFilter, filterText, showSyncModal, pendingSyncEvents, isAiProcessing, aiFilterSync, confirmSync }
  }
}
</script>

<style scoped>
.page-container {
  width: 100%;
  margin: 0 auto;
  padding: 32px 24px;
  background-color: #ffffff;
  flex: 1;
  min-height: 0;
}


.content { display: flex; flex-direction: column; gap: 40px; }

.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

/* Add Schedule Card */
.add-schedule-card, .sync-calendar-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  background: var(--bg-card);
  border-radius: 20px;
  border: 1px solid var(--border-color);
  text-decoration: none;
  transition: all 0.3s;
  box-shadow: 0 4px 20px rgba(0,0,0,0.02);
  text-align: left;
  cursor: pointer;
  outline: none;
  min-height: 72px;
  min-width: 0;
}

/* Sync Modal */
.sync-modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
}
.sync-modal {
  background: var(--bg-card);
  width: 85%;
  max-width: 360px;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
  max-height: 80vh;
  border: 1px solid var(--border-color);
}
.ai-filter-btn {
  background: var(--primary);
  color: #000;
  border: none;
  border-radius: 12px;
  padding: 12px;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(255, 214, 0, 0.3);
  cursor: pointer;
  transition: opacity 0.3s;
}
.ai-filter-btn:disabled {
  opacity: 0.6;
}
.sync-list {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.sync-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  background: var(--bg-page);
  border-radius: 12px;
  border: 1px solid var(--border-color);
  transition: background 0.2s;
}
.sync-item:has(input:checked) {
  background: var(--bg-card);
  border-color: var(--primary);
}
.sync-checkbox {
  margin-top: 4px;
  accent-color: #FFD600;
  width: 18px;
  height: 18px;
}
.sync-item-info {
  flex: 1;
}
.sync-actions {
  display: flex;
  gap: 12px;
}
.btn-cancel {
  flex: 1;
  padding: 12px;
  border-radius: 12px;
  background: var(--bg-page);
  color: var(--text-muted);
  border: 1px solid var(--border-color);
  font-weight: 600;
  font-size: 14px;
}
.btn-confirm {
  flex: 2;
  padding: 12px;
  border-radius: 12px;
  background: var(--primary);
  color: #000;
  border: none;
  font-weight: 800;
  font-size: 14px;
}

.add-schedule-card:hover, .sync-calendar-card:hover:not(:disabled) { 
  border-color: var(--primary); 
  box-shadow: 0 8px 30px rgba(255, 214, 0, 0.1);
}

.sync-calendar-card:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.add-icon, .sync-icon {
  width: 36px;
  height: 36px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
  font-size: 24px;
  font-weight: bold;
  flex-shrink: 0;
}

.sync-icon {
  color: var(--primary);
}

.add-info, .sync-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.add-info h3, .sync-info h3 { 
  margin: 0; 
  font-size: 14px; 
  font-weight: 800; 
  color: var(--text-main); 
  line-height: 1.2; 
  white-space: nowrap; 
  overflow: hidden; 
  text-overflow: ellipsis; 
}
.add-info p, .sync-info p { 
  margin: 2px 0 0; 
  font-size: 10px; 
  color: var(--text-muted); 
  white-space: nowrap; 
  overflow: hidden; 
  text-overflow: ellipsis; 
}



.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Schedule Grid */
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.section-header h3 { font-size: 18px; font-weight: 800; color: var(--text-main); margin: 0; }
.badge { background: var(--bg-page); padding: 4px 12px; border-radius: 20px; font-size: 12px; color: var(--text-muted); font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }

.view-toggle-btn { background: none; border: none; padding: 4px; border-radius: 8px; cursor: pointer; color: #aaa; transition: 0.2s; display: flex; }
.view-toggle-btn:hover { color: var(--text-main); background: var(--bg-page); }

.calendar-view { background: var(--bg-card); border-radius: 20px; padding: 16px 20px 24px; box-shadow: 0 4px 15px rgba(0,0,0,0.02); border: 1px solid var(--border-color); margin-bottom: 24px; }
.calendar-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.calendar-header h4 { margin: 0; font-size: 16px; font-weight: 800; color: var(--text-main); }
.month-btn { background: transparent; border: none; padding: 0 12px; font-size: 16px; font-weight: 600; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #aaa; outline: none; -webkit-tap-highlight-color: transparent; }
.month-btn:active, .month-btn:focus { background: transparent; outline: none; box-shadow: none; }
.calendar-weekdays { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; font-size: 11px; color: var(--text-muted); margin-bottom: 8px; font-weight: 700; }
.calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
.calendar-day { height: 42px; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 14px; cursor: pointer; font-size: 14px; font-weight: 700; color: var(--text-main); position: relative; transition: all 0.2; }
.calendar-day:hover:not(.not-current):not(.is-selected) { background: var(--bg-page); }
.calendar-day.not-current { color: #ddd; cursor: default; }
.calendar-day.is-today { color: var(--primary); }
.calendar-day.is-selected { background: var(--text-main); color: var(--bg-card); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.schedule-dot { width: 4.5px; height: 4.5px; border-radius: 50%; background: #ff5252; position: absolute; bottom: 5px; }
.calendar-day.is-selected .schedule-dot { background: var(--primary); }

.schedule-card.is-scanned {
  opacity: 0.65;
  background: var(--bg-page);
  cursor: default;
  transform: none !important;
  box-shadow: none !important;
  border: 1px dashed var(--border-color);
}
.schedule-card.is-scanned:hover {
  border-color: #ddd;
}

.scan-result-box {
  background: var(--bg-card);
  border-radius: 12px;
  padding: 12px;
  margin-top: 12px;
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
}
.scan-result-box .result-text { font-weight: 600; color: var(--text-main); }
.scan-result-box .text-danger { color: #ff4d4f; }
.scan-result-box .text-success { color: #52c41a; }

.schedule-group { margin-bottom: 32px; }
.group-title { font-size: 15px; font-weight: 800; color: var(--text-main); margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }
.group-count { background: var(--bg-page); padding: 2px 8px; border-radius: 12px; font-size: 11px; color: var(--text-muted); font-weight: 700; }
.schedules-group-container { display: flex; flex-direction: column; gap: 8px; }

.filter-dropdown-container {
  position: relative;
}
.filter-trigger {
  cursor: pointer;
  display: flex !important;
  align-items: center;
  gap: 4px;
}
.filter-menu {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 8px;
  background: var(--bg-card);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  border: 1px solid var(--border-color);
  width: 140px;
  z-index: 100;
  overflow: hidden;
}
.filter-menu-item {
  padding: 10px 16px;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 600;
  transition: all 0.2s;
  cursor: pointer;
}
.filter-menu-item:hover { background: var(--bg-page); color: var(--text-main); }
.filter-menu-item.active { background: var(--primary); color: #000; font-weight: 800; }
.filter-menu-divider {
  padding: 6px 16px;
  font-size: 11px;
  color: var(--text-muted);
  background: var(--bg-page);
  font-weight: 700;
}

.schedules-grid { display: grid; grid-template-columns: 1fr; gap: 16px; }

.schedule-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px 24px 56px 24px;
  background: var(--bg-card);
  border-radius: 24px;
  border: 1px solid var(--border-color);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.04);
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  align-items: flex-start;
}

.schedule-card:hover {
  
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08); /* gray shadow on hover */
}

.schedule-top-right {
  position: absolute;
  top: 24px;
  right: 24px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.schedule-type-icon { 
  display: flex; 
  align-items: center; 
  color: #bbb;
}

.schedule-type-text {
  font-size: 11px;
  font-weight: 700;
  color: #bbb;
}

.schedule-main { flex: 1; width: 100%; text-align: left; }
.schedule-header-row { display: flex; justify-content: flex-start; align-items: center; gap: 10px; margin-bottom: 12px; padding-right: 60px; }
.schedule-title { 
  font-size: 17px; 
  font-weight: 800; 
  color: var(--text-main); 
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.schedule-meta { display: flex; flex-direction: column; gap: 8px; }
.meta-item { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-muted); font-weight: 500; }
.meta-icon { display: flex; align-items: center; color: var(--text-muted); }
.meta-item.reminder { color: #f57c00; }
.meta-item.reminder .meta-icon { color: #f57c00; }
.meta-item.note { color: var(--text-muted); margin-top: 4px; border-top: 1px solid var(--border-color); padding-top: 8px; }
.meta-item.tags { margin-top: 2px; }
.tag-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.tag-chip { padding: 4px 10px; background: var(--bg-card); color: var(--text-main); border: 1px solid var(--border-color); border-radius: 8px; font-size: 11px; font-weight: 700; white-space: nowrap; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05); }

.card-delete-btn {
  position: absolute;
  right: 16px;
  bottom: 16px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #ff8a80; /* 淡红色字样 */
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.card-delete-btn:hover {
  background: rgba(255, 82, 82, 0.05); /* 极轻的红色背景呼应 */
  color: #ff5252;
}

.empty-state { text-align: center; padding: 64px 24px; background: var(--bg-card); border-radius: 32px; border: 2px dashed var(--border-color); color: var(--text-muted); }
.empty-visual { margin-bottom: 16px; display: flex; justify-content: center; opacity: 0.5; }
.empty-hint { display: block; font-size: 12px; color: var(--text-muted); margin-top: 8px; }

@media (max-width: 600px) {
  .schedule-card { padding: 16px 16px 48px 16px; gap: 12px; }
  .card-delete-btn { right: 8px; bottom: 8px; padding: 6px 12px; }
}
</style>