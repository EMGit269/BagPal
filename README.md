# BagPal - 智能物品管理助手

一款基于Vue 3和Capacitor框架开发的跨平台智能物品管理应用，支持蓝牙设备连接、物品扫描、AI助手等功能。

## 功能特性

### 📱 核心功能

- **智能物品扫描**：通过蓝牙连接ESP32设备，扫描并管理物品
- **AI助手**：集成AI助手，提供天气查询、行程建议等智能服务
- **位置服务**：获取实时位置信息，提供个性化服务
- **日程管理**：创建和管理个人日程安排
- **扫描日志**：记录历史扫描记录，方便查看和分析

### 🔧 技术特性

- **跨平台**：基于Capacitor框架，支持Android和iOS平台
- **蓝牙通信**：支持与ESP32设备进行BLE蓝牙通信
- **AI集成**：集成DeepSeek和多模态视觉API
- **天气服务**：使用和风天气API提供实时天气信息
- **本地存储**：使用localStorage实现数据持久化

## 技术栈

- **前端框架**：Vue 3 (Composition API)
- **构建工具**：Vite
- **跨平台**：Capacitor
- **UI组件**：自定义UI组件
- **状态管理**：Pinia (待实现)
- **路由**：Vue Router
- **HTTP客户端**：Axios

## 项目结构

```
Phoneapp/
├── src/
│   ├── assets/          # 静态资源
│   ├── components/      # Vue组件
│   ├── router/          # 路由配置
│   ├── services/        # 业务逻辑服务
│   │   ├── aiService.js          # AI助手服务
│   │   ├── bluetoothService.js   # 蓝牙通信服务
│   │   ├── locationService.js    # 位置服务
│   │   ├── weatherService.js     # 天气服务
│   │   └── storageService.js     # 本地存储服务
│   ├── views/           # 页面组件
│   │   ├── HomeView.vue          # 首页
│   │   ├── AiAssistantView.vue   # AI助手
│   │   ├── ScheduleView.vue      # 日程管理
│   │   ├── ScanLogView.vue       # 扫描日志
│   │   └── SettingsView.vue      # 设置页面
│   ├── App.vue          # 根组件
│   └── main.js          # 入口文件
├── android/             # Android项目
├── ios/                 # iOS项目
├── dist/                # 构建产物
├── package.json         # 依赖配置
├── vite.config.js       # Vite配置
└── capacitor.config.js  # Capacitor配置
```

## 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- Android Studio (Android开发)
- Xcode (iOS开发，仅Mac)

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

### 跨平台开发

#### Android

```bash
# 同步项目到Android
npx cap sync android

# 打开Android Studio
npx cap open android
```

#### iOS

```bash
# 同步项目到iOS
npx cap sync ios

# 打开Xcode
npx cap open ios
```

## 配置说明

### 环境变量

复制 `.env.example` 为 `.env` 并填入实际值：

```env
# 天气API配置
VITE_WEATHER_API_KEY=你的和风天气API密钥
VITE_WEATHER_API_HOST=mq4ky4nb5n.re.qweatherapi.com

# DeepSeek API配置
VITE_DEEPSEEK_API_KEY=你的DeepSeek API密钥

# 多模态视觉API配置
VITE_VISION_API_KEY=你的视觉API密钥
VITE_VISION_API_URL=https://api.openai.com/v1/chat/completions
VITE_VISION_MODEL=gpt-4-vision-preview
```

### 蓝牙配置

ESP32设备需要使用以下UUID：

- **服务UUID**：`12345678-1234-1234-1234-1234567890ab`
- **特征UUID**：`abcd1234-ab12-cd34-ef56-1234567890ab`

## 主要功能说明

### 蓝牙设备连接

应用支持与ESP32设备进行BLE蓝牙通信，实现物品扫描功能：

1. 打开应用并授予蓝牙权限
2. 点击扫描按钮搜索附近的ESP32设备
3. 选择设备进行连接
4. 发送扫描指令，接收设备返回的数据

### AI助手

AI助手支持以下功能：

- **天气查询**：查询指定城市的实时天气和天气预报
- **行程建议**：根据天气和时间提供行程建议
- **物品管理**：帮助管理和查找物品
- **智能问答**：回答各种问题

### 天气服务

集成和风天气API，提供以下功能：

- 实时天气查询
- 未来3/7/15/30天天气预报
- 天气图标展示
- 本地缓存（20分钟）

## 开发指南

### 添加新页面

1. 在 `src/views/` 目录下创建新的Vue组件
2. 在 `src/router/index.js` 中添加路由配置
3. 在导航菜单中添加新页面的入口

### 添加新服务

1. 在 `src/services/` 目录下创建新的服务文件
2. 实现服务逻辑，导出公共方法
3. 在需要使用的组件中导入并使用

### 蓝牙开发

参考 `src/services/bluetoothService.js` 中的实现，使用 `@capacitor-community/bluetooth-le` 插件进行蓝牙通信。

## 部署说明

### Android部署

1. 在Android Studio中构建签名APK
2. 上传到应用商店或分发给用户

### iOS部署

1. 在Xcode中构建应用
2. 上传到App Store或使用TestFlight分发

## 常见问题

### Q: 蓝牙连接失败怎么办？

A: 
1. 确保设备已开启蓝牙
2. 确保应用已获得蓝牙权限
3. 确保ESP32设备处于可连接状态
4. 尝试重启应用和设备

### Q: 天气信息无法加载怎么办？

A:
1. 检查网络连接
2. 确认环境变量中的API密钥和主机配置正确
3. 检查和风天气API配额是否充足

### Q: 应用崩溃怎么办？

A:
1. 检查设备日志获取详细错误信息
2. 确保所有依赖项已正确安装
3. 尝试清理缓存并重新构建

## 贡献指南

欢迎提交Issue和Pull Request来改进这个项目！

## 许可证

MIT License

## 联系方式

如有问题或建议，请通过以下方式联系：

- 提交Issue
- 发送邮件到开发者邮箱

---

**注意**：本项目为演示项目，请勿用于生产环境。在实际使用前，请进行充分的测试和优化。
