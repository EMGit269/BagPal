<template>
  <div class="page-container">
    <div class="header">
      <button class="back-btn" @click="$router.push('/my')">
        <span class="icon">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </span>
        返回
      </button>
      <h1 class="page-title">全局设置</h1>
      <div class="header-action"></div>
    </div>

    <main class="content">
      <!-- 开发与调试数据 -->
      <section class="dev-section">
        <div class="section-title-row">
          <h3>开发与调试</h3>
          <span class="badge">模拟数据中心</span>
        </div>
        
        <div class="dev-card">
          <div class="config-form">
            <h4>录入新模拟配置</h4>
            <div class="form-grid">
              <div class="input-group">
                <input type="text" v-model="newDevData.name" placeholder="配置名称">
              </div>
              <div class="input-group">
                <textarea v-model="newDevData.content" placeholder="输入模拟 RFID JSON"></textarea>
              </div>
            </div>
            <button class="primary-btn" @click="addDevData" :disabled="!newDevData.name || !newDevData.content">保存配置</button>
          </div>

          <div class="config-list">
            <h4>待负载配置列表</h4>
            <div v-if="devDataList.length === 0" class="empty-state">
              <p>暂无数据</p>
            </div>
            <div v-else class="data-items">
              <div 
                v-for="item in devDataList" 
                :key="item.id"
                class="data-item" 
                :class="{ active: currentDevDataId === item.id }"
              >
                <div class="data-main">
                  <span class="data-dot"></span>
                  <div class="data-text">
                    <p class="data-name">{{ item.name }}</p>
                    <p class="data-time">{{ item.createdAt }}</p>
                  </div>
                </div>
                <div class="data-actions">
                  <button class="select-chip" @click="selectDevData(item.id)">{{ currentDevDataId === item.id ? '已载入' : '载入' }}</button>
                  <button class="delete-icon" @click="deleteDevData(item.id)">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      <!-- 外观设置 -->
      <section class="dev-section">
        <div class="section-title-row">
          <h3>界面外观</h3>
        </div>
        <div class="dev-card">
          <div class="theme-selector">
            <div class="theme-option" :class="{ active: themeMode === 'light' }" @click="setTheme('light')">
              浅色
            </div>
            <div class="theme-option" :class="{ active: themeMode === 'dark' }" @click="setTheme('dark')">
              深色
            </div>
            <div class="theme-option" :class="{ active: themeMode === 'system' }" @click="setTheme('system')">
              跟随系统
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import { saveDataToFile, readDataFromFile } from '../services/fileService'
import { showSuccess, showError } from '../services/messageService'

export default {
  name: 'SettingsView',
  setup() {
    const devDataList = ref([])
    const newDevData = ref({ name: '标准书包配置', content: '{\n  "device_id": "BAG001",\n  "timestamp": 1700000000,\n  "items": [\n    {"uid": "TAG001"},\n    {"uid": "TAG002"}\n  ]\n}' })
    const currentDevDataId = ref('')
    const DEV_DATA_FILE = 'dev_data.json'
    const CURRENT_DATA_FILE = 'current_dev_data.json'

    const loadDevData = async () => {
      const data = await readDataFromFile(DEV_DATA_FILE)
      if (data) devDataList.value = data
      const current = await readDataFromFile(CURRENT_DATA_FILE)
      if (current) currentDevDataId.value = current.currentId
    }

    const addDevData = async () => {
      try {
        JSON.parse(newDevData.value.content)
        const newData = { id: Date.now().toString(), name: newDevData.value.name, content: newDevData.value.content, createdAt: new Date().toLocaleString() }
        devDataList.value.push(newData)
        await saveDataToFile(DEV_DATA_FILE, devDataList.value)
        newDevData.value = { name: '', content: '' }
        showSuccess('配置已添加')
      } catch (e) {
        showError('无效的 JSON 格式')
      }
    }

    const deleteDevData = async (id) => {
      devDataList.value = devDataList.value.filter(i => i.id !== id)
      if (currentDevDataId.value === id) currentDevDataId.value = ''
      await saveDataToFile(DEV_DATA_FILE, devDataList.value)
      await saveDataToFile(CURRENT_DATA_FILE, { currentId: currentDevDataId.value })
    }

    const selectDevData = async (id) => {
      currentDevDataId.value = id
      await saveDataToFile(CURRENT_DATA_FILE, { currentId: id })
      showSuccess('模拟数据载入成功')
    }

    const themeMode = ref(localStorage.getItem('theme') || 'system')

    const setTheme = (mode) => {
      themeMode.value = mode
      localStorage.setItem('theme', mode)
      if (mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.body.classList.add('dark-mode')
      } else {
        document.body.classList.remove('dark-mode')
      }
    }

    onMounted(() => {
      loadDevData()
    })

    return { devDataList, newDevData, currentDevDataId, addDevData, deleteDevData, selectDevData, themeMode, setTheme }
  }
}
</script>

