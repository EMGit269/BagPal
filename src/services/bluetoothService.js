// 蓝牙服务 - 用于与ESP32C3通信
import { BleClient } from '@capacitor-community/bluetooth-le';

// 蓝牙连接状态
let bluetoothConnected = false;
let esp32DeviceId = null;
let connectedDevice = null;
let isInitialized = false;

// 已连接设备列表 (deviceId -> connection info)
const connectedDevices = new Map();

// 动态获取的UUID存储
let serviceUuid = null;
let characteristicUuid = null;

/**
 * 初始化蓝牙
 */
export const initBluetooth = async () => {
  try {
    console.log('初始化蓝牙...');

    // 初始化蓝牙客户端
    await BleClient.initialize();
    isInitialized = true;

    // 从本地存储恢复上次连接的设备ID
    const savedId = localStorage.getItem('last_esp32_id');
    if (savedId) {
      esp32DeviceId = savedId;
      console.log('从本地恢复上次使用的设备ID:', savedId);
    }

    // 检查蓝牙是否启用
    const isEnabled = await BleClient.isEnabled();
    if (!isEnabled) {
      console.warn('蓝牙未启用，尝试启用...');
      await BleClient.requestEnable();
    }

    bluetoothConnected = true;
    console.log('蓝牙初始化成功');
    return true;
  } catch (error) {
    console.error('蓝牙初始化失败:', error);
    bluetoothConnected = false;
    return false;
  }
};

/**
 * 检查蓝牙是否可用
 */
export const isBluetoothAvailable = async () => {
  try {
    if (!isInitialized) {
      await BleClient.initialize();
      console.log('蓝牙中心已初始化');

      // 从本地存储恢复上次连接的设备ID
      const savedId = localStorage.getItem('last_esp32_id');
      if (savedId) {
        esp32DeviceId = savedId;
        console.log('从本地恢复设备ID:', savedId);
      }
      isInitialized = true;
    }
    const isEnabled = await BleClient.isEnabled();
    return isEnabled;
  } catch (error) {
    console.error('检查蓝牙状态失败:', error);
    return false;
  }
};

/**
 * 扫描附近蓝牙设备（通用扫描）
 * @param {number} duration - 扫描持续时间（毫秒），默认10秒
 * @param {Function} onDeviceFound - 发现设备时的回调
 * @returns {Promise<Array>} 发现的设备列表
 */
export const scanForDevices = async (duration = 10000, onDeviceFound = null) => {
  const discoveredDevices = [];
  const deviceIds = new Set();

  try {
    if (!isInitialized) {
      await initBluetooth();
    }

    console.log(`开始扫描蓝牙设备 (${duration / 1000}秒)...`);

    // 使用 requestLEScan 进行通用扫描
    await BleClient.requestLEScan(
      {
        // 不设置过滤器，扫描所有设备
        allowDuplicates: false
      },
      (result) => {
        // 只记录有名称的设备
        if (result.device && result.device.name && !deviceIds.has(result.device.deviceId)) {
          deviceIds.add(result.device.deviceId);

          const deviceInfo = {
            deviceId: result.device.deviceId,
            name: result.device.name || '未知设备',
            rssi: result.rssi || -100,
            isESP32: isESP32Device(result.device.name),
            uuids: result.uuids || [],
            rawDevice: result.device
          };

          discoveredDevices.push(deviceInfo);
          console.log(`发现设备: ${deviceInfo.name} (${deviceInfo.deviceId}), RSSI: ${deviceInfo.rssi}`);

          if (onDeviceFound) {
            onDeviceFound(deviceInfo);
          }
        }
      }
    );

    // 等待扫描持续时间后停止
    await new Promise(resolve => setTimeout(resolve, duration));

    // 停止扫描
    await BleClient.stopLEScan();
    console.log(`扫描完成，发现 ${discoveredDevices.length} 个设备`);

    // 按信号强度排序（越近越前面）
    discoveredDevices.sort((a, b) => b.rssi - a.rssi);

    return discoveredDevices;
  } catch (error) {
    console.error('扫描蓝牙设备失败:', error);

    // 确保停止扫描
    try {
      await BleClient.stopLEScan();
    } catch (e) {
      // 忽略
    }

    throw error;
  }
};

