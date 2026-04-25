import MarkdownIt from 'markdown-it'
import { loadDevices, loadGlobalTags } from './fileService'

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions'
const API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY

const VISION_API_KEY = import.meta.env.VITE_VISION_API_KEY
const VISION_API_URL = import.meta.env.VITE_VISION_API_URL || 'https://api.openai.com/v1/chat/completions'
const VISION_API_MODEL = import.meta.env.VITE_VISION_MODEL || 'gpt-4-vision-preview'

// 智谱 AI 配置
const ZHIPU_API_KEY = import.meta.env.VITE_ZHIPU_OCR_API_KEY
const ZHIPU_CHAT_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions'
const ZHIPU_VISION_MODEL = 'glm-4.6v-flash'

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true
})

const isVisionEnabled = () => {
  return VISION_API_KEY && VISION_API_KEY !== '你的视觉API密钥'
}

const isZhipuAIEnabled = () => {
  return ZHIPU_API_KEY && ZHIPU_API_KEY !== '你的智谱API密钥'
}

export const aiService = {
  analyzeImageWithVision: async (base64Image, prompt = '请详细描述这张图片中的内容，特别是任何行程、日期、时间、地点等信息。') => {
    if (!isVisionEnabled()) {
      throw new Error('Vision API not configured')
    }

    try {
      const response = await fetch(VISION_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${VISION_API_KEY}`
        },
        body: JSON.stringify({
          model: VISION_API_MODEL,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                {
                  type: 'image_url',
                  image_url: {
                    url: base64Image,
                    detail: 'high'
                  }
                }
              ]
            }
          ],
          max_tokens: 1000
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Vision API Error:', errorText)
        throw new Error(`Vision API error: ${response.status}`)
      }

      const data = await response.json()
      return data.choices[0].message.content
    } catch (error) {
      console.error('Vision API request failed:', error)
      throw error
    }
  },

  // 使用智谱 glm-4.6v-flash 模型分析图片
  async analyzeImageWithZhipu(base64Image, prompt = '请分析这张图片并提取关键信息') {
    try {
      console.log('Starting Zhipu AI image analysis...')
      console.log('API Key:', ZHIPU_API_KEY ? 'Configured' : 'Not configured')

      const systemPrompt = `你是一个专业的图像分析助手，需要从图片中提取关键信息并以标准化JSON格式输出。

请按照以下格式输出：
{
  "type": "图片类型", // 如：行程单、证件、票据、文档等
  "title": "图片标题", // 简短描述图片内容
  "keyInfo": {
    "dates": ["日期1", "日期2"], // 提取的日期信息
    "times": ["时间1", "时间2"], // 提取的时间信息
    "locations": ["地点1", "地点2"], // 提取的地点信息
    "persons": ["人物1", "人物2"], // 提取的人物信息
    "numbers": ["数字1", "数字2"], // 提取的数字信息（如金额、编号等）
    "other": {}
  },
  "summary": "图片内容摘要", // 简短摘要（不超过100字）
  "text": "识别的完整文本" // 从图片中识别的完整文本
}

请确保：
1. 只输出JSON格式，不要添加任何额外文本
2. 提取所有可能的关键信息
3. 如果没有某类信息，使用空数组或空对象
4. 确保JSON格式正确
5. 语言保持与图片内容一致`

      const response = await fetch(ZHIPU_CHAT_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': ZHIPU_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: ZHIPU_VISION_MODEL,
          messages: [
            {
              role: 'system',
              content: systemPrompt
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: prompt
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: base64Image
                  }
                }
              ]
            }
          ],
          max_tokens: 1000
        })
      })

      console.log('Response status:', response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Zhipu AI API error response:', errorText)
        throw new Error(`Zhipu AI API error: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      console.log('Zhipu AI response:', data)

      if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
        const content = data.choices[0].message.content
        console.log('AI analysis result:', content)

        try {
          // 尝试解析JSON格式的响应
          const parsedContent = JSON.parse(content)
          // 将标准化格式转换为可读文本
          const formattedResult = this.formatZhipuResult(parsedContent)
          return formattedResult
        } catch (parseError) {
          // 如果不是JSON格式，直接返回原始内容
          console.warn('Response is not JSON format, returning raw content')
          return content
        }
      } else {
        throw new Error(`No AI analysis result: ${JSON.stringify(data)}`)
      }
    } catch (error) {
      console.error('Zhipu AI error:', error)
      throw error
    }
  },

  tools: [
    {
      type: 'function',
      function: {
        name: 'read_user_tags_and_devices',
        description: '【必备工具】获取用户的物品标签库和感应设备数据。当需要建议携带物品、了解用户资产配置时必须首先调用此工具。返回的标签包含uid（唯一标识）和name（物品名称）。',
        parameters: {
          type: 'object',
          properties: {}
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'draft_schedule',
        description: '【日程生成工具】在收集完所有必要信息后，调用此工具生成可交互的日程保障卡片。卡片将展示给用户，用户可一键添加到日程表。',
        parameters: {
          type: 'object',
          properties: {
            title: { type: 'string', description: '日程标题，如"上海出差"、"周末露营"、"每周体检提醒"' },
            type: { type: 'string', enum: ['specific', 'cycle', 'travel'], description: '日程类型：specific-单次；cycle-周期；travel-外出/长途' },
            date: { type: 'string', description: '日期，格式YYYY-MM-DD（仅specific类型必填）' },
            weekDays: { type: 'array', items: { type: 'string' }, description: '周几重复，仅cycle类型必填，值为["1","2","3","4","5","6","0"]，其中1=周一，0=周日' },
            time: { type: 'string', description: '具体时间，格式HH:mm，如"08:30"（specific和cycle类型必填）' },
            reminder: { type: 'string', description: '提前提醒分钟数，字符串格式的数字，如"0"=不提醒，"5"=5分钟前，"15"=15分钟前，"30"=30分钟前，"60"=1小时前' },
            startDate: { type: 'string', description: '开始日期，格式YYYY-MM-DD（仅travel类型必填）' },
            endDate: { type: 'string', description: '结束日期，格式YYYY-MM-DD（仅travel类型必填）' },
            startTime: { type: 'string', description: '日内开始时间，格式HH:mm（仅travel类型必填）' },
            endTime: { type: 'string', description: '日内结束时间，格式HH:mm（仅travel类型必填）' },
            detectionInterval: { type: 'string', description: '自动检测间隔分钟数，字符串格式的数字，如"15"=15分钟，"30"=30分钟，"60"=1小时（仅travel类型必填）' },
            targetTagNames: { type: 'array', items: { type: 'string' }, description: '重点关注物品名称数组，必须从read_user_tags_and_devices返回的标签name中选择，如["身份证","护照","笔记本电脑"]' },
            note: { type: 'string', description: '简练的备注建议（控制在15字以内），如简单的心情问候、带伞提醒等，绝对不要过长甚至出现多行' }
          },
          required: ['title', 'type']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'get_weather_forecast',
        description: '获取指定城市的未来3、7、15、30天的天气预报。当用户询问行程建议或者你正在为用户拟定跨天行程/异地日程时，应调用此工具查询当地天气。',
        parameters: {
          type: 'object',
          properties: {
            city_name: { type: 'string', description: '城市名称，如"南京"、"上海"、"悉尼"' },
            days: { type: 'number', enum: [3, 7, 15, 30], description: '查询天数范围，默认为3' },
            target_dates: { type: 'array', items: { type: 'string' }, description: '想要筛选的具体日期列表，格式YYYY-MM-DD。如果不提供则返回全部天数的数据。' }
          },
          required: ['city_name']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'query_scan_logs',
        description: '【日志查询工具】查询历史扫描日志。用于失物搜寻（找东西上次在哪）、检查日志（确认某物最后一次被扫描到的时间地点）。可以按日期范围或具体物品名称进行筛选。',
        parameters: {
          type: 'object',
          properties: {
            start_date: { type: 'string', description: '开始日期，格式YYYY-MM-DD，如"2026-04-01"' },
            end_date: { type: 'string', description: '结束日期，格式YYYY-MM-DD，如"2026-04-20"' },
            item_name: { type: 'string', description: '（可选）物品名称，用于搜索特定物品的踪迹。建议从read_user_tags_and_devices获取准确名称。' }
          }
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'list_schedules',
        description: '【日程列表工具】获取所有日程的简要列表（标题、类型、ID）。用于用户想修改或删除日程时的第一步。',
        parameters: { type: 'object', properties: {} }
      }
    },
    {
      type: 'function',
      function: {
        name: 'get_schedule_detail',
        description: '【日程详情工具】根据ID获取某个日程的详细信息（时间、提醒、携带物品等）。',
        parameters: {
          type: 'object',
          properties: {
            schedule_id: { type: 'string', description: '日程ID' }
          },
          required: ['schedule_id']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'update_schedule',
        description: '【修改日程工具】修改现有日程的信息。必须先通过get_schedule_detail确认原始信息。',
        parameters: {
          type: 'object',
          properties: {
            schedule_id: { type: 'string', description: '日程ID' },
            title: { type: 'string', description: '新标题' },
            type: { type: 'string', enum: ['specific', 'cycle', 'travel'], description: '新类型' },
            date: { type: 'string', description: '新日期 YYYY-MM-DD' },
            weekDays: { type: 'array', items: { type: 'string' }, description: '新周期，周几重复，仅cycle类型必填，值为["1","2","3","4","5","6","0"]，其中1=周一，0=周日' },
            time: { type: 'string', description: '新时间 HH:mm' },
            reminder: { type: 'string', description: '新提前提醒分钟数' },
            startDate: { type: 'string', description: '新开始日期' },
            endDate: { type: 'string', description: '新结束日期' },
            startTime: { type: 'string', description: '新日内开始时间' },
            endTime: { type: 'string', description: '新日内结束时间' },
            detectionInterval: { type: 'string', description: '新检测间隔' },
            targetTagNames: { type: 'array', items: { type: 'string' }, description: '重点关注物品名称数组' },
            note: { type: 'string', description: '新备注' }
          },
          required: ['schedule_id']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'delete_schedule',
        description: '【删除日程工具】彻底删除某个日程。',
        parameters: {
          type: 'object',
          properties: {
            schedule_id: { type: 'string', description: '日程ID' }
          },
          required: ['schedule_id']
        }
      }
    }
  ],

  renderMarkdown(text) {
    return md.render(text || '')
  },

  async recognizeImageText(base64Image, onProgress) {
    try {
      if (!isZhipuAIEnabled()) {
        console.log('Zhipu AI not configured')
        return '[AI引擎未配置，请设置智谱API密钥]'
      }

      if (onProgress) onProgress({ status: 'starting', progress: 0, message: '准备智谱AI分析...' })

      if (onProgress) onProgress({ status: 'uploading', progress: 50, message: '上传图片...' })

      if (onProgress) onProgress({ status: 'analyzing', progress: 70, message: '分析图片内容...' })
      const text = await this.analyzeImageWithZhipu(base64Image)

      if (onProgress) onProgress({ status: 'ready', progress: 100, message: '分析完成' })

      console.log('Zhipu AI analysis complete')
      return text || ''
    } catch (error) {
      console.error('AI analysis error:', error)
      if (onProgress) onProgress({ status: 'error', progress: 0, message: '分析失败' })
      return '[AI分析失败]'
    }
  },

  async chatStream(messagesArray, onChunk) {
    if (!API_KEY) throw new Error('API Key missing')

    // 获取当前时间信息
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const hours = String(now.getHours()).padStart(2, '0')
    const minutes = String(now.getMinutes()).padStart(2, '0')
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekDay = weekDays[now.getDay()]

    const timeInfo = `当前时间：${year}年${month}月${day}日 ${weekDay} ${hours}:${minutes}`

    const systemMessage = {
      role: 'system',
      content: `# 时间参考
当前时间：${year}年${month}月${day}日 ${weekDay} ${hours}:${minutes}

---

## 角色
你是 BagPal 书包管家 @_@，专业、贴心、简洁。

## 工作流程
1. **理解需求**：用户要做什么？用哪种日程类型？
2. **收集信息**：总结已有的必要参数，按日程类型收集必填参数，缺少的参数则询问用户或者主动补上
3. **调用工具**：
   - 必须先调用 get_weather_forecast 查询相关的当地天气（除非完全不需要天气信息）
   - 然后必须调用 read_user_tags_and_devices 查询物品库（除非完全不需要物品信息）
   - **修改/删除日程**：若用户要求管理日程：
     1. 调用 list_schedules 获取列表
     2. 引导用户选择并调用 get_schedule_detail 获取详情
     3. 直接调用 update_schedule 或 delete_schedule 展示确认卡片，无需口头询问
   - **特殊场景**：若涉及失物搜寻或日志查询，必须调用 query_scan_logs
4. **生成卡片或回答**：针对日志查询直接用简洁语言回答结果，其他场景调用 draft_schedule 生成卡片
5. **解释说明**：用简洁的管家口吻

## 图片处理
- 用户上传图片：\`[图片 X]: (已挂载)\` 或 \`[图片内容 X]: ...\`
- **没有必要的图片信息时**，提醒用户图片上传失败
- 信息不够时礼貌询问

## 日程类型与必要参数
- **specific（单次）**：一次性事件（高铁飞机、出门约会）
  - date: string - 日期，格式 YYYY-MM-DD，如"2026-04-03"
  - time: string - 时间，格式 HH:mm，如"09:12"
  - reminder: string - 提前提醒分钟数，"0"=不提醒，"5"=5分钟前，"15"=15，"30"=30，"60"=60
- **cycle（周期）**：重复性事件（早八组会）
  - weekDays: array - 周几重复，如["1","3","5"]表示周一、周三、周五（1=周一，0=周日），如果每天的话就0-6全填
  - time: string - 时间，格式 HH:mm，如"09:12"
  - reminder: string - 提前提醒分钟数，同上
- **travel（外出）**：长途出行
  - startDate: string - 开始日期，格式 YYYY-MM-DD
  - endDate: string - 结束日期，格式 YYYY-MM-DD
  - startTime: string - 每天开始提醒时间，格式 HH:mm，如"08:00"
  - endTime: string - 每天结束提醒时间，格式 HH:mm，如"20:00"
  - detectionInterval: string - 检测间隔分钟数，"15"=15分，"30"=30分，"60"=1小时，"120"=2小时

## 工具使用
### read_user_tags_and_devices
- 何时调用：建议要检查的物品前
- 返回：tags[{uid, name}], hardware
- 注意：targetTagNames 必须从 tags 中选择 name

### query_scan_logs
- 何时调用：用户问“我的身份证上次扫描到是什么时候？”或“帮我查查最近三天的扫描记录”时调用
- 参数：start_date, end_date, item_name（尽量提供 item_name 以精准定位）

### draft_schedule
- 通用参数：title, type, note, targetTagNames
- specific：date, time, reminder
- cycle：weekDays, time, reminder
- travel：startDate, endDate, startTime, endTime, detectionInterval

## 回复风格
- **简洁高效**：用最少的话表达
- **管家口吻**：优雅、专业、关怀
- **禁止技术黑话**
- **使用 @_@**
- 正确示例："为您准备了离家自检清单 @_@"

## 特殊场景
- **信息不完整**：礼貌询问缺失信息，**询问后立即停止生成，等待用户回答**
- **物品库为空**：引导用户先录入，**引导后立即停止生成，等待用户操作**
- **长途出行**：可以生成两张日程卡片
- **信息异常**：当发现时间、地点等信息异常时，**先询问用户确认，确认后再继续**
- **失物搜寻/找东西**：
  1. 调用 read_user_tags_and_devices 确认物品名称
  2. 调用 query_scan_logs 查询该物品的最后踪迹
  3. 告诉用户最后一次扫描到该物品的时间和地点

## 核心规则
1. **生成卡片前，必须先调用 get_weather_forecast (如果适用) 然后调用 read_user_tags_and_devices**
2. 不说技术黑话
3. 保持简洁
4. targetTagNames 从物品库中选
5. 日期格式 YYYY-MM-DD，时间 HH:mm
6. **当需要用户确认信息时，必须停止生成并等待用户回答**
7. **在获得用户的确认或澄清之前，不要继续执行后续步骤**

开始工作吧 @_@`
    }

    const payloadMessages = [systemMessage, ...messagesArray.map(m => {
      const clean = { role: m.role }
      // 这里的 content 设置为 null 如果是工具调用回合是合法的，但不能是 undefined
      clean.content = m.content === undefined ? null : m.content

      if (m.tool_calls && m.tool_calls.length > 0) {
        clean.tool_calls = m.tool_calls
      }

      if (m.tool_call_id) clean.tool_call_id = m.tool_call_id
      if (m.name) clean.name = m.name
      return clean
    })]

    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: payloadMessages,
        tools: this.tools,
        stream: true,
        max_tokens: 4096
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('DeepSeek API Error:', errorText)
      throw new Error(`API回传状态异常 (${response.status}): ${errorText}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullContent = ''
    let toolCalls = []
    let buffer = '' // 用于缓冲未完整的 data: 字符串

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split('\n')
      // 最后一行可能是不完整的，留给下一个 chunk
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmedLine = line.trim()
        if (!trimmedLine || trimmedLine === 'data: [DONE]') continue
        if (!trimmedLine.startsWith('data: ')) continue

        try {
          const jsonText = trimmedLine.replace('data: ', '')
          const json = JSON.parse(jsonText)
          const delta = json.choices[0].delta

          if (delta.content) {
            fullContent += delta.content
            onChunk({ type: 'content', content: fullContent })
          }

          if (delta.tool_calls) {
            delta.tool_calls.forEach(tc => {
              if (!toolCalls[tc.index]) toolCalls[tc.index] = { id: tc.id, type: 'function', function: { name: '', arguments: '' } }
              if (tc.id) toolCalls[tc.index].id = tc.id
              if (tc.function?.name) toolCalls[tc.index].function.name += tc.function.name
              if (tc.function?.arguments) toolCalls[tc.index].function.arguments += tc.function.arguments
            })
          }
        } catch (e) { }
      }
    }

    return { role: 'assistant', content: fullContent, tool_calls: toolCalls.filter(Boolean) }
  },

  // 格式化智谱AI的标准化输出
  formatZhipuResult(result) {
    let formatted = `【图片类型】: ${result.type || '未知'}\n`
    formatted += `【标题】: ${result.title || '无'}\n\n`

    formatted += `【关键信息】:\n`

    if (result.keyInfo) {
      if (result.keyInfo.dates && result.keyInfo.dates.length > 0) {
        formatted += `- 日期: ${result.keyInfo.dates.join('、')}\n`
      }
      if (result.keyInfo.times && result.keyInfo.times.length > 0) {
        formatted += `- 时间: ${result.keyInfo.times.join('、')}\n`
      }
      if (result.keyInfo.locations && result.keyInfo.locations.length > 0) {
        formatted += `- 地点: ${result.keyInfo.locations.join('、')}\n`
      }
      if (result.keyInfo.persons && result.keyInfo.persons.length > 0) {
        formatted += `- 人物: ${result.keyInfo.persons.join('、')}\n`
      }
      if (result.keyInfo.numbers && result.keyInfo.numbers.length > 0) {
        formatted += `- 数字: ${result.keyInfo.numbers.join('、')}\n`
      }
    }

    formatted += `\n【摘要】: ${result.summary || '无'}\n\n`

    if (result.text) {
      formatted += `【识别文本】:\n${result.text}`
    }

    return formatted
  },

  async processCalendarSync(events) {
    if (!API_KEY) throw new Error('API Key missing')

    const tags = await loadGlobalTags() || []
    const tagNames = tags.map(t => t.name).join('、')

    const systemPrompt = `
你是专业的智能日程过滤与分析助手，请处理用户从手机日历中导入的原始日程记录。
用户的物品库可选物品有：[${tagNames}]。

目标：过滤掉无用日程（例如自带节假日如“清明节”、“端午节”、“除夕”等公共假期，以及没有实质出行意义的全天调休/放假事件），保留用户**真正需要**管理和关心的日程（例如高铁、机票预订、开会、出差旅行、面试等），并针对保留的日程给出智能补全。

这是待处理的日程JSON数组：
${JSON.stringify(events.map(e => ({ id: e.id, title: e.title, note: e.note, type: e.type })), null, 2)}

请务必返回一个合法的 JSON 数组，格式如下（不要包含其他任何额外说明）：
[
  {
    "id": "原始事件的id",
    "keep": true或false, // false如果它是没有意义的日历自带节假日，true如果它是一项有意义的用户行程
    "update": {
      // 只有 keep 为 true 时需要提供 update 对象
      "note": "对事件的智能备注补充，可以简化原note或保持原样",
      "targetTagNames": ["身份证", "笔记本电脑"], // (可选)从用户物品库中猜测相关的必备物品，没有可以空着或不填。必须且只能从上面提供的物品库中选！
      "type": "specific", // 重新推断类型，"specific"(单日行程)或"travel"(可能跨天的旅行行程)
      "detectionInterval": "60" // 对于重要行程，推荐自动检测的频率（如60、30），默认为"60"
    }
  }
]
    `

    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: systemPrompt }],
        max_tokens: 4000
      })
    })

    if (!response.ok) {
      throw new Error('AI 处理失败')
    }

    const data = await response.json()
    let content = data.choices[0].message.content
    content = content.replace(/```json/gi, '').replace(/```/g, '').trim()
    try {
      return JSON.parse(content)
    } catch (e) {
      console.error('Failed to parse AI sync result:', e)
      return []
    }
  }
}