<style scoped>
.page-container { width: 100%; margin: 0 auto; padding: 32px 24px 80px 24px; background-color: var(--bg-card); flex: 1; min-height: 0; }
.header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 32px; position: sticky; top: 0; z-index: 100; background-color: var(--bg-card); margin: -32px -24px 32px -24px; padding: 24px 24px 16px 24px; }
.back-btn { display: flex; align-items: center; gap: 6px; padding: 8px 12px 8px 0; background: transparent; border: none; color: var(--text-muted); font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
.page-title { font-size: 20px; font-weight: 700; color: var(--text-main); margin: 0; }
.header-action { width: 80px; }
.content { display: flex; flex-direction: column; gap: 32px; }

.section-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.section-title-row h3 { margin: 0; font-size: 16px; color: var(--text-main); font-weight: 700; }
.badge { font-size: 11px; background: var(--bg-page); padding: 4px 10px; border-radius: 20px; color: var(--text-muted); font-weight: 600; }

.dev-card { background: var(--bg-card); border-radius: 20px; padding: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.03); border: 1px solid var(--border-color); }
.config-form { margin-bottom: 24px; }
.config-form h4 { font-size: 14px; font-weight: 700; color: var(--text-main); margin: 0 0 12px; }
.config-list h4 { font-size: 14px; font-weight: 700; color: var(--text-main); margin: 0 0 12px; }
.form-grid { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
.input-group input { width: 100%; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--border-color); background: var(--bg-page); color: var(--text-main); font-size: 14px; box-sizing: border-box; transition: all 0.2s; }
.input-group input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(255,214,0,0.15); outline: none; }
.input-group textarea { width: 100%; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--border-color); background: var(--bg-page); color: var(--text-main); font-size: 13px; min-height: 100px; font-family: 'JetBrains Mono', monospace; box-sizing: border-box; resize: vertical; transition: all 0.2s; }
.input-group textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(255,214,0,0.15); outline: none; }
.primary-btn { width: 100%; padding: 14px; border-radius: 12px; background: var(--primary); color: #000; border: none; font-weight: 800; font-size: 15px; cursor: pointer; transition: all 0.2s; }
.primary-btn:disabled { background: var(--bg-page); color: var(--text-muted); cursor: not-allowed; }

.data-items { display: flex; flex-direction: column; gap: 10px; }
.data-item { display: flex; align-items: center; justify-content: space-between; padding: 14px; background: var(--bg-card); border-radius: 14px; border: 1px solid var(--border-color); transition: all 0.2s; }
.data-item.active { background: var(--bg-page); border-color: var(--primary); }
.data-main { display: flex; align-items: center; gap: 10px; flex: 1; }
.data-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--border-color); flex-shrink: 0; }
.data-item.active .data-dot { background: var(--primary); }
.data-text { flex: 1; }
.data-name { margin: 0; font-weight: 700; font-size: 14px; color: var(--text-main); }
.data-time { margin: 2px 0 0; font-size: 11px; color: var(--text-muted); }
.data-actions { display: flex; align-items: center; gap: 8px; }
.select-chip { padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 700; background: var(--text-main); color: var(--bg-card); border: none; cursor: pointer; transition: all 0.2s; }
.data-item.active .select-chip { background: var(--primary); color: #000; }
.delete-icon { width: 28px; height: 28px; border-radius: 8px; border: none; background: transparent; color: #ccc; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; }
.delete-icon:active { color: #ff4d4f; }

.empty-state { text-align: center; padding: 32px; border: 2px dashed var(--border-color); border-radius: 16px; color: var(--text-muted); }
.empty-state p { margin: 0; font-weight: 600; color: var(--text-muted); font-size: 14px; }

.theme-selector {
  display: flex;
  background: var(--bg-page);
  border-radius: 12px;
  padding: 4px;
}
.theme-option {
  flex: 1;
  text-align: center;
  padding: 10px 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-muted);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
}
.theme-option.active {
  background: var(--bg-card);
  color: var(--text-main);
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}
</style>
