<template>
  <div class="page-container ai-page-minimal">
    <div class="header">
      <router-link to="/" class="back-btn">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        返回
      </router-link>
      <h1 class="page-title">BagPal助手</h1>
      <div class="header-actions">
        <button class="debug-toggle-btn" :class="{ active: isDebugMode }" @click="isDebugMode = !isDebugMode" title="调试模式">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
          </svg>
        </button>
        <button class="reset-chat-btn" @click="resetChat" title="新对话">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"></path>
          </svg>
        </button>
      </div>
    </div>

    <!-- 新对话确认弹窗 -->
    <ConfirmDialog 
      :visible="showResetConfirm" 
      title="开启新对话" 
      message="确定要清空当前所有对话记录吗？此操作不可撤销。" 
      confirmText="确定开启"
      cancelText="暂不"
      @confirm="handleResetConfirm" 
      @cancel="showResetConfirm = false"
    >
      <template #icon>
        <div class="reset-icon-premium">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14"></path>
          </svg>
        </div>
      </template>
    </ConfirmDialog>

    <main class="chat-viewport">
      <div class="chat-scroller" ref="messageBox">
        <div v-for="(msg, index) in messages" :key="index" :class="['message-row', msg.role]">
          <!-- 用户消息 (内容在前，头像在后) -->
          <template v-if="msg.role === 'user'">
            <div class="msg-content-wrapper">
              <div class="user-message-header">
                <div class="user-uid">用户</div>
              </div>
              <div class="simple-text user-text">
                {{ msg.content }}
                <!-- 已发送图片附件预览 -->
                <div v-if="msg.images && msg.images.length > 0" class="user-attached-images">
                  <img v-for="(img, i) in msg.images" :key="i" :src="img.preview" class="user-thumbnail">
                </div>
              </div>
            </div>
            <div class="avatar-lane">
              <div class="avatar-minimal avatar-placeholder-user">👤</div>
            </div>
          </template>

          <!-- AI消息 (头像在前，内容在后) -->
          <template v-else>
            <div class="avatar-lane">
              <div :class="['avatar-minimal', msg.isAvatarOnly ? 'theme-gold' : 'avatar-placeholder']">
                {{ msg.isAvatarOnly ? '@_@' : '' }}
              </div>
            </div>
            <div class="msg-content-wrapper">
              <!-- AI Header -->
              <div v-if="!!msg.isAvatarOnly" class="bot-message-header">
                <div class="bot-name-text">丢泡</div>
              </div>
              
              <!-- 1. 历史思考过程 -->
              <template v-if="msg.thinkingHistory && msg.thinkingHistory.length > 0">
                <details 
                  v-for="(think, idx) in msg.thinkingHistory" 
                  :key="idx" 
                  :open="think.isExpanded" 
                  class="thinking-details thinking-completed-details"
                  @toggle="think.isExpanded = $event.target.open"
                >
                  <summary class="thinking-summary">
                    <span class="step-icon">✓</span>
                    {{ getCompletedText(think.text || think) }}
                  </summary>
                  <div 
                    class="thinking-content markdown-body" 
                    v-html="renderMarkdown(think.renderedText || think.text || think)"
                  ></div>
                </details>
              </template>
              
              <!-- 2. 当前思考过程 -->
              <details v-if="msg.thinking" class="thinking-details active-thinking-block" open>
                <summary class="thinking-summary">
                  <div class="thinking-loader">
                    <span></span><span></span><span></span>
                  </div>
                  <span class="thinking-status-text">思考规划中...</span>
                </summary>
                <div class="thinking-content">{{ msg.thinking }}</div>
              </details>

              <!-- 3. 执行状态 -->
              <div v-if="msg.status" class="status-tip">{{ msg.status }}</div>

              <!-- 4. 最终文本 -->
              <transition name="fade">
                <div v-if="msg.showContent && (msg.renderedContent || msg.content)" class="markdown-container">
                  <div class="markdown-body" v-html="renderMarkdown(msg.renderedContent)"></div>
                  <span v-if="msg.isStreaming || msg.renderedContent.length < msg.content.length" class="streaming-cursor"></span>
                </div>
              </transition>

              <!-- 5. 日程卡片 -->
              <transition name="premium-card">
                <div v-if="msg.showSuggestions">
                  <div v-for="(sug, sIndex) in (msg.suggestions || [])" :key="sIndex" class="draft-card schedule-card premium-entry" :class="{ 'delete-action': sug.actionType === 'delete' }">
                    <div class="laser-scanner"></div>
                    <div class="schedule-top-right">
                      <span class="action-badge" v-if="sug.actionType">{{ sug.actionType === 'delete' ? '删除确认' : '修改确认' }}</span>
                      <span class="schedule-type-text" v-else>{{ getTypeText(sug.type) }}日程</span>
                    </div>
                    <div class="schedule-main">
                      <h4 class="schedule-title stagger-1">{{ sug.title }}</h4>
                      <div class="schedule-meta">
                        <div class="meta-item stagger-2" v-if="sug.date || sug.startDate || sug.endDate"><span class="meta-icon"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg></span>
                          <span v-if="sug.type === 'travel'">{{ sug.startDate }} {{ sug.startTime }} 至 {{ sug.endDate }} {{ sug.endTime }}</span>
                          <span v-else-if="sug.type === 'cycle'">{{ formatWeekDays(sug.weekDays) }} {{ sug.time }}</span>
                          <span v-else>{{ sug.date }} {{ sug.time }}</span>
                        </div>
                        <div class="meta-item reminder stagger-3" v-if="sug.reminder && sug.reminder !== '0'"><span class="meta-icon"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 01-3.46 0"></path></svg></span>提前 {{ sug.reminder }} 分钟自检</div>
                        <div class="meta-item tags stagger-4" v-if="sug.targetTags && sug.targetTags.length > 0"><span class="meta-icon"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg></span>
                          <div class="tag-chips"><span v-for="tagUid in sug.targetTags" :key="tagUid" class="tag-chip lit-up">{{ getTagName(tagUid) }}</span></div>
                        </div>
                        <div class="meta-item note stagger-5" v-if="sug.note"><span class="meta-icon"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></span>{{ sug.note }}</div>
                      </div>
                    </div>
                    <button class="confirm-btn stagger-6" @click="applySuggestion(sug, index, sIndex)" :disabled="sug.applied">
                      {{ sug.applied ? (sug.actionType === 'delete' ? '已删除' : sug.actionType === 'update' ? '已修改' : '已加入日程') : (sug.actionType === 'delete' ? '确认删除' : sug.actionType === 'update' ? '确认修改' : '确认并加入') }}
                    </button>
                  </div>
                </div>
              </transition>
            </div>
          </template>
        </div>

        <!-- 实时输入指示 -->
        <div v-if="isTyping" class="message-row bot active-typing">
          <div class="avatar-minimal avatar-placeholder"></div>
          <div class="msg-content-wrapper">
             <div class="typing-indicator">...</div>
          </div>
        </div>
      </div>
    </main>

    <!-- 输入聚合区域 - 浮动在最层，不遮挡滚动视图 -->
    <div class="input-aggregator">
      <div v-if="pendingImages.length > 0" class="image-mount-shelf">
        <div v-for="(img, idx) in pendingImages" :key="idx" class="mount-card">
          <img :src="img.preview" class="mount-preview">
          <div class="mount-overlay" v-if="img.status === 'processing'">
            <div class="processing-content">
              <div class="mini-spinner"></div>
              <div class="mount-status-label">{{ img.statusText || '正在启动' }}</div>
              <div class="progress-bar" v-if="img.progress > 0">
                <div class="progress-fill" :style="{ width: img.progress + '%' }"></div>
              </div>
            </div>
          </div>
          <button class="remove-mount" @click="removeImage(idx)">×</button>
          <div v-if="img.ocrText && img.ocrText !== '[识别失败]'" class="ocr-preview">识别完成</div>
        </div>
      </div>

      <div class="input-container-minimal">
        <div class="ocr-status-tip" v-if="!isOCRReady">
          <span class="pulse-dot"></span>
          OCR引擎加载中...
        </div>
        <div class="minimal-input-box">
          <button class="icon-action" @click="triggerFileUpload" :disabled="isLoading">
            <span class="plus-icon">+</span>
          </button>
          <input 
            type="text" 
            v-model="inputText" 
            placeholder="发送给 BagPal..." 
            @keyup.enter="handleSend"
            :disabled="isLoading"
          >
          <button class="send-action-circle" @click="handleSend" :disabled="!inputText.trim() && pendingImages.length === 0 || isLoading || pendingImages.some(img => img.status === 'processing')">
            <svg viewBox="0 0 24 24" style="width: 22px; height: 22px; flex: none; display: block;" fill="white">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </div>
        <input type="file" ref="fileInput" @change="onFileChange" hidden accept="image/*" multiple>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, nextTick, onMounted } from 'vue'