/**
 * 判断是否为ESP32系列设备 (包括 Xiao ESP32-C3)
 */
const isESP32Device = (name) => {
  if (!name) return false;
  const lowerName = name.toLowerCase();
  return (
    lowerName.includes('esp32') ||
    lowerName.includes('esp_') ||
    lowerName.includes('xiao') ||
    lowerName.includes('seeed') ||
    lowerName.includes('bagpal') ||
    lowerName.includes('nimble') ||
    lowerName.includes('ble_server')
  );
};

/**
 * 连接到指定蓝牙设备
 * @param {string} deviceId - 设备ID
 * @returns {Promise<boolean>}
 */
export const connectToDevice = async (deviceId) => {
  try {
    console.log(`正在连接设备: ${deviceId}...`);

    if (!isInitialized) {
      await initBluetooth();
    }

    // 连接设备
    await BleClient.connect(deviceId, (disconnectedDeviceId) => {
      console.log(`设备 ${disconnectedDeviceId} 已断开连接`);
      connectedDevices.delete(disconnectedDeviceId);

      // 如果断开的是当前主设备
      if (disconnectedDeviceId === esp32DeviceId) {
        esp32DeviceId = null;
        connectedDevice = null;
        bluetoothConnected = false;
      }
    });

    // 获取设备服务信息
    let services = [];
    try {
      services = await BleClient.getServices(deviceId);
      console.log(`设备 ${deviceId} 的服务:`, services);
    } catch (e) {
      console.warn('获取服务失败:', e);
    }

    // 保存连接信息
    connectedDevices.set(deviceId, {
      deviceId,
      connectedAt: new Date().toISOString(),
      services
    });

    esp32DeviceId = deviceId;
    bluetoothConnected = true;
    localStorage.setItem('last_esp32_id', deviceId); // 持久化保存

    console.log(`设备 ${deviceId} 连接成功`);
    
    // 尝试请求更大的 MTU 以支持长 JSON 字符串
    try {
      await BleClient.requestMtu(deviceId, 512);
      console.log(`[BLE] MTU (最大传输单元) 已扩展为 512 字节`);
    } catch (mtuErr) {
      console.warn(`[BLE] 无法修改 MTU 大小 (可能是 iOS 限制或设备不支持):`, mtuErr);
    }
    
    return true;
  } catch (error) {
    console.error(`连接设备 ${deviceId} 失败:`, error);
    return false;
  }
};

/**
 * 通过系统蓝牙选择器连接ESP32设备
 */
export const connectToESP32 = async () => {
  try {
    console.log('开始扫描ESP32设备...');

    // 扫描设备
    const device = await BleClient.requestDevice({
      filters: [
        {
          namePrefix: 'ESP32'
        },
        {
          namePrefix: 'XIAO'
        },
        {
          namePrefix: 'BagPal'
        }
      ],
      optionalServices: ['1800', '1801'] // 通用访问服务和通用属性服务
    });

    console.log('找到ESP32设备:', device.name, device.id);

    // 连接设备
    await BleClient.connect(device.id);

    esp32DeviceId = device.id;
    connectedDevice = device;
    bluetoothConnected = true;

    console.log('ESP32设备连接成功');
    return true;
  } catch (error) {
    console.error('连接ESP32设备失败:', error);
    return false;
  }
};

/**
 * 发送扫描指令到ESP32C3
 */
