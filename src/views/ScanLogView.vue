<template>
  <div class="page-container">
    <div class="header">
      <template v-if="!isManaging">
        <div class="left-action">
          <button class="back-btn" @click="router.back()">
            <span class="icon">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </span>
            返回
          </button>
        </div>
        <h1 class="page-title">扫描日志</h1>
        <div class="header-action">
          <button v-if="logs.length > 0" class="manage-btn" @click="toggleManage">管理</button>
        </div>
      </template>
      <template v-else>
        <div class="left-action">
          <button class="back-btn" @click="toggleManage" style="padding-left: 0;">取消</button>
        </div>
        <div class="page-title" style="font-size: 16px;">已选 {{ selectedIds.length }} 项</div>
        <div class="manage-actions">
           <button class="manage-action-btn" @click="toggleSelectAll">全选</button>
           <button class="manage-action-btn delete" @click="deleteSelected" :style="{ opacity: selectedIds.length === 0 ? 0.5 : 1 }" :disabled="selectedIds.length === 0">删除</button>
        </div>
      </template>
    </div>

    <div class="filter-row">
      <button v-for="type in types" :key="type.value" class="filter-chip" :class="{active: filterType === type.value}" @click="filterType = type.value">
         {{ type.label }}
      </button>
    </div>

    <main class="content">
      <div v-if="filteredLogs.length === 0" style="text-align: center; padding: 40px; color: #999; font-weight: 600;">
        暂无符合条件的扫描日志
      </div>
      <div style="display: flex; flex-direction: column; gap: 16px;">
        <div v-for="log in filteredLogs" :key="log.id" 
             style="display: flex; gap: 12px; align-items: center;"
             @click="isManaging ? toggleSelection(log.id) : null"
             :style="{ cursor: isManaging ? 'pointer' : 'default' }"
        >
          <div v-if="isManaging" style="flex-shrink: 0;">
             <div class="checkbox" :class="{ checked: selectedIds.includes(log.id) }">
                <svg v-if="selectedIds.includes(log.id)" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
             </div>
          </div>
          <div class="log-card" style="flex: 1; background: white; border-radius: 16px; padding: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <div style="display: flex; align-items: center; gap: 8px;">
                 <span class="trigger-badge" :class="log.isAuto ? 'bg-auto' : 'bg-manual'">{{ log.isAuto ? '自动' : '主动' }}</span>
                 <span v-if="log.schedule" class="type-badge">{{ getScheduleType(log.schedule.type) }}</span>
              </div>
              <div style="font-size: 11px; color: #999; font-weight: 600;">{{ log.time }}</div>
            </div>
            
            <div v-if="log.schedule" style="margin-bottom: 12px;">
              <h4 style="font-size: 15px; font-weight: 800; color: #1a1a1a; margin-bottom: 4px;">{{ log.schedule.title }}</h4>
              <div style="font-size: 12px; color: #888;">关联日程触发</div>
            </div>
            <div v-else style="margin-bottom: 12px; font-size: 14px; font-weight: 700; color: #444;">全局环境扫描</div>

            <div style="background: #fafafa; border-radius: 12px; padding: 12px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; font-size: 12px;">
               <div style="color: #666;"><span style="font-weight: 700; color: #1a1a1a;">总计物品:</span> {{ log.summary?.total || 0 }}项</div>
               <div style="color: #666;"><span style="font-weight: 700; color: #52c41a;">找到:</span> {{ log.summary?.present_count || 0 }}项</div>
               <div style="color: #666;"><span style="font-weight: 700; color: #ff4d4f;">缺失:</span> {{ log.summary?.missing_count || 0 }}项</div>
               <div style="color: #666;"><span style="font-weight: 700; color: #1a1a1a;">定位:</span> <span style="display:inline-block; max-width: 80px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; vertical-align: bottom;">{{ log.location || '未知' }}</span></div>
            </div>

            <!-- Items list -->
            <div style="margin-top: 12px; display: flex; flex-wrap: wrap; gap: 6px;">
               <span v-for="item in log.items" :key="item.uid" 
                  style="padding: 4px 8px; border-radius: 6px; font-size: 10px; font-weight: 700;"
                  :style="{ background: item.present ? '#f6ffed' : '#fff1f0', color: item.present ? '#52c41a' : '#ff4d4f', border: item.present ? '1px solid #b7eb8f' : '1px solid #ffa39e' }"
               >
                  {{ item.name }}
               </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { readDataFromFile, saveDataToFile } from '../services/fileService'
import { showDelete } from '../services/messageService'