import { aiService } from '../services/aiService'
import { readDataFromFile, saveDataToFile, loadGlobalTags, loadDevices, loadScanLogs, loadSchedules, saveSchedules } from '../services/fileService'
import { getWeatherForecast } from '../services/weatherService'
import { showSuccess, showError } from '../services/messageService'
import ConfirmDialog from '../components/ConfirmDialog.vue'

export default {
  name: 'AiAssistantView',
  components: {
    ConfirmDialog
  },
  setup() {
    const messages = ref([])
    const chatHistory = ref([])
    const inputText = ref('')
    const isLoading = ref(false)
    const isTyping = ref(false)
    const fileInput = ref(null)
    const messageBox = ref(null)
    const pendingImages = ref([])
    const globalTags = ref([])
    const isOCRReady = ref(false)
    const isDebugMode = ref(localStorage.getItem('bagpal_debug') === 'true')
    
    // 从本地存储加载对话数据
    const loadPersistence = () => {
      try {
        const savedMessages = localStorage.getItem('bagpal_ai_messages')
        const savedHistory = localStorage.getItem('bagpal_ai_history')
        if (savedMessages) messages.value = JSON.parse(savedMessages)
        if (savedHistory) chatHistory.value = JSON.parse(savedHistory)
      } catch (e) {
        console.error('Persistence load failed:', e)
      }
    }
    
    // 保存对话到本地存储
    const savePersistence = () => {
      localStorage.setItem('bagpal_ai_messages', JSON.stringify(messages.value.slice(-50))) // 仅保留最近 50 条防止体积过大
      localStorage.setItem('bagpal_ai_history', JSON.stringify(chatHistory.value.slice(-30))) // 历史上下文也限制长度
      localStorage.setItem('bagpal_debug', isDebugMode.value)
    }

    const showResetConfirm = ref(false)

    const resetChat = () => {
      showResetConfirm.value = true
    }

    const handleResetConfirm = () => {
      messages.value = []
      chatHistory.value = []
      localStorage.removeItem('bagpal_ai_messages')
      localStorage.removeItem('bagpal_ai_history')
      showSuccess('已开启新话题')
      showResetConfirm.value = false
    }

    const loadGlobalTagsData = async () => {
      const data = await loadGlobalTags()
      if (data) globalTags.value = data
    }

    const getTagName = (uid) => {
      const tag = globalTags.value.find(t => t.uid === uid)
      return tag ? tag.name : '未知标签'
    }

    const formatWeekDays = (weekDays) => {
      const labels = { '0': '周日', '1': '周一', '2': '周二', '3': '周三', '4': '周四', '5': '周五', '6': '周六' }
      return weekDays ? weekDays.map(day => labels[day]).join('、') : ''
    }

    const formatInterval = (val) => {
      const minutes = parseInt(val) || 30
      if (minutes < 60) return `${minutes}分钟`
      return `${minutes / 60}小时`
    }

    const scroll = (smooth = false) => {
      nextTick(() => {
        if (messageBox.value) {
          messageBox.value.scrollTo({
            top: messageBox.value.scrollHeight,
            behavior: smooth ? 'smooth' : 'auto'
          })
        }
      })
    }

    const runTool = async (call, botMsg) => {
      if (isDebugMode.value) {
        console.log(`[DEBUG] 🔧 调用工具: ${call.function.name}`, JSON.parse(call.function.arguments || '{}'))
      }
      
      let result = "{}"
      
      if (call.function.name === 'read_user_tags_and_devices') {
        const tags = await loadGlobalTags()
        const devices = await loadDevices()
        result = JSON.stringify({ tags: tags, hardware: devices.map(d=>d.name) })
      } else if (call.function.name === 'draft_schedule') {
        const args = JSON.parse(call.function.arguments)
        const tags = await loadGlobalTags()
        
        const scheduleData = {
          title: args.title,
          type: args.type,
          date: args.date || '',
          weekDays: args.weekDays || [],
          time: args.time || '',
          reminder: args.reminder || '0',
          startDate: args.startDate || '',
          endDate: args.endDate || '',
          startTime: args.startTime || '',
          endTime: args.endTime || '',
          detectionInterval: args.detectionInterval || '30',
          targetTags: [],
          note: args.note || ''
        }
        
        if (args.targetTagNames && args.targetTagNames.length > 0) {
          scheduleData.targetTags = tags
            .filter(t => args.targetTagNames.includes(t.name))
            .map(t => t.uid)
        }
        
        if (!botMsg.suggestions) botMsg.suggestions = []
        botMsg.suggestions.push({ ...scheduleData, applied: false })
        result = JSON.stringify({ status: 'shown' })
      } else if (call.function.name === 'get_weather_forecast') {
        const args = JSON.parse(call.function.arguments)
        const forecast = await getWeatherForecast(args.city_name, args.days || 3, args.target_dates)
        result = JSON.stringify(forecast || { error: '查询失败' })
      } else if (call.function.name === 'query_scan_logs') {
        const args = JSON.parse(call.function.arguments)
        const logs = await loadScanLogs()
        
        let filteredLogs = logs
        if (args.start_date) {
          filteredLogs = filteredLogs.filter(log => log.time >= args.start_date)
        }
        if (args.end_date) {
          // Add time to end_date to include the whole day
          const endDateBound = args.end_date + ' 23:59:59'
          filteredLogs = filteredLogs.filter(log => log.time <= endDateBound)
        }
        
        let logResults = []
        if (args.item_name) {
          // 如果指定了物品，返回该物品在各次扫描中的状态
          logResults = filteredLogs.slice(0, 10).map(log => {
            const item = log.items.find(i => i.name === args.item_name)
            return {
              time: log.time,
              location: log.location,
              status: item ? (item.present ? '已检测到' : '未检测到') : '未包含在此次扫描中',
              item: args.item_name
            }
          })
        } else {
          // 否则返回整体扫描汇总
          logResults = filteredLogs.slice(0, 10).map(log => ({
            time: log.time,
            location: log.location,
            status: `扫描到 ${log.summary.present_count}/${log.summary.total} 件物品`
          }))
        }
        
        result = JSON.stringify(logResults.length > 0 ? logResults : { message: '未找到相关扫描记录' })
      } else if (call.function.name === 'list_schedules') {
        const schedules = await loadSchedules()
        result = JSON.stringify(schedules.map(s => ({
          id: s.id,
          title: s.title,
          type: s.type
        })))
      } else if (call.function.name === 'get_schedule_detail') {
        const args = JSON.parse(call.function.arguments)
        const schedules = await loadSchedules()
        const schedule = schedules.find(s => s.id === args.schedule_id)
        result = JSON.stringify(schedule || { error: '日程不存在' })
      } else if (call.function.name === 'delete_schedule') {
        const args = JSON.parse(call.function.arguments)
        const schedules = await loadSchedules()
        const scheduleToDelete = schedules.find(s => s.id === args.schedule_id)
        
        if (!scheduleToDelete) return JSON.stringify({ status: 'error', message: '日程不存在' })
        
        if (!botMsg.suggestions) botMsg.suggestions = []
        botMsg.suggestions.push({ 
          ...scheduleToDelete, 
          actionType: 'delete', 
          applied: false 
        })
        result = JSON.stringify({ status: 'pending', message: '已展示删除确认卡片' })
      } else if (call.function.name === 'update_schedule') {
        const args = JSON.parse(call.function.arguments)
        const schedules = await loadSchedules()
        const idx = schedules.findIndex(s => s.id === args.schedule_id)
        
        if (idx !== -1) {
          const tags = await loadGlobalTags()
          const current = { ...schedules[idx] }
          
          // 更新字段
          if (args.title) current.title = args.title
          if (args.type) current.type = args.type
          if (args.date) current.date = args.date
          if (args.weekDays) current.weekDays = args.weekDays
          if (args.time) current.time = args.time
          if (args.reminder) current.reminder = args.reminder
          if (args.startDate) current.startDate = args.startDate
          if (args.endDate) current.endDate = args.endDate
          if (args.startTime) current.startTime = args.startTime
          if (args.endTime) current.endTime = args.endTime
          if (args.detectionInterval) current.detectionInterval = args.detectionInterval
          if (args.note) current.note = args.note
          
          if (args.targetTagNames) {
            current.targetTags = tags
              .filter(t => args.targetTagNames.includes(t.name))
              .map(t => t.uid)
          }
          
          if (!botMsg.suggestions) botMsg.suggestions = []
          botMsg.suggestions.push({ 
            ...current, 
            actionType: 'update', 
            applied: false 
          })
          result = JSON.stringify({ status: 'pending', message: '已展示修改确认卡片' })
        } else {
          result = JSON.stringify({ status: 'error', message: '日程不存在' })
        }
      }
      
      if (isDebugMode.value) {
        console.log(`[DEBUG] ✅ 工具返回:`, JSON.parse(result))
      }
      return result
    }

    // 转换思考文本为完成状态
    const getCompletedText = (text) => {
      if (!text) return ''
      if (text.includes('天气')) return '已同步天气数据'
      if (text.includes('物品库') || text.includes('标签库') || text.includes('tags')) return '已同步物品库配置'
      if (text.includes('日志') || text.includes('记录') || text.includes('轨迹') || text.includes('扫描')) return '已检索历史日志'
      if (text.includes('日程') || text.includes('方案') || text.includes('草案')) return '已同步日程详情'
      if (text.includes('修改') || text.includes('更新')) return '已完成日程更新'
      if (text.includes('删除')) return '已移除指定日程'
      if (text.includes('列表') || text.includes('清单')) return '已获取日程清单'
      if (text.includes('图片') || text.includes('图像')) return '已完成图像分析'
      if (text.includes('思考') || text.includes('规划')) return '已完成规划思考'
      if (text.includes('查询') || text.includes('检索')) return '已完成信息检索'
      return '已完成任务'
    }
    
    // 判断是否应该默认展开某个思考步骤
    const shouldOpenByDefault = (text) => {
      return true
    }

    const callAI = async (botMsg, isToolFollowUp = false) => {
      isTyping.value = true
      
      // 如果没有传入 botMsg（异常情况），创建一个新的
      if (!botMsg) {
        botMsg = { 
          role: 'bot', 
          content: '', 
          thinking: '', 
          status: '', 
          suggestions: [], 
          thinkingHistory: [],
          showContent: false,
          showSuggestions: false,
          isAvatarOnly: false,
          renderedContent: '',
          isStreaming: false
        }
        messages.value.push(botMsg)
      }
      
      try {
        // 先显示当前思考（如果有的话）
        if (botMsg.thinking) {
          botMsg.showContent = true
          scroll()
        }
        
        // 重置状态
        botMsg.content = ''
        botMsg.renderedContent = ''
        botMsg.showSuggestions = false
        botMsg.isStreaming = true
        
        // 用于保存本轮接收的所有内容
        let thisTimeContent = ''
        
        const result = await aiService.chatStream(chatHistory.value, (chunk) => {
          isTyping.value = false
          if (chunk.type === 'content') {
            thisTimeContent = chunk.content
            botMsg.content = chunk.content
          }
        })
        
        // 接收完成后，一次性展示全部内容
        botMsg.isStreaming = false
        botMsg.renderedContent = botMsg.content
        botMsg.showContent = true
        scroll()

        chatHistory.value.push(result)

        // 处理工具调用
        if (result.tool_calls && result.tool_calls.length > 0) {
          const tc = result.tool_calls[0]
          
          // 如果本轮有内容产出，存入历史记录
          if (thisTimeContent) {
            // 新灰色卡片出现时，折叠之前的灰色卡片，新卡片保持展开
            botMsg.thinkingHistory.forEach(h => h.isExpanded = false)
            botMsg.thinkingHistory.push({
              text: thisTimeContent,
              completed: true,
              renderedText: thisTimeContent,
              isExpanded: true
            })
            botMsg.content = ''
            botMsg.renderedContent = ''
            botMsg.showContent = false
          }
          
          // 准备下一阶段
          const toolNameMap = {
            'read_user_tags_and_devices': '正在同步物品库与感应设备配置...',
            'get_weather_forecast': '正在调取实时天气数据...',
            'query_scan_logs': '正在检索历史扫描日志...',
            'list_schedules': '正在调取日程清单...',
            'get_schedule_detail': '正在读取日程详细信息...',
            'update_schedule': '正在提交日程修改...',
            'delete_schedule': '正在移除指定日程...',
            'draft_schedule': '正在生成智能保障方案...'
          }
          
          botMsg.thinking = toolNameMap[tc.function.name] || `正在执行 ${tc.function.name}...`
          
          scroll()
          const toolRes = await runTool(tc, botMsg)
          chatHistory.value.push({
            role: 'tool',
            tool_call_id: tc.id,
            name: tc.function.name,
            content: toolRes
          })
          
          // 递归调用继续对话
          await callAI(botMsg, true)
        } else {
          // 当前轮次结束，折叠所有思考过程
          if (botMsg.thinkingHistory) {
            botMsg.thinkingHistory.forEach(h => h.isExpanded = false)
          }
          botMsg.thinking = ''
          botMsg.showContent = true
          
          // 如果产生了建议卡片，立即展开
          if (botMsg.suggestions && botMsg.suggestions.length > 0) {
            botMsg.showSuggestions = true
            scroll(true)
            // 时间稍微延长，确保大部分阶梯动画已展示出高度
            setTimeout(() => scroll(true), 500)
          } else {
            scroll()
          }
        }
      } catch (e) {
        if (botMsg.thinking) {
          if (botMsg.thinkingHistory) {
            botMsg.thinkingHistory.forEach(h => h.isExpanded = false)
          }
          botMsg.thinkingHistory.push({
            text: botMsg.thinking,
            completed: true,
            renderedText: botMsg.thinking,
            isExpanded: false
          })
          botMsg.thinking = ''
        }
        
        botMsg.content = `[连接错误]: ${e.message}`
        botMsg.renderedContent = botMsg.content
        botMsg.showContent = true
        showError('无法连接到大脑，请检查网络或API Key')
      } finally {
        isTyping.value = false
        savePersistence()
        scroll()
      }
    }

    const handleSend = async () => {
      // 获取当前时间信息
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      const hours = String(now.getHours()).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')
      const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
      const weekDay = weekDays[now.getDay()]
      
      const timeInfo = `# 时间参考\n当前时间：${year}年${month}月${day}日 ${weekDay} ${hours}:${minutes}\n\n`
      
      let finalPrompt = inputText.value.trim()
      
      // 聚合挂载图片的 OCR 结果
      if (pendingImages.value.length > 0) {
        const ocrResults = pendingImages.value
          .map((img, i) => {
            if (img.ocrText && img.ocrText.trim()) {
              return `[图片内容 ${i+1}]: ${img.ocrText}`
            }
            return `[图片 ${i+1}]: (已挂载)`
          })
          .join('\n')
        
        finalPrompt = finalPrompt ? `${timeInfo}${finalPrompt}\n\n${ocrResults}` : `${timeInfo}${ocrResults}`
      } else {
        finalPrompt = `${timeInfo}${finalPrompt}`
      }

      if (!finalPrompt || isLoading.value) return

      // 用户消息展示原始文本
      const displayContent = inputText.value.trim() || '分析图片'
      messages.value.push({ 
        role: 'user', 
        content: displayContent,
        images: [...pendingImages.value] 
      })
      
      // 用户消息之后，立刻加一个只有AI头像的消息
      messages.value.push({ 
        role: 'bot', 
        content: '', 
        thinking: '', 
        status: '', 
        suggestions: [], 
        thinkingHistory: [], 
        showContent: false, 
        showSuggestions: false, 
        isAvatarOnly: true 
      })
      
      // 再创建真正用于AI回复的消息（没有头像）
      const botMsg = { 
        role: 'bot', 
        content: '', 
        thinking: '', 
        status: '', 
        suggestions: [], 
        thinkingHistory: [], 
        showContent: false, 
        showSuggestions: false,
        isAvatarOnly: false,
        renderedContent: '',
        isStreaming: false
      }
      messages.value.push(botMsg)
      
      // 发送给 AI 的则包含聚合信息
      chatHistory.value.push({ role: 'user', content: finalPrompt })
      
      inputText.value = ''
      pendingImages.value = []
      isLoading.value = true
      savePersistence() // 发送时保存一次
      await callAI(botMsg)
      isLoading.value = false
    }

    const triggerFileUpload = () => fileInput.value.click()

    // 图像压缩工具：将 base64 压缩到指定尺寸和质量
    const compressImage = (base64, maxWidth = 1200, quality = 0.8) => {
      return new Promise((resolve) => {
        const img = new Image()
        img.src = base64
        img.onload = () => {
          const canvas = document.createElement('canvas')
          let width = img.width
          let height = img.height

          if (width > height) {
            if (width > maxWidth) {
              height *= maxWidth / width
              width = maxWidth
            }
          } else {
            if (height > maxWidth) {
              width *= maxWidth / height
              height = maxWidth
            }
          }

          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, width, height)
          resolve(canvas.toDataURL('image/jpeg', quality))
        }
      })
    }

    const onFileChange = (e) => {
      const files = Array.from(e.target.files)
      files.forEach(file => {
        const reader = new FileReader()
        reader.onload = async (ev) => {
          const rawBase64 = ev.target.result
          
          // 预先显示一个处理占位符
          const index = pendingImages.value.length
          pendingImages.value.push({ 
            file, 
            preview: rawBase64, 
            ocrText: '', 
            status: 'processing',
            statusText: '准备识别...',
            progress: 0
          })

          try {
            // 核心优化：先进行本地压缩，极大减少处理压力
            pendingImages.value[index].statusText = '压缩图片...'
            const compressedBase64 = await compressImage(rawBase64)
            
            console.log('Using local OCR only...')
            
            // 初始化 OCR 并显示进度
            const text = await aiService.recognizeImageText(compressedBase64, (progressInfo) => {
              if (pendingImages.value[index]) {
                pendingImages.value[index].statusText = progressInfo.message
                pendingImages.value[index].progress = progressInfo.progress
              }
            })
            
            if (pendingImages.value[index]) {
              pendingImages.value[index].ocrText = text
              pendingImages.value[index].status = 'ready'
              pendingImages.value[index].statusText = '识别完成'
            }
          } catch (err) {
            console.error('Image processing failed:', err)
            if (pendingImages.value[index]) {
              pendingImages.value[index].status = 'failed'
              pendingImages.value[index].statusText = '识别失败'
              pendingImages.value[index].ocrText = '[识别失败]'
            }
          }
        }
        reader.readAsDataURL(file)
      })
      e.target.value = '' // Reset for same file selection
    }

    const removeImage = (idx) => {
      pendingImages.value.splice(idx, 1)
    }

    const applySuggestion = async (s, msgIdx, sugIdx) => {
      const list = await loadSchedules()
      
      if (s.actionType === 'delete') {
        const newList = list.filter(item => item.id !== s.id)
        await saveSchedules(newList)
        showSuccess('日程已删除')
      } else if (s.actionType === 'update') {
        const idx = list.findIndex(item => item.id === s.id)
        if (idx !== -1) {
          const updatedItem = { ...s }
          delete updatedItem.actionType
          delete updatedItem.applied
          list[idx] = updatedItem
          await saveSchedules(list)
          showSuccess('日程已更新')
        } else {
          showError('日程不存在或已被删除')
          return
        }
      } else {
        // 默认：创建
        list.push({ id: Date.now().toString() + sugIdx, ...s })
        await saveSchedules(list)
        showSuccess('日程已添加')
      }
      
      messages.value[msgIdx].suggestions[sugIdx].applied = true
      const actionName = s.actionType === 'delete' ? '删除' : s.actionType === 'update' ? '修改' : '添加'
      chatHistory.value.push({ role: 'user', content: `确认${actionName}日程: ${s.title}` })
    }

    onMounted(async () => {
      loadGlobalTagsData()
      loadPersistence() // 初始化加载
      scroll() // 加载后滚到底部
      // 智谱 AI 不需要预加载，直接标记为就绪
      isOCRReady.value = true
      console.log('AI engine ready (Zhipu AI):', isOCRReady.value)
    })
    return { 
      messages, inputText, isLoading, isTyping, fileInput, messageBox, pendingImages, isOCRReady, isDebugMode,
      handleSend, triggerFileUpload, onFileChange, removeImage, applySuggestion, resetChat,
      renderMarkdown: aiService.renderMarkdown,
      getTypeText: (t) => ({ specific: '单次', cycle: '周期', travel: '外出' }[t] || '常规'),
      getTagName, formatWeekDays, formatInterval, getCompletedText,
      showResetConfirm, handleResetConfirm
    }
  }
}
</script>

