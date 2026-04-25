import { Geolocation } from '@capacitor/geolocation';
import axios from 'axios';

// 天气API配置（使用和风天气）
// 从环境变量获取API Key，提高安全性
const WEATHER_API_KEY = import.meta.env.VITE_WEATHER_API_KEY || 'ABCD1234EFGH'; // 你的 API KEY
const WEATHER_API_HOST = import.meta.env.VITE_WEATHER_API_HOST || 'abcxyz.qweatherapi.com'; // 你的 API Host
const WEATHER_API_URL = `https://${WEATHER_API_HOST}/v7/weather/now`;

// 模拟天气数据
const mockWeatherData = {
  coord: { lon: 116.4074, lat: 39.9042 },
  weather: [{
    id: 800,
    main: 'Clear',
    description: '晴天',
    icon: '☀️'
  }],
  base: 'stations',
  main: {
    temp: 25,
    feels_like: 26,
    temp_min: 23,
    temp_max: 27,
    pressure: 1013,
    humidity: 60
  },
  visibility: 10000,
  wind: {
    speed: 5.7,
    deg: 120
  },
  clouds: {
    all: 0
  },
  dt: 1629801600,
  sys: {
    type: 1,
    id: 9609,
    country: 'CN',
    sunrise: 1629772800,
    sunset: 1629816000
  },
  timezone: 28800,
  id: 1816670,
  name: '北京',
  cod: 200
};

/**
 * 获取当前设备地理位置
 * @returns {Promise<{latitude: number, longitude: number, accuracy: number}>}
 */
export const getCurrentLocation = async () => {
  try {
    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000
    });
    
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy
    };
  } catch (error) {
    console.error('获取地理位置失败:', error);
    // 返回默认位置：玄武
    return {
      latitude: 32.0603,
      longitude: 118.7969,
      accuracy: 100
    };
  }
};

/**
 * 根据经纬度获取天气信息
 * @param {number} latitude 纬度
 * @param {number} longitude 经度
 * @returns {Promise<Object>} 天气信息
 */
export const getWeatherByLocation = async (latitude, longitude) => {
  try {
    if (!WEATHER_API_KEY || WEATHER_API_KEY === 'ABCD1234EFGH') {
      console.log('使用模拟天气数据');
      return mockWeatherData;
    }
    
    // 检查是否为默认位置（玄武）
    const isDefaultLocation = Math.abs(latitude - 32.0603) < 0.0001 && Math.abs(longitude - 118.7969) < 0.0001;
    
    // 构造location参数：如果是默认位置，使用固定的location ID；否则使用经纬度
    const location = isDefaultLocation ? '101190108' : `${longitude},${latitude}`;
    
    const response = await axios.get(WEATHER_API_URL, {
      params: {
        location: location,
        key: WEATHER_API_KEY
      },
      headers: {
        'Accept-Encoding': 'gzip'
      }
    });
    
    // 转换和风天气API响应格式为OpenWeatherMap格式
    const weatherData = response.data;
    return {
      coord: {
        lon: longitude,
        lat: latitude
      },
      weather: [{
        id: weatherData.code,
        main: weatherData.now.text,
        description: weatherData.now.text,
        icon: getWeatherIcon(weatherData.now.icon)
      }],
      base: 'stations',
      main: {
        temp: weatherData.now.temp,
        feels_like: weatherData.now.feelsLike,
        temp_min: weatherData.now.temp,
        temp_max: weatherData.now.temp,
        pressure: weatherData.now.pressure,
        humidity: weatherData.now.humidity
      },
      visibility: weatherData.now.visibility,
      wind: {
        speed: weatherData.now.windSpeed,
        deg: weatherData.now.wind360
      },
      clouds: {
        all: weatherData.now.cloud
      },
      dt: Math.floor(Date.now() / 1000),
      sys: {
        type: 1,
        id: 9609,
        country: 'CN',
        sunrise: 0,
        sunset: 0
      },
      timezone: 28800,
      id: 1816670,
      name: weatherData.location ? weatherData.location.name : '未知位置',
      cod: 200
    };
  } catch (error) {
    console.error('获取天气信息失败:', error);
    // 返回模拟天气数据
    return mockWeatherData;
  }
};