export const sendScanCommand = async (scanType = 'deep') => {
  try {
    // 优先从内存获取，其次从本地持久化存储获取
    const targetDeviceId = esp32DeviceId || localStorage.getItem('last_esp32_id');

    if (!targetDeviceId) {
      console.error('没有可用的蓝牙设备ID');
      // 触发 UI 层的报错弹窗，告诉用户没绑定设备
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('esp32-data', {
          detail: { status: 'error', msg: '未检测到绑定的设备，请先去“管理”页面绑定挂件' }
        });
        window.dispatchEvent(event);
      }
      return false;
    }

    console.log(`[BLE] 准备发送扫描指令, 目标 ID: ${targetDeviceId}`);

    // 1. 尝试连接设备 (BleClient.connect 是幂等的，或者会抛出 already connected 错误)
    try {
      console.log(`[BLE] 正在连接设备 ${targetDeviceId}...`);
      await BleClient.connect(targetDeviceId, (disconnectedDeviceId) => {
        console.warn(`[BLE] 设备 ${disconnectedDeviceId} 物理断开`);
        connectedDevices.delete(disconnectedDeviceId);
        if (disconnectedDeviceId === esp32DeviceId) {
          bluetoothConnected = false;
          esp32DeviceId = null;
        }
      });
      console.log(`[BLE] 设备已建立连接`);
      
      // 连接成功后，立刻请求调大 MTU
      try {
        await BleClient.requestMtu(targetDeviceId, 512);
        console.log(`[BLE] MTU 请求扩展至 512 字节成功`);
      } catch (e) {
        console.warn(`[BLE] MTU 扩展失败:`, e);
      }

    } catch (connErr) {
      // 如果已经连接，插件通常会报错 "Already connected"，此时可以忽略
      const errMsg = connErr.message?.toLowerCase() || '';
      if (errMsg.includes('already connected') || errMsg.includes('connected')) {
        console.log(`[BLE] 设备之前已处于连接状态，直接继续`);
        
        // 即使已连接，为了安全起见也可以再次尝试扩展 MTU
        try {
          await BleClient.requestMtu(targetDeviceId, 512);
        } catch (e) { /* ignore */ }

      } else {
        console.warn(`[BLE] 物理连接失败: ${connErr.message}`);
        throw connErr;
      }
    }

    // 2. 关键步骤：强制重新发现服务 (Discovery)
    await BleClient.getServices(targetDeviceId);

    // 3. 给硬件一点喘息时间 (Buffer)
    await new Promise(resolve => setTimeout(resolve, 500));

    const serviceId = '12345678-1234-1234-1234-1234567890ab';
    const characteristicId = 'abcd1234-ab12-cd34-ef56-1234567890ab';

    // 4. 准备并发送指令
    const encoder = new TextEncoder();
    const cmdStr = scanType === 'single' ? 'scan_single' : 'scan_deep';
    const data = encoder.encode(cmdStr);
    // 重要：Capacitor BLE 插件要求传入 DataView 而不是原始 ArrayBuffer
    const dataView = new DataView(data.buffer);

    // 如果没有预定义的UUID，尝试动态获取
    if (!serviceUuid || !characteristicUuid) {
      await discoverServicesAndCharacteristics(targetDeviceId);
    }

    await BleClient.write(targetDeviceId, serviceUuid || serviceId, characteristicUuid || characteristicId, dataView);
    console.log('✅ 指令已成功发出');

    // 5. 确保开启了通知监听
    await startListeningForData(targetDeviceId, serviceUuid, characteristicUuid);

    return true;
  } catch (error) {
    console.error('[BLE] 发送扫描指令失败 (Full Object):', error);

    // 构造详细的错误信息字符串
    let detailedErrorStr = error.message || '未知错误消息';
    if (error.code) detailedErrorStr += ` [Code: ${error.code}]`;
    if (error.name) detailedErrorStr += ` [Name: ${error.name}]`;

    // 如果 message 实在太短，把整个对象转字符串
    if (detailedErrorStr.length < 5) {
      try { detailedErrorStr = JSON.stringify(error); } catch (e) { }
    }

    // 通过事件触发 UI 层的错误弹窗
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('esp32-data', {
        detail: { status: 'error', msg: `详细错误: ${detailedErrorStr}` }
      });
      window.dispatchEvent(event);
    }
    return false;
  }
};

// 定义在模块作用域的全局缓存区
let scannedUids = [];

/**
 * 监听ESP32发送的数据
 */
