<template>
  <div class="page-container">
    <div class="header">
      <button class="back-btn" @click="goBack">
        <span class="icon">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </span>
        返回
      </button>
      <h1 class="page-title">{{ isEditing ? '编辑日程' : '添加日程' }}</h1>
      <div class="header-action"></div>
    </div>
    
    <main class="content">
      <div class="form-card animation-fade-in">
        <!-- 标题输入 -->
        <div class="form-group">
          <label>日程标题</label>
          <input type="text" v-model="schedule.title" placeholder="例如：明天带伞" class="main-input">
        </div>
        
        <!-- 类型选择 -->
        <div class="form-group">
          <label>模式选择</label>
          <div class="type-selector">
            <div 
              class="type-option" 
              :class="{ active: schedule.type === 'specific' }"
              @click="schedule.type = 'specific'"
            >
              <div class="type-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
              </div>
              <span>单次</span>
            </div>
            <div 
              class="type-option" 
              :class="{ active: schedule.type === 'cycle' }"
              @click="schedule.type = 'cycle'"
            >
              <div class="type-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 1l4 4-4 4"></path><path d="M3 11V9a4 4 0 014-4h14"></path><path d="M7 23l-4-4 4-4"></path><path d="M21 13v2a4 4 0 01-4 4H3"></path></svg>
              </div>
              <span>周期</span>
            </div>
            <div 
              class="type-option" 
              :class="{ active: schedule.type === 'travel' }"
              @click="schedule.type = 'travel'"
            >
              <div class="type-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"></path><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
              </div>
              <span>外出</span>
            </div>
          </div>
        </div>
        
        <!-- 条件渲染：单次日期 -->
        <div class="form-group slide-in" v-if="schedule.type === 'specific'">
          <label>日期选择</label>
          <div class="quick-dates">
            <button 
              class="chip-btn" 
              :class="{ active: schedule.date === getTomorrow() }"
              @click="schedule.date = getTomorrow()"
            >明天</button>
            <button 
              class="chip-btn" 
              :class="{ active: schedule.date === getDayAfterTomorrow() }"
              @click="schedule.date = getDayAfterTomorrow()"
            >后天</button>
            <input type="date" v-model="schedule.date" class="inline-date">
          </div>
        </div>
        
        <!-- 条件渲染：周期选择 -->
        <div class="form-group slide-in" v-if="schedule.type === 'cycle'">
          <label>重复时间</label>
          <div class="week-selector">
            <button 
              v-for="day in weekDays" 
              :key="day.value"
              class="week-chip"
              :class="{ active: schedule.weekDays.includes(day.value) }"
              @click="toggleWeekDay(day.value)"
            >
              {{ day.label }}
            </button>
          </div>
        </div>
        
        <!-- 条件渲染：外出模式 -->
        <div class="form-row slide-in" v-if="schedule.type === 'travel'">
          <div class="form-group half">
            <label>开始日期</label>
            <input type="date" v-model="schedule.startDate">
          </div>
          <div class="form-group half">
            <label>结束日期</label>
            <input type="date" v-model="schedule.endDate">
          </div>
        </div>

        <div class="form-row slide-in" v-if="schedule.type === 'travel'">
          <div class="form-group half">
            <label>日内开始</label>
            <input type="time" v-model="schedule.startTime">
          </div>
          <div class="form-group half">
            <label>日内结束</label>
            <input type="time" v-model="schedule.endTime">
          </div>
        </div>

        <div class="form-group slide-in" v-if="schedule.type === 'travel'">
          <label>自动检测频率</label>
          <select v-model="schedule.detectionInterval">
            <option value="15">每15分钟检测一次</option>
            <option value="30">每30分钟检测一次</option>
            <option value="60">每1小时检测一次</option>
            <option value="90">每1.5小时检测一次</option>
            <option value="120">每2小时检测一次</option>
          </select>
        </div>

        <!-- 通用：时间与提醒 -->
        <div class="form-row" v-if="schedule.type !== 'travel'">
          <div class="form-group half">
            <label>具体时间</label>
            <input type="time" v-model="schedule.time">
          </div>
          <div class="form-group half">
            <label>提前提醒</label>
            <select v-model="schedule.reminder">
              <option value="0">不提醒</option>
              <option value="5">5分钟前</option>
              <option value="15">15分钟前</option>
              <option value="30">30分钟前</option>
              <option value="60">1小时前</option>
            </select>
          </div>
        </div>

        <!-- 重点关注物品区 -->
        <div class="form-group slide-in">
          <label>重点关注物品</label>
          <div v-if="globalTags.length === 0" class="empty-tags-hint">
            暂无可用标签，请先去「管理」页面添加
          </div>
          <div v-else class="tags-selector">
            <div 
              v-for="tag in globalTags" 
              :key="tag.uid"
              class="selectable-tag"
              :class="{ selected: schedule.targetTags.includes(tag.uid) }"
              @click="toggleTargetTag(tag.uid)"
            >
              <div class="tag-icon">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
              </div>
              <span>{{ tag.name }}</span>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>备注 (选填)</label>
          <textarea v-model="schedule.note" placeholder="备注特殊的物品清单..."></textarea>
        </div>

        <div class="button-grid">
          <button @click="goBack" class="secondary-btn">取消</button>
          <button @click="saveSchedule" class="primary-btn" :disabled="!schedule.title || !isReady">
            {{ isEditing ? '更新日程' : '保存日程' }}
          </button>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import { ref, onMounted, onActivated, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { saveDataToFile, readDataFromFile, loadGlobalTags } from '../services/fileService'
import { showSuccess, showError } from '../services/messageService'

export default {
  name: 'AddScheduleView',
  setup() {
    const router = useRouter()
    const route = useRoute()
    const SCHEDULES_FILE = 'schedules.json'
    const isEditing = ref(false)
    const scheduleId = ref(null)
    const globalTags = ref([])
    const weekDays = [
      { label: '一', value: '1' }, { label: '二', value: '2' }, { label: '三', value: '3' },
      { label: '四', value: '4' }, { label: '五', value: '5' }, { label: '六', value: '6' }, { label: '日', value: '0' }
    ]
    const schedule = ref({ title: '', type: 'specific', date: '', weekDays: [], time: '', reminder: '0', note: '', startDate: '', endDate: '', startTime: '', endTime: '', detectionInterval: '30', targetTags: [] })
    
    const getTomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().split('T')[0]; }
    const getDayAfterTomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 2); return d.toISOString().split('T')[0]; }
    const toggleWeekDay = (day) => {
      const idx = schedule.value.weekDays.indexOf(day)
      if (idx === -1) schedule.value.weekDays.push(day)
      else schedule.value.weekDays.splice(idx, 1)
    }

    const isReady = computed(() => {
      if (schedule.value.type === 'specific') return schedule.value.date && schedule.value.time
      if (schedule.value.type === 'cycle') return schedule.value.weekDays.length > 0 && schedule.value.time
      if (schedule.value.type === 'travel') return schedule.value.startDate && schedule.value.endDate && schedule.value.startTime && schedule.value.endTime
      return false
    })

    const initPage = async () => {
      const tags = await loadGlobalTags()
      if (tags) globalTags.value = tags

      const id = route.params.id
      if (id) {
        isEditing.value = true; scheduleId.value = id
        const list = await readDataFromFile(SCHEDULES_FILE) || []
        const item = list.find(s => s.id === id)
        if (item) schedule.value = { ...schedule.value, ...item }
      } else {
        isEditing.value = false; scheduleId.value = null
        schedule.value = { title: '', type: 'specific', date: '', weekDays: [], time: '', reminder: '0', note: '', startDate: '', endDate: '', startTime: '', endTime: '', detectionInterval: '30', targetTags: [] }
      }
      if (!schedule.value.targetTags) schedule.value.targetTags = []
    }

    const toggleTargetTag = (uid) => {
      if (!schedule.value.targetTags) schedule.value.targetTags = []
      const idx = schedule.value.targetTags.indexOf(uid)
      if (idx === -1) schedule.value.targetTags.push(uid)
      else schedule.value.targetTags.splice(idx, 1)
    }

    const saveSchedule = async () => {
      try {
        const list = await readDataFromFile(SCHEDULES_FILE) || []
        if (!schedule.value.targetTags) schedule.value.targetTags = []
        if (isEditing.value) {
          const idx = list.findIndex(s => s.id === scheduleId.value)
          if (idx !== -1) list[idx] = { ...list[idx], ...schedule.value }
        } else {
          list.push({ id: Date.now().toString(), ...schedule.value })
        }
        await saveDataToFile(SCHEDULES_FILE, list)
        showSuccess(isEditing.value ? '已更新' : '已添加')
        goBack()
      } catch (e) { showError('保存失败') }
    }

    const goBack = () => router.push('/schedule')
    
    onMounted(() => {
      initPage()
    })

    onActivated(() => {
      initPage()
    })

    return { isEditing, schedule, globalTags, weekDays, getTomorrow, getDayAfterTomorrow, toggleWeekDay, toggleTargetTag, saveSchedule, goBack, isReady }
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
.back-btn { display: flex; align-items: center; gap: 6px; padding: 8px 12px 8px 0; background: transparent; border: none; color: #666; font-size: 14px; font-weight: 600; transition: all 0.2s; cursor: pointer; }
.back-btn:hover { color: var(--text-main); transform: translateX(-2px); }
.page-title { font-size: 20px; font-weight: 700; color: var(--text-main); margin: 0; }
.header-action { width: 80px; }

.form-card { background: var(--bg-card); border-radius: 24px; padding: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.03); border: 1px solid var(--border-color); }