<style scoped>
.ai-page-minimal { background: var(--bg-card); height: 100vh; display: flex; flex-direction: column; }
.header { padding: 24px 20px 12px; display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; background: var(--bg-card); z-index: 10; border-bottom: 1px solid var(--border-color); }
.back-btn { 
  color: var(--text-muted); 
  text-decoration: none; 
  font-size: 14px; 
  display: flex; 
  align-items: center; 
  gap: 4px; 
  width: 60px; 
  white-space: nowrap; 
  outline: none !important;
  -webkit-tap-highlight-color: transparent;
}
.page-title { font-size: 16px; font-weight: 700; flex: 1; text-align: center; color: var(--text-main); }
.reset-chat-btn { 
  width: 40px; 
  height: 40px; 
  border: none; 
  background: transparent; 
  color: #888; 
  display: flex; 
  align-items: center; 
  justify-content: center; 
  cursor: pointer; 
  border-radius: 50%; 
  transition: none; 
  padding: 0; 
  margin-left: 20px; /* 补足 60px 宽度以平衡左边的返回按钮 */
  outline: none !important;
  -webkit-tap-highlight-color: transparent;
}
.reset-chat-btn:focus, .reset-chat-btn:active { 
  outline: none !important; 
  box-shadow: none !important;
}
.reset-chat-btn:active { opacity: 0.6; }
.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.debug-toggle-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  color: #ccc;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: all 0.2s;
  outline: none !important;
  -webkit-tap-highlight-color: transparent;
}
.debug-toggle-btn.active {
  color: #ff9800;
  background: rgba(255, 152, 0, 0.1);
}
.debug-toggle-btn:active {
  transform: scale(0.9);
}
.chat-viewport { flex: 1; display: flex; flex-direction: column; overflow: hidden; position: relative; height: 100%; }
.chat-scroller { flex: 1; overflow-y: auto; padding: 10px 16px 240px; display: flex; flex-direction: column; gap: 16px; scroll-behavior: auto; }