/**
 * 根据天气代码获取天气图标
 * @param {string} iconCode 天气图标代码
 * @returns {string} 天气图标
 */
const getWeatherIcon = (iconCode) => {
  const iconMap = {
    '100': '☀️', // 晴
    '101': '⛅', // 多云
    '102': '☁️', // 阴
    '103': '☁️', // 阴
    '104': '☁️', // 阴
    '200': '⛈️', // 雷雨
    '201': '⛈️', // 雷雨
    '202': '⛈️', // 雷雨
    '203': '⛈️', // 雷雨
    '204': '⛈️', // 雷雨
    '205': '🌩️', // 雷阵雨
    '206': '🌩️', // 雷阵雨
    '207': '🌩️', // 雷阵雨
    '208': '🌩️', // 雷阵雨
    '209': '🌩️', // 雷阵雨
    '210': '🌩️', // 雷阵雨
    '211': '🌩️', // 雷阵雨
    '212': '🌩️', // 雷阵雨
    '213': '🌩️', // 雷阵雨
    '300': '🌧️', // 阵雨
    '301': '🌧️', // 阵雨
    '302': '🌧️', // 强阵雨
    '303': '🌧️', // 强阵雨
    '304': '🌧️', // 强阵雨
    '305': '🌧️', // 小雨
    '306': '🌧️', // 小雨
    '307': '🌧️', // 中雨
    '308': '🌧️', // 中雨
    '309': '🌧️', // 大雨
    '310': '🌧️', // 大雨
    '311': '🌧️', // 暴雨
    '312': '🌧️', // 暴雨
    '313': '🌧️', // 大暴雨
    '314': '🌧️', // 大暴雨
    '315': '🌧️', // 特大暴雨
    '316': '🌧️', // 特大暴雨
    '317': '🌧️', // 特大暴雨
    '318': '🌧️', // 特大暴雨
    '400': '❄️', // 小雪
    '401': '❄️', // 小雪
    '402': '❄️', // 中雪
    '403': '❄️', // 中雪
    '404': '❄️', // 大雪
    '405': '❄️', // 大雪
    '406': '❄️', // 暴雪
    '407': '❄️', // 暴雪
    '500': '🌫️', // 雾
    '501': '🌫️', // 雾
    '502': '🌫️', // 霾
    '503': '🌫️', // 霾
    '504': '🌫️', // 霾
    '507': '🌫️', // 雾
    '508': '🌫️', // 雾
    '900': '☀️', // 晴
    '901': '🌤️', // 多云
    '999': '☁️'  // 阴
  };
  return iconMap[iconCode] || '☁️';
};

/**
 * 同时获取地理位置和天气信息
 * @returns {Promise<{location: Object, weather: Object}>}
 */
export const getLocationAndWeather = async () => {
  try {
    const location = await getCurrentLocation();
    const weather = await getWeatherByLocation(location.latitude, location.longitude);
    
    return {
      location,
      weather
    };
  } catch (error) {
    console.error('获取地理位置和天气信息失败:', error);
    // 返回模拟数据
    return {
      location: {
        latitude: 39.9042,
        longitude: 116.4074,
        accuracy: 100
      },
      weather: mockWeatherData
    };
  }
};

/**
 * 检查位置权限
 * @returns {Promise<boolean>} 是否有位置权限
 */
export const checkLocationPermission = async () => {
  try {
    const status = await Geolocation.checkPermissions();
    return status.location === 'granted';
  } catch (error) {
    console.error('检查位置权限失败:', error);
    return false;
  }
};

/**
 * 请求位置权限
 * @returns {Promise<boolean>} 是否获取到位置权限
 */
export const requestLocationPermission = async () => {
  try {
    const status = await Geolocation.requestPermissions();
    return status.location === 'granted';
  } catch (error) {
    console.error('请求位置权限失败:', error);
    return false;
  }
};