export const startListeningForData = async (deviceId, customServiceId = null, customCharacteristicId = null) => {
  const serviceId = customServiceId || serviceUuid || '12345678-1234-1234-1234-1234567890ab';
  const characteristicId = customCharacteristicId || characteristicUuid || 'abcd1234-ab12-cd34-ef56-1234567890ab';

  try {
    await BleClient.startNotifications(deviceId, serviceId, characteristicId, (value) => {
      try {
        const decoder = new TextDecoder('utf-8');
        const chunk = decoder.decode(value).trim();
        
        console.log(`📥 收到数据: ${chunk}`);

        if (chunk === "END" || chunk === "EMPTY") {
            const targetDeviceId = esp32DeviceId || deviceId || 'UNKNOWN';
            const jsonData = {
                status: 'success',
                device_id: targetDeviceId,
                items: scannedUids.map(uid => ({ uid }))
            };
            
            console.log('📄 组装完成的数据:', jsonData);
            
            // 分发自定义事件，让Vue组件可以监听到
            if (typeof window !== 'undefined') {
              const event = new CustomEvent('esp32-data', { detail: jsonData });
              window.dispatchEvent(event);
            }
            
            // 清理缓存
            scannedUids = [];
        } else if (chunk.length > 0) {
            // 单个 UID 到达
            if (!scannedUids.includes(chunk)) {
                scannedUids.push(chunk);
            }
        }
      } catch (e) {
         console.error('处理蓝牙通知数据失败:', e);
      }
    });
    console.log('🔔 已开启蓝牙通知监听');
    return true;
  } catch (error) {
    console.error('开启蓝牙通知监听失败:', error);
    return false;
  }
};

/**
 * 断开指定设备的蓝牙连接
 * @param {string} deviceId - 要断开的设备ID，不传则断开当前主设备
 */
export const disconnectDevice = async (deviceId = null) => {
  try {
    const targetId = deviceId || esp32DeviceId;
    if (!targetId) {
      console.warn('没有要断开的设备');
      return true;
    }

    console.log(`断开设备 ${targetId} 的蓝牙连接`);

    await BleClient.disconnect(targetId);
    connectedDevices.delete(targetId);

    if (targetId === esp32DeviceId) {
      bluetoothConnected = false;
      esp32DeviceId = null;
      connectedDevice = null;
    }

    console.log('蓝牙已断开');
    return true;
  } catch (error) {
    console.error('断开蓝牙连接失败:', error);
    return false;
  }
};

/**
 * 断开蓝牙连接 (兼容旧接口)
 */
export const disconnectBluetooth = async () => {
  return disconnectDevice();
};

/**
 * 获取蓝牙连接状态
 */
export const getBluetoothStatus = () => {
  return {
    connected: bluetoothConnected,
    deviceId: esp32DeviceId,
    device: connectedDevice,
    initialized: isInitialized,
    connectedDevices: Array.from(connectedDevices.entries())
  };
};

/**
 * 检查指定设备是否已连接
 */
export const isDeviceConnected = (deviceId) => {
  return connectedDevices.has(deviceId);
};

/**
 * 检查系统层面的真实连接状态
 */
export const checkActualConnection = async (deviceId) => {
  try {
    const connected = await BleClient.getConnectedDevices([]);
    return connected.some(d => d.deviceId === deviceId);
  } catch (e) {
    return false;
  }
};

// 动态发现服务和特征UUID
const discoverServicesAndCharacteristics = async (deviceId) => {
  try {
    console.log('🔍 开始动态发现服务和特征...');

    const services = await BleClient.getServices(deviceId);
    console.log('📋 发现的服务:', services);

    // 遍历所有服务和特征，寻找可写和通知特征
    for (const service of services) {
      const characteristics = await BleClient.getCharacteristics(deviceId, service);

      for (const characteristic of characteristics) {
        // 检查特征属性
        const properties = await BleClient.getCharacteristicProperties(deviceId, service, characteristic);

        // 寻找支持写入和通知的特征
        if (properties.write && properties.notify) {
          serviceUuid = service;
          characteristicUuid = characteristic;
          console.log('✅ 找到可用的服务和特征:');
          console.log('   服务UUID:', service);
          console.log('   特征UUID:', characteristic);
          return;
        }
      }
    }

    console.warn('⚠️  未找到支持写入和通知的特征，将使用默认UUID');
  } catch (error) {
    console.error('❌ 发现服务和特征失败:', error);
  }
};

// 导出蓝牙服务
export const bluetoothService = {
  initBluetooth,
  isBluetoothAvailable,
  scanForDevices,
  connectToDevice,
  connectToESP32,
  sendScanCommand,
  startListeningForData,
  disconnectDevice,
  disconnectBluetooth,
  getBluetoothStatus,
  isDeviceConnected,
  checkActualConnection
};