/* 消息行基础：三段式布局保证左右完美对称 */
.message-row { display: flex; gap: 8px; max-width: 100%; align-items: flex-start; }
.avatar-lane { width: 28px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; }

.avatar-minimal { width: 28px; height: 28px; border-radius: 8px; background: var(--bg-page); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 900; flex-shrink: 0; color: var(--text-main); transition: all 0.3s; }
.avatar-placeholder { background: transparent !important; }
.avatar-placeholder-user { background: var(--bg-page) !important; color: var(--text-muted) !important; font-size: 14px; }
.theme-gold { background: var(--primary) !important; color: #000; }
.user .avatar-minimal { background: var(--bg-page); color: var(--text-main); }

/* AI名字显示 */
.bot-message-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
.bot-name-text {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-main);
}

/* 用户居右 logic */
.user { justify-content: flex-end; }
.user .msg-content-wrapper { 
  display: flex; 
  flex-direction: column; 
  align-items: flex-end; 
  flex: 1; /* 恢复为 1，确保占据足够空间防止内部折行 */
  max-width: 85%;
}

/* 用户消息头部：头像 + UID */
.user-message-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
.user-mini-avatar {
  font-size: 12px;
}
.user-uid {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
}

.user-text { 
  display: inline-block; 
  text-align: left; 
  background: var(--bg-page); 
  padding: 10px 14px; 
  border-radius: 16px 4px 16px 16px; 
  max-width: 100%; 
  word-break: break-word; 
  word-wrap: break-word;
  font-size: 15px;
  line-height: 1.5;
  color: var(--text-main);
  border: 1px solid var(--border-color);
}