.form-group { margin-bottom: 24px; }
.form-row { display: flex; gap: 16px; }
.half { flex: 1; }

label { display: block; font-size: 13px; font-weight: 700; color: var(--text-main); margin-bottom: 10px; }

input[type="text"], input[type="date"], input[type="time"], select, textarea {
  width: 100%;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid var(--border-color);
  background: var(--bg-page);
  color: var(--text-main);
  font-size: 15px;
  font-family: inherit;
  transition: all 0.2s;
  box-sizing: border-box;
}

input:focus, select:focus, textarea:focus { outline: none; border-color: var(--primary); background: var(--bg-card); box-shadow: 0 0 0 4px rgba(255,214,0,0.1); }

/* Type Selector */
.type-selector { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 10px; }
.type-option {
  padding: 16px;
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.2s;
}
.type-option span { font-size: 13px; font-weight: 700; color: var(--text-muted); }
.type-icon { display: flex; align-items: center; color: var(--text-muted); }
.type-option.active { background: var(--primary); border-color: var(--primary); }
.type-option.active .type-icon { color: #000; }
.type-option.active span { color: #000; }

/* Quick Dates & Weeks */
.quick-dates, .week-selector { display: flex; flex-wrap: wrap; gap: 10px; }
.chip-btn, .week-chip {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.2s;
}
.chip-btn.active, .week-chip.active { background: var(--primary); border-color: var(--primary); color: #000; }
.inline-date { flex: 1; min-width: 120px; }

textarea { height: 100px; resize: none; }

/* Tags Selector */
.tags-selector { display: flex; flex-wrap: wrap; gap: 8px; }
.selectable-tag { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border: 1px solid var(--border-color); border-radius: 24px; background: var(--bg-page); cursor: pointer; transition: all 0.2s; position: relative; }
.selectable-tag span { font-size: 13px; font-weight: 600; color: var(--text-main); }
.selectable-tag .tag-icon { display: flex; align-items: center; color: var(--text-muted); }
.selectable-tag.selected { background: var(--primary); border-color: var(--primary); }
.selectable-tag.selected span, .selectable-tag.selected .tag-icon { color: #000; }
.empty-tags-hint { padding: 12px; background: var(--bg-page); border-radius: 12px; font-size: 13px; color: var(--text-muted); text-align: center; border: 1px dashed var(--border-color); }

.button-grid { display: grid; grid-template-columns: 1fr 2fr; gap: 16px; margin-top: 12px; }
.secondary-btn { padding: 14px; border-radius: 14px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-main); font-weight: 700; cursor: pointer; }
.primary-btn { padding: 14px; border-radius: 14px; border: none; background: var(--primary); color: #000; font-weight: 700; cursor: pointer; transition: all 0.2s; }
.primary-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.primary-btn:hover:not(:disabled) {  background: #ffc107; }

/* Animation */
.slide-in { animation: slideIn 0.3s ease-out; }
@keyframes slideIn { from { opacity: 0;  } to { opacity: 1; transform: translateY(0); } }

@media (max-width: 480px) { .form-row { flex-direction: column; gap: 24px; } }
</style>