export default {
  name: 'ScanLogView',
  setup() {
    const router = useRouter()
    const logs = ref([])
    const filterType = ref('all')
    const isManaging = ref(false)
    const selectedIds = ref([])

    const types = [
      { label: '全部', value: 'all' },
      { label: '自动', value: 'auto' },
      { label: '主动', value: 'manual' },
      { label: '单次', value: 'type_specific' },
      { label: '周期', value: 'type_cycle' },
      { label: '多日', value: 'type_travel' },
    ]

    const loadLogs = async () => {
      const stored = await readDataFromFile('scan_logs.json')
      if (stored) logs.value = stored
    }

    const filteredLogs = computed(() => {
      if (filterType.value === 'all') return logs.value
      return logs.value.filter(log => {
         if (filterType.value === 'auto') return log.isAuto
         if (filterType.value === 'manual') return !log.isAuto
         if (filterType.value.startsWith('type_')) {
            return log.schedule && `type_${log.schedule.type}` === filterType.value
         }
         return true
      })
    })

    const getScheduleType = (type) => ({ specific: '单次', cycle: '周期', travel: '多日' }[type] || '未知')

    const toggleManage = () => {
      isManaging.value = !isManaging.value
      selectedIds.value = []
    }

    const toggleSelection = (id) => {
      const idx = selectedIds.value.indexOf(id)
      if (idx === -1) selectedIds.value.push(id)
      else selectedIds.value.splice(idx, 1)
    }

    const toggleSelectAll = () => {
      if (selectedIds.value.length === filteredLogs.value.length) {
        selectedIds.value = []
      } else {
        selectedIds.value = filteredLogs.value.map(log => log.id)
      }
    }

    const deleteSelected = async () => {
      if (selectedIds.value.length === 0) return
      logs.value = logs.value.filter(log => !selectedIds.value.includes(log.id))
      await saveDataToFile('scan_logs.json', logs.value)
      selectedIds.value = []
      showDelete('已删除所选日志')
      if (logs.value.length === 0) isManaging.value = false
    }

    onMounted(loadLogs)

    return { 
      router, logs, filterType, types, filteredLogs, getScheduleType,
      isManaging, selectedIds, toggleManage, toggleSelection, toggleSelectAll, deleteSelected
    }
  }
}
</script>

<style scoped>
.page-container {
  width: 100%;
  margin: 0 auto;
  padding: 32px 24px 80px 24px;
  background-color: var(--bg-page);
  flex: 1;
  min-height: 100vh;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: var(--bg-page);
  margin: -32px -24px 24px -24px;
  padding: 24px 24px 16px 24px;
  min-height: 48px;
}
.left-action { width: 90px; display: flex; align-items: center; justify-content: flex-start; }
.header-action { width: 90px; display: flex; align-items: center; justify-content: flex-end; }
.back-btn { display: flex; align-items: center; gap: 6px; padding: 8px 12px 8px 0; background: transparent; border: none; color: var(--text-muted); font-size: 14px; font-weight: 600; transition: all 0.2s; cursor: pointer; height: 36px; }
.back-btn:hover { color: var(--text-main); transform: translateX(-2px); }
.page-title { font-size: 20px; font-weight: 800; color: var(--text-main); margin: 0; text-align: center; flex: 1; display: flex; justify-content: center; }

.filter-row {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 12px;
  margin-top: 16px;
  margin-bottom: 28px;
  justify-content: center;
  flex-wrap: wrap;
}

.filter-chip { padding: 4px 10px; border-radius: 20px; background: var(--bg-card); color: var(--text-muted); font-size: 11px; font-weight: 700; white-space: nowrap; border: 1px solid var(--border-color); cursor: pointer; transition: all 0.2s; box-shadow: 0 2px 8px rgba(0,0,0,0.02); }
.filter-chip.active { background: var(--primary); color: #000; font-weight: 800; border-color: var(--primary); }

.trigger-badge { padding: 4px 8px; border-radius: 8px; font-size: 11px; font-weight: 800; color: white; display: inline-block; }
.bg-auto { background: var(--text-main); color: var(--bg-card); }
.bg-manual { background: #1890ff; }
.type-badge { padding: 4px 8px; border-radius: 8px; font-size: 11px; font-weight: 700; color: var(--text-muted); background: var(--bg-card); border: 1px solid var(--border-color); display: inline-block; }

.content { padding-top: 8px; }
::-webkit-scrollbar { display: none; }

.manage-btn { background: transparent; border: none; font-size: 14px; font-weight: 700; color: var(--text-main); cursor: pointer; display: flex; align-items: center; justify-content: flex-end; width: 100%; transition: all 0.2s; }
.manage-btn:hover { color: var(--primary); }
.checkbox { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--border-color); display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
.checkbox.checked { background: var(--text-main); border-color: var(--text-main); }

.manage-actions { display: flex; align-items: center; gap: 16px; white-space: nowrap; }
.manage-action-btn { background: transparent; border: none; font-size: 14px; font-weight: 700; color: var(--text-main); cursor: pointer; padding: 4px 0; white-space: nowrap; }
.manage-action-btn.delete { color: #ff4d4f; }
</style>