.user-attached-images { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.user-thumbnail { width: 140px; height: auto; max-height: 200px; border-radius: 12px; object-fit: contain; background: var(--bg-card); border: 1px solid var(--border-color); box-shadow: 0 4px 12px rgba(0,0,0,0.05); }

.msg-content-wrapper { flex: 1; min-width: 0; padding-top: 2px; }
.simple-text { font-size: 15px; line-height: 1.6; color: var(--text-main); }

/* 思考块 */
.thinking-history { margin-bottom: 8px; }
.thinking-item { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #888; margin-bottom: 4px; }
.thinking-item.thinking-completed { color: #555; }
.step-icon { width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; background: #e8f5e9; color: #2e7d32; border-radius: 50%; font-size: 10px; font-weight: 700; }
.thinking-details {
  margin-bottom: 12px;
  background: var(--bg-page);
  border-radius: 12px;
  padding: 6px 10px;
  border: 1px solid var(--border-color);
  transition: all 0.3s ease;
  animation: thinking-entry 0.6s cubic-bezier(0.23, 1, 0.32, 1) both;
}

@keyframes thinking-entry {
  from { opacity: 0; transform: scale(0.95) translateY(-10px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.active-thinking-block {
  background: var(--bg-page);
  border: 1px solid var(--primary);
  opacity: 0.8;
}

.thinking-completed-details .thinking-summary { color: #555; }
.thinking-summary { font-size: 12px; color: #aaa; cursor: pointer; display: flex; align-items: center; gap: 8px; outline: none; list-style: none; }
.thinking-summary::-webkit-details-marker { display: none; }

/* 思考加载动画 */
.thinking-loader {
  display: flex;
  gap: 3px;
}
.thinking-loader span {
  width: 4px;
  height: 4px;
  background-color: var(--primary);
  border-radius: 50%;
  display: inline-block;
  animation: thinking-bounce 1.4s infinite ease-in-out both;
}
.thinking-loader span:nth-child(1) { animation-delay: -0.32s; }
.thinking-loader span:nth-child(2) { animation-delay: -0.16s; }

@keyframes thinking-bounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1.0); }
}

.thinking-status-text {
  font-weight: 600;
  letter-spacing: 0.5px;
}

.pulse-dot { width: 6px; height: 6px; background: var(--primary); border-radius: 50%; animation: pulse 1.5s infinite; }
@keyframes pulse { 0% { transform: scale(0.9); opacity: 0.6; } 50% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(0.9); opacity: 0.6; } }
.thinking-content { margin-top: 10px; padding: 4px 0 8px; font-size: 13px; color: var(--text-muted); line-height: 1.6; border-top: 1px solid var(--border-color); }
/* 已完成思考的内容不使用特殊背景 */
.thinking-completed-details .thinking-content { color: var(--text-muted); }

/* 弹窗图标增强 */
.reset-icon-premium {
  width: 56px;
  height: 56px;
  background: var(--text-main);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

/* 淡出动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.fade-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.98);
}
.fade-leave-to {
  opacity: 0;
  transform: translateY(-20px) scale(1.02);
}

/* 高级卡片入场动画 */
.premium-card-enter-active {
  transition: all 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}
.premium-card-enter-from {
  opacity: 0;
  transform: translateY(30px) scale(0.9) rotateX(-10deg);
  filter: blur(10px);
}
.premium-card-enter-to {
  opacity: 1;
  transform: translateY(0) scale(1) rotateX(0);
  filter: blur(0);
}

.premium-entry {
  animation: card-glow-pulse 2s ease-out;
  will-change: transform, opacity;
  backface-visibility: hidden;
  transform: translateZ(0);
}

@keyframes card-glow-pulse {
  0% { box-shadow: 0 0 0 rgba(255, 214, 0, 0); }
  30% { box-shadow: 0 0 30px rgba(255, 214, 0, 0.3); }
  100% { box-shadow: 0 6px 24px rgba(0, 0, 0, 0.04); }
}

.laser-scanner {
  position: absolute;
  top: -100%;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(to bottom, transparent, rgba(255, 214, 0, 0.1), transparent);
  animation: laser-scan 1.5s ease-in-out forwards;
  pointer-events: none;
  z-index: 1;
}

@keyframes laser-scan {
  0% { top: -100%; opacity: 0; }
  20% { opacity: 1; }
  80% { opacity: 1; }
  100% { top: 100%; opacity: 0; }
}

/* 渐进式内容显示 */
@keyframes slide-in-bottom {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.stagger-1 { animation: slide-in-bottom 0.5s 0.2s both; }
.stagger-2 { animation: slide-in-bottom 0.5s 0.3s both; }
.stagger-3 { animation: slide-in-bottom 0.5s 0.4s both; }
.stagger-4 { animation: slide-in-bottom 0.5s 0.5s both; }
.stagger-5 { animation: slide-in-bottom 0.5s 0.6s both; }
.stagger-6 { animation: slide-in-bottom 0.5s 0.7s both; }

.markdown-container {
  position: relative;
  display: block;
  max-width: 100%;
}
.markdown-body { font-size: 15px; line-height: 1.7; color: var(--text-main); position: relative; padding: 4px 0; word-break: break-word; overflow-wrap: break-word; }
.markdown-body :deep(p) { margin: 0 0 12px; }
.markdown-body :deep(p:last-child) { margin-bottom: 0; }
.markdown-body :deep(strong) { font-weight: 700; color: var(--primary); }

/* 列表样式增强 */
.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  padding-left: 1.5em;
  margin: 8px 0;
}
.markdown-body :deep(li) {
  margin-bottom: 6px;
}
.markdown-body :deep(li:last-child) {
  margin-bottom: 0;
}

.streaming-cursor {
  display: inline-block;
  width: 6px;
  height: 15px;
  background: var(--primary);
  margin-left: 4px;
  vertical-align: middle;
  border-radius: 2px;
  animation: cursor-blink 0.8s infinite;
  box-shadow: 0 0 8px rgba(255, 214, 0, 0.6);
}

@keyframes cursor-blink {
  0% { opacity: 1; }
  50% { opacity: 0; }
  100% { opacity: 1; }
}

.status-tip { font-size: 12px; color: #aaa; font-style: italic; margin-bottom: 8px; }

/* OCR 状态提示 */
.ocr-status-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 0;
  margin-bottom: 8px;
  font-size: 11px;
  color: #aaa;
  font-weight: 400;
}

/* 日程草案卡片风格对齐 */
.draft-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px;
  background: var(--bg-card);
  border-radius: 24px;
  border: 1px solid var(--border-color);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.04);
  margin-top: 16px;
  align-items: flex-start;
  overflow: hidden;
}

.schedule-top-right {
  position: absolute;
  top: 24px;
  right: 24px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.schedule-type-text {
  font-size: 11px;
  font-weight: 700;
  color: #bbb;
}

.schedule-main { flex: 1; width: 100%; text-align: left; }
.schedule-title { font-size: 17px; font-weight: 800; color: var(--text-main); margin: 0 0 12px; }

.schedule-meta { display: flex; flex-direction: column; gap: 8px; }
.meta-item { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; color: #666; font-weight: 500; line-height: 1.6; }
.meta-icon { display: flex; align-items: center; color: #aaa; padding-top: 4px; }
.meta-item.reminder { color: #f57c00; }
.meta-item.reminder .meta-icon { color: #f57c00; }
.meta-item.note { color: var(--text-muted); margin-top: 4px; border-top: 1px solid var(--border-color); padding-top: 8px; }
.meta-item.tags { margin-top: 2px; }

.tag-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.tag-chip { 
  padding: 4px 10px; 
  background: var(--bg-page); 
  color: var(--text-main); 
  border: 1px solid var(--border-color); 
  border-radius: 8px; 
  font-size: 11px; 
  font-weight: 700; 
  white-space: nowrap; 
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05); 
}
.tag-chip.lit-up {
  border-color: var(--primary);
  background: var(--bg-page);
  color: var(--primary);
}

.confirm-btn { width: 100%; margin-top: 16px; height: 48px; border-radius: 12px; border: none; background: #000; color: #fff; font-weight: 900; font-size: 15px; cursor: pointer; transition: all 0.2s; }
.confirm-btn:hover { background: #333; transform: scale(0.98); }
.confirm-btn:disabled { background: #eee; color: #ccc; cursor: not-allowed; }

/* 输入聚合区域 - 对齐非对称底栏图标 */
.input-aggregator { 
  position: fixed;
  bottom: 0px;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 380px; 
  padding: 10px 16px 120px; 
  box-sizing: border-box;
  background: transparent;
  border-top: none;
  z-index: 1000;
  pointer-events: none;
}
.input-aggregator > * { pointer-events: auto; }

@media (max-width: 768px) { 
  .input-aggregator { 
    width: 100%;
    max-width: calc(100% - 32px);
    padding: 10px 0px 100px; /* 内部无边距，靠最大宽度与底栏严丝合缝对齐 */
    margin: 0 auto;
    box-sizing: border-box;
    left: 0;
    right: 0;
    transform: none;
  } 
  .minimal-input-box {
    margin: 0 12px 0 4px; /* 右侧强行缩进12px以对齐不规则的底栏图标 */
  }
}

/* 挂载架子 */
.image-mount-shelf { 
  display: flex; 
  gap: 8px; 
  overflow-x: auto; 
  padding: 4px 10px 12px; 
  scrollbar-width: none; 
}
.image-mount-shelf::-webkit-scrollbar { display: none; }
.mount-card { 
  position: relative; 
  width: 60px; 
  height: 60px; 
  border-radius: 12px; 
  overflow: hidden; 
  flex-shrink: 0; 
  background: var(--bg-card); 
  border: 1px solid var(--border-color); 
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  margin: 4px; /* 防止阴影被切断 */
}
.mount-card:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12); }
.mount-preview { width: 100%; height: 100%; object-fit: cover; }
.mount-overlay { position: absolute; inset: 0; background: var(--bg-page); opacity: 0.7; display: flex; align-items: center; justify-content: center; }
.mini-spinner { width: 14px; height: 14px; border: 2px solid var(--border-color); border-top-color: var(--primary); border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 4px; }
.mount-status-label { font-size: 8px; color: var(--text-main); font-weight: 900; white-space: nowrap; scale: 0.8; margin-bottom: 4px; }
.progress-bar { width: 60px; height: 3px; background: rgba(0,0,0,0.1); border-radius: 2px; overflow: hidden; }
.progress-fill { height: 100%; background: #ffd600; border-radius: 2px; transition: width 0.3s ease; }
@keyframes spin { to { transform: rotate(360deg); } }
.remove-mount { 
  position: absolute; 
  top: 2px !important; 
  right: 2px !important; 
  width: 20px; 
  height: 20px; 
  background: var(--bg-card); /* 添加一点半透明底色，确保任何底图都能看清叉 */
  backdrop-filter: blur(4px);
  border-radius: 50%;
  color: #666; 
  border: none; 
  font-size: 16px; 
  display: flex; 
  align-items: center; 
  justify-content: center; 
  cursor: pointer;
  transition: all 0.2s;
  z-index: 100;
  line-height: 1;
  padding: 0;
  margin: 0;
}
.remove-mount:hover { color: var(--primary); transform: scale(1.1); }

.ocr-preview {
  position: absolute;
  bottom: 2px;
  left: 2px;
  right: 2px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  font-size: 9px;
  padding: 3px 5px;
  border-radius: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 输入胶囊 */
.input-container-minimal { width: 100%; }
.minimal-input-row { display: flex; align-items: center; gap: 12px; width: 100%; }
.minimal-input-box { 
  flex: 1; 
  background: var(--bg-page); /* 改为非透明的轻微色差，或者保持白框 */
  height: 52px; 
  border-radius: 26px; 
  display: flex; 
  align-items: center; 
  padding: 0 4px 0 16px; /* 右侧为了按钮更贴合可以调小 */
  border: 1px solid rgba(0, 0, 0, 0.05); 
  box-shadow: 0 4px 12px rgba(0,0,0,0.05); 
  transition: all 0.3s ease;
}
.minimal-input-box:focus-within {
  border-color: var(--primary);
  background: var(--bg-card); /* 焦点时变白 */
  box-shadow: 0 8px 32px rgba(255, 214, 0, 0.1);
  transform: translateY(-1px);
}
.minimal-input-box input { flex: 1; border: none; outline: none; font-size: 15px; background: transparent; padding: 0 12px; color: var(--text-main); }

.icon-action { 
  width: 32px !important; 
  height: 32px !important; 
  min-width: 32px !important;
  aspect-ratio: 1 / 1 !important;
  padding: 0 !important;
  border-radius: 50%; 
  border: 1px solid var(--border-color); 
  background: var(--bg-card); 
  display: flex; 
  align-items: center; 
  justify-content: center; 
  cursor: pointer; 
  transition: all 0.2s; 
  flex-shrink: 0;
  outline: none !important;
  color: #bbb;
  margin: 0;
}
.icon-action:focus, .icon-action:active, .icon-action:focus-visible { outline: none !important; box-shadow: none !important; }
.icon-action:hover { border-color: #ffd600; color: #ffd600; }
.plus-icon { font-size: 20px; font-weight: 300; line-height: 1; transform: translateY(-1px); }
.send-action-circle { 
  width: 44px; 
  height: 44px; 
  border-radius: 50%; 
  border: none; 
  background: #000; 
  color: #fff; 
  display: flex; 
  align-items: center; 
  justify-content: center; 
  cursor: pointer; 
  flex-shrink: 0; 
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); 
  margin-right: 0px;
}
.send-action-circle svg { fill: #fff !important; }
.send-action-circle:hover:not(:disabled) { 
  background: #ffd600;
}
.send-action-circle:hover:not(:disabled) svg { fill: #000; }
.send-action-circle:disabled { background: transparent; color: #ccc; box-shadow: none; cursor: not-allowed; }
.send-action-circle:disabled svg { fill: #ddd; }

.typing-indicator { color: #eee; letter-spacing: 2px; font-weight: 900; font-size: 20px; }
.action-badge {
  background: var(--primary);
  color: #000;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 800;
  margin-right: 8px;
}
.delete-action .action-badge {
  background: #ff5252;
  color: #fff;
}
.delete-action .confirm-btn {
  background: #ff5252 !important;
  color: #fff !important;
}
</style>