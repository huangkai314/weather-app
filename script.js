/* ===========================
   天气预报 — JavaScript (高德 API)
   =========================== */

/* ---------- 常量 ---------- */
const AMAP_KEY_STORAGE = 'amap_weather_key';
const GEOCODE_URL = 'https://restapi.amap.com/v3/geocode/geo';
const WEATHER_URL = 'https://restapi.amap.com/v3/weather/weatherInfo';
const REGEO_URL = 'https://restapi.amap.com/v3/geocode/regeo';

/* 中文天气 → 图标/动画/主题 映射 */
const WEATHER_TEXT_MAP = {
  '晴':              { icon: '☀️', anim: 'sunny',    theme: 'clear' },
  '多云':            { icon: '⛅',  anim: 'clouds',   theme: 'clouds' },
  '少云':            { icon: '🌤️', anim: 'clouds',   theme: 'clouds' },
  '晴间多云':        { icon: '⛅',  anim: 'clouds',   theme: 'clouds' },
  '阴':              { icon: '☁️',  anim: 'overcast', theme: 'overcast' },
  '有雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '小雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '中雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '大雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '暴雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '大暴雨':          { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '阵雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '雷阵雨':          { icon: '⛈️',  anim: 'storm',    theme: 'storm' },
  '雷阵雨伴有冰雹':  { icon: '⛈️',  anim: 'storm',    theme: 'storm' },
  '小雪':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  '中雪':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  '大雪':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  '暴雪':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  '雨夹雪':          { icon: '🌧️', anim: 'snow',     theme: 'rain' },
  '雾':              { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '浓雾':            { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '霾':              { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '扬沙':            { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '浮尘':            { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '大风':            { icon: '💨',  anim: 'mist',     theme: 'mist' },
  '龙卷风':          { icon: '🌪️',  anim: 'storm',    theme: 'storm' },
};

// 部分匹配：如果精确匹配不到，尝试包含匹配
function matchWeather(text) {
  if (!text) return { icon: '☁️', anim: 'clouds', theme: 'overcast', label: '未知' };
  const exact = WEATHER_TEXT_MAP[text];
  if (exact) return { ...exact, label: text };
  // 模糊匹配
  for (const key of Object.keys(WEATHER_TEXT_MAP)) {
    if (text.includes(key) || key.includes(text)) {
      return { ...WEATHER_TEXT_MAP[key], label: text };
    }
  }
  return { icon: '☁️', anim: 'clouds', theme: 'overcast', label: text };
}

const DEFAULT_CITY = '北京';
const DEMO_MODE_LABEL = '● 演示模式';
const API_MODE_LABEL   = '● 高德 API';


/* ===========================
   工具函数
   =========================== */
function formatTimeAmap(reportTime) {
  // reportTime 格式: "2025-06-11 14:00:00"
  if (!reportTime) return '--';
  const parts = reportTime.split(' ');
  return parts[1] ? parts[1].slice(0, 5) : '--';
}

function getDateFromStr(dateStr) {
  // dateStr: "2025-06-11"
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDayAmap(dateStr) {
  const d = getDateFromStr(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target - today) / 86400000);

  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === 2) return '后天';
  return days[d.getDay()];
}

function getWindPower(power) {
  // "≤3", "3-4", "5-6" 等 → 取平均值或最大值
  if (!power) return '--';
  const cleaned = power.replace('≤', '').replace('>', '');
  const parts = cleaned.split('-');
  if (parts.length === 2) {
    const avg = (parseInt(parts[0]) + parseInt(parts[1])) / 2;
    return avg.toFixed(1);
  }
  return cleaned;
}

function getUVLevel(uvi) {
  if (uvi <= 2) return '低';
  if (uvi <= 5) return '中等';
  if (uvi <= 7) return '高';
  if (uvi <= 10) return '很高';
  return '极高';
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}


/* ===========================
   演示数据生成器
   =========================== */
function generateDemoData(city = '北京') {
  const now = new Date();
  const nowStr = now.toISOString().replace('T', ' ').slice(0, 19);
  const todayStr = nowStr.slice(0, 10);

  const weathers = ['晴', '多云', '阴', '小雨', '多云', '晴', '阵雨'];
  const w = weathers[Math.floor(Math.random() * weathers.length)];
  const matched = matchWeather(w);
  const baseTemp = 18 + Math.sin(now.getHours() / 24 * Math.PI * 2) * 6;

  return {
    current: {
      city,
      province: '北京',
      adcode: '110000',
      weather: w,
      temperature: String(Math.round(baseTemp + (Math.random() - 0.5) * 4)),
      winddirection: ['北', '南', '东', '西'][Math.floor(Math.random() * 4)],
      windpower: String(Math.floor(Math.random() * 4) + 1),
      humidity: String(35 + Math.floor(Math.random() * 50)),
      reporttime: nowStr,
    },
    forecasts: [
      {
        date: todayStr,
        week: String(now.getDay()),
        dayweather: w,
        nightweather: ['晴', '多云'][Math.floor(Math.random() * 2)],
        daytemp: String(Math.round(baseTemp + 4 + (Math.random() - 0.5) * 2)),
        nighttemp: String(Math.round(baseTemp - 3 + (Math.random() - 0.5) * 2)),
        daywind: '南',
        nightwind: '南',
        daypower: '3-4',
        nightpower: '≤3',
      },
      {
        date: new Date(now.getTime() + 86400000).toISOString().slice(0, 10),
        week: String((now.getDay() + 1) % 7),
        dayweather: ['多云', '晴', '阴'][Math.floor(Math.random() * 3)],
        nightweather: ['多云', '晴'][Math.floor(Math.random() * 2)],
        daytemp: String(Math.round(baseTemp + 3 + (Math.random() - 0.5) * 2)),
        nighttemp: String(Math.round(baseTemp - 2 + (Math.random() - 0.5) * 2)),
        daywind: '南',
        nightwind: '南',
        daypower: '3-4',
        nightpower: '≤3',
      },
      {
        date: new Date(now.getTime() + 2 * 86400000).toISOString().slice(0, 10),
        week: String((now.getDay() + 2) % 7),
        dayweather: ['晴', '阵雨', '阴'][Math.floor(Math.random() * 3)],
        nightweather: ['多云', '晴'][Math.floor(Math.random() * 2)],
        daytemp: String(Math.round(baseTemp + 2 + (Math.random() - 0.5) * 2)),
        nighttemp: String(Math.round(baseTemp - 4 + (Math.random() - 0.5) * 2)),
        daywind: '北',
        nightwind: '北',
        daypower: '3-4',
        nightpower: '≤3',
      },
    ],
  };
}


/* ===========================
   高德 API 客户端
   =========================== */

/* 城市名称 → adcode */
async function getAdcode(city) {
  const key = localStorage.getItem(AMAP_KEY_STORAGE);
  if (!key) return null; // 演示模式

  const url = `${GEOCODE_URL}?key=${key}&address=${encodeURIComponent(city)}&city=${encodeURIComponent(city)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.status !== '1' || !data.geocodes || !data.geocodes.length) {
    return null;
  }
  return data.geocodes[0].adcode;
}

/* 根据城市名获取天气 */
async function fetchWeather(city) {
  const key = localStorage.getItem(AMAP_KEY_STORAGE);
  if (!key) {
    await delay(500);
    return generateDemoData(city);
  }

  // 1. 获取 adcode
  const adcode = await getAdcode(city);
  if (!adcode) {
    // 尝试直接用城市名调用天气 API
    try {
      const testUrl = `${WEATHER_URL}?key=${key}&city=${encodeURIComponent(city)}&extensions=all`;
      const testRes = await fetch(testUrl);
      const testData = await testRes.json();
      if (testData.status === '1') {
        return parseAmapResponse(testData, city);
      }
    } catch (_) {}
    throw new Error(`未找到城市 "${city}"`);
  }

  // 2. 请求天气（实况 + 预报）
  const [baseRes, allRes] = await Promise.all([
    fetch(`${WEATHER_URL}?key=${key}&city=${adcode}&extensions=base`),
    fetch(`${WEATHER_URL}?key=${key}&city=${adcode}&extensions=all`),
  ]);

  const baseData = await baseRes.json();
  const allData = await allRes.json();

  if (baseData.status !== '1') {
    throw new Error('天气数据获取失败');
  }

  return parseAmapResponse({ ...baseData, forecasts: allData.forecasts }, city);
}

/* 根据坐标获取天气 */
async function fetchWeatherByCoords(lat, lon) {
  const key = localStorage.getItem(AMAP_KEY_STORAGE);
  if (!key) {
    await delay(500);
    return generateDemoData('当前位置');
  }

  // 逆地理编码 → adcode
  const loc = `${lon},${lat}`;
  try {
    const regeoRes = await fetch(`${REGEO_URL}?key=${key}&location=${loc}`);
    const regeoData = await regeoRes.json();
    if (regeoData.status === '1' && regeoData.regeocode) {
      const ac = regeoData.regeocode.addressComponent;
      const city = ac.city || ac.province || '当前位置';
      const adcode = ac.adcode;

      if (adcode) {
        const [baseRes, allRes] = await Promise.all([
          fetch(`${WEATHER_URL}?key=${key}&city=${adcode}&extensions=base`),
          fetch(`${WEATHER_URL}?key=${key}&city=${adcode}&extensions=all`),
        ]);
        const baseData = await baseRes.json();
        const allData = await allRes.json();
        if (baseData.status === '1') {
          return parseAmapResponse({ ...baseData, forecasts: allData.forecasts }, city);
        }
      }
    }
  } catch (_) {}

  throw new Error('获取位置天气失败');
}

/* 解析高德返回数据 */
function parseAmapResponse(data, cityName) {
  const live = data.lives?.[0] || {};
  const forecasts = data.forecasts?.[0]?.casts || [];

  const current = {
    city: live.city || cityName,
    province: live.province || '',
    adcode: live.adcode || '',
    weather: live.weather || '晴',
    temperature: live.temperature || '--',
    winddirection: live.winddirection || '--',
    windpower: live.windpower || '--',
    humidity: live.humidity || '--',
    reporttime: live.reporttime || '',
  };

  return { current, forecasts };
}


/* ===========================
   生成模拟逐时数据
   （高德不提供逐时预报，从日数据插值）
   =========================== */
function generateHourlyFromDaily(current, forecasts) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentTemp = parseFloat(current.temperature) || 20;
  const todayCast = forecasts[0];
  const tomorrowCast = forecasts[1];

  const dayHigh = todayCast ? parseFloat(todayCast.daytemp) : currentTemp + 3;
  const nightLow = todayCast ? parseFloat(todayCast.nighttemp) : currentTemp - 3;

  const hourly = [];
  // 从当前时间开始，往后 12 小时
  for (let i = 0; i < 12; i++) {
    const h = (currentHour + i) % 24;
    const isNightTime = h < 6 || h >= 20;
    // 用正弦波模拟温度日变化（基础曲线）
    const dayPhase = ((h - 6) / 12) * Math.PI; // 6点=0, 18点=π
    const tempCurve = Math.sin(Math.max(0, Math.min(Math.PI, dayPhase)));
    const sinTemp = isNightTime
      ? nightLow + (1 - Math.abs(h - 24) / 6) * 2
      : dayHigh - (dayHigh - nightLow) * (1 - tempCurve) * 0.7;

    // 第1项用当前实际温度，后续指数衰减混合到正弦曲线
    const blend = Math.exp(-i / 3);
    const temp = i === 0 ? currentTemp : currentTemp * blend + sinTemp * (1 - blend);

    const baseWeather = current.weather || '晴';
    const weatherText = isNightTime ? ['晴', '多云'][Math.floor(Math.random() * 2)] : baseWeather;

    hourly.push({
      hour: h,
      temp: Math.round(temp),
      weather: weatherText,
      isNow: i === 0,
    });
  }
  return hourly;
}


/* ===========================
   Canvas 粒子系统
   =========================== */
class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.animId = null;
    this.type = 'none';
    this.flashTimer = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth * devicePixelRatio;
    this.canvas.height = window.innerHeight * devicePixelRatio;
    this.canvas.style.width = window.innerWidth + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    this.ctx.scale(devicePixelRatio, devicePixelRatio);
  }

  start(type) {
    if (this.type === type) return;
    this.type = type;
    this.particles = [];
    this.flashTimer = 0;
    cancelAnimationFrame(this.animId);
    this.animId = requestAnimationFrame(t => this.tick(t));
  }

  stop() {
    cancelAnimationFrame(this.animId);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.particles = [];
    this.type = 'none';
  }

  tick(now) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.ctx.clearRect(0, 0, w, h);

    switch (this.type) {
      case 'rain':    this._rain(now, w, h);    break;
      case 'snow':    this._snow(now, w, h);    break;
      case 'sunny':   this._sunny(now, w, h);   break;
      case 'clouds':
      case 'overcast': this._clouds(now, w, h); break;
      case 'mist':    this._mist(now, w, h);    break;
      case 'storm':   this._storm(now, w, h);   break;
    }

    this.animId = requestAnimationFrame(t => this.tick(t));
  }

  /* ---- 雨 ---- */
  _rain(now, w, h) {
    const target = Math.floor(w / 3);
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * w, y: Math.random() * -h,
        speed: 400 + Math.random() * 300, len: 12 + Math.random() * 8,
        opacity: 0.3 + Math.random() * 0.4, wind: 30 + Math.random() * 40,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.ctx.strokeStyle = 'rgba(174, 202, 240, 0.6)';
    this.ctx.lineWidth = 1.5;
    this.particles.forEach(p => {
      p.y += p.speed * (1/60);
      p.x += p.wind * (1/60);
      if (p.y > h + 20) { p.y = -p.len; p.x = Math.random() * w; }
      if (p.x > w + 20) p.x = -10;
      this.ctx.globalAlpha = p.opacity;
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, p.y);
      this.ctx.lineTo(p.x - 3, p.y - p.len);
      this.ctx.stroke();
    });
    this.ctx.globalAlpha = 1;
  }

  /* ---- 雪 ---- */
  _snow(now, w, h) {
    const target = Math.floor(w / 2.5);
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * (w + 100) - 50, y: Math.random() * -h,
        r: 1.5 + Math.random() * 3, speed: 60 + Math.random() * 80,
        sway: Math.random() * 2 + 0.5, phase: Math.random() * Math.PI * 2,
        opacity: 0.5 + Math.random() * 0.5,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.particles.forEach(p => {
      p.y += p.speed * (1/60);
      p.x += Math.sin(now / 1000 * p.sway + p.phase) * 0.5;
      if (p.y > h + 10) { p.y = -5; p.x = Math.random() * w; }
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
      this.ctx.fill();
    });
  }

  /* ---- 晴 ---- */
  _sunny(now, w, h) {
    const target = 40;
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * w * 0.6 + w * 0.2, y: h * 0.1 + Math.random() * h * 0.3,
        r: 2 + Math.random() * 4, speed: 15 + Math.random() * 25,
        phase: Math.random() * Math.PI * 2, opacity: 0.15 + Math.random() * 0.25,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.particles.forEach(p => {
      p.y -= p.speed * (1/60);
      p.x += Math.sin(now / 800 + p.phase) * 0.3;
      if (p.y < -20) { p.y = h * 0.4; p.x = Math.random() * w * 0.6 + w * 0.2; }
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(255, 220, 100, ${p.opacity})`;
      this.ctx.fill();
    });
  }

  /* ---- 云 ---- */
  _clouds(now, w, h) {
    const target = 12;
    while (this.particles.length < target) {
      const r = 30 + Math.random() * 60;
      this.particles.push({
        x: Math.random() * (w + 200) - 100, y: Math.random() * h * 0.5,
        r, speed: 8 + Math.random() * 12, opacity: 0.06 + Math.random() * 0.08,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.particles.forEach(p => {
      p.x += p.speed * (1/60);
      if (p.x > w + p.r + 50) { p.x = -p.r - 50; p.y = Math.random() * h * 0.5; }
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(200, 215, 235, ${p.opacity})`;
      this.ctx.fill();
      this.ctx.beginPath();
      this.ctx.arc(p.x - p.r * 0.5, p.y + p.r * 0.15, p.r * 0.6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.beginPath();
      this.ctx.arc(p.x + p.r * 0.5, p.y + p.r * 0.1, p.r * 0.5, 0, Math.PI * 2);
      this.ctx.fill();
    });
  }

  /* ---- 雾 ---- */
  _mist(now, w, h) {
    const target = Math.floor(w / 2);
    while (this.particles.length < target) {
      const size = 4 + Math.random() * 12;
      this.particles.push({
        x: Math.random() * (w + 100) - 50, y: Math.random() * h,
        r: size / 2, speed: 5 + Math.random() * 15,
        opacity: 0.02 + Math.random() * 0.03,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.particles.forEach(p => {
      p.x += p.speed * (1/60);
      if (p.x > w + 20) { p.x = -20; p.y = Math.random() * h; }
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(200, 210, 220, ${p.opacity})`;
      this.ctx.fill();
    });
  }

  /* ---- 雷暴 ---- */
  _storm(now, w, h) {
    const target = Math.floor(w / 2);
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * w, y: Math.random() * -h,
        speed: 500 + Math.random() * 400, len: 14 + Math.random() * 10,
        opacity: 0.4 + Math.random() * 0.5, wind: 50 + Math.random() * 50,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.ctx.strokeStyle = 'rgba(180, 200, 240, 0.7)';
    this.ctx.lineWidth = 1.8;
    this.particles.forEach(p => {
      p.y += p.speed * (1/60);
      p.x += p.wind * (1/60);
      if (p.y > h + 20) { p.y = -p.len; p.x = Math.random() * w; }
      if (p.x > w + 20) p.x = -10;
      this.ctx.globalAlpha = p.opacity;
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, p.y);
      this.ctx.lineTo(p.x - 3, p.y - p.len);
      this.ctx.stroke();
    });
    this.ctx.globalAlpha = 1;
    this.flashTimer -= 1/60;
    if (this.flashTimer <= 0 && Math.random() < 0.003) this.flashTimer = 0.08 + Math.random() * 0.1;
    if (this.flashTimer > 0) {
      this.ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(this.flashTimer * 3, 0.3)})`;
      this.ctx.fillRect(0, 0, w, h);
    }
  }
}


/* ===========================
   天气应用主逻辑
   =========================== */
class WeatherApp {
  constructor() {
    this.canvas = document.getElementById('weather-canvas');
    this.particles = new ParticleSystem(this.canvas);

    this.loader = document.getElementById('loader');
    this.currentWeather = document.getElementById('current-weather');
    this.hourlySection = document.getElementById('hourly-section');
    this.dailySection = document.getElementById('daily-section');

    this.searchForm = document.getElementById('search-form');
    this.searchInput = document.getElementById('search-input');
    this.geoBtn = document.getElementById('geo-btn');
    this.settingsBtn = document.getElementById('settings-btn');
    this.settingsModal = document.getElementById('settings-modal');
    this.modalClose = document.getElementById('modal-close');
    this.apiKeyInput = document.getElementById('api-key-input');
    this.apiKeySave = document.getElementById('api-key-save');
    this.apiKeyStatus = document.getElementById('api-key-status');
    this.demoBadge = document.getElementById('demo-badge');
    this.toast = document.getElementById('toast');

    this.state = { currentTheme: '' };
    this.init();
  }

  init() {
    this.bindEvents();
    this.loadSavedKey();
    this.searchCity(DEFAULT_CITY);
  }

  bindEvents() {
    this.searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const city = this.searchInput.value.trim();
      if (city) this.searchCity(city);
    });

    this.geoBtn.addEventListener('click', () => this.getGeoLocation());

    this.settingsBtn.addEventListener('click', () => {
      this.settingsModal.classList.add('active');
      this.apiKeyInput.value = localStorage.getItem(AMAP_KEY_STORAGE) || '';
      this.apiKeyStatus.textContent = '';
    });

    this.modalClose.addEventListener('click', () => this.settingsModal.classList.remove('active'));
    this.settingsModal.addEventListener('click', (e) => {
      if (e.target === this.settingsModal) this.settingsModal.classList.remove('active');
    });

    this.apiKeySave.addEventListener('click', () => this.saveKey());
    this.apiKeyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.saveKey();
    });
  }

  loadSavedKey() {
    const key = localStorage.getItem(AMAP_KEY_STORAGE);
    this.demoBadge.textContent = key ? API_MODE_LABEL : DEMO_MODE_LABEL;
  }

  saveKey() {
    const key = this.apiKeyInput.value.trim();
    if (key) {
      localStorage.setItem(AMAP_KEY_STORAGE, key);
      this.apiKeyStatus.textContent = 'Key 已保存！';
      this.apiKeyStatus.style.color = '#69db7c';
      this.demoBadge.textContent = API_MODE_LABEL;
      this.searchCity(this._lastCity || DEFAULT_CITY);
    } else {
      localStorage.removeItem(AMAP_KEY_STORAGE);
      this.apiKeyStatus.textContent = '已切换为演示模式';
      this.apiKeyStatus.style.color = 'var(--text-secondary)';
      this.demoBadge.textContent = DEMO_MODE_LABEL;
      this.searchCity(this._lastCity || DEFAULT_CITY);
    }
    setTimeout(() => this.settingsModal.classList.remove('active'), 600);
  }

  showToast(msg, isError = false) {
    this.toast.textContent = msg;
    this.toast.className = 'toast' + (isError ? ' error' : '');
    this.toast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toast.classList.remove('show'), 3000);
  }

  async searchCity(city) {
    this._lastCity = city;
    this.currentWeather.classList.remove('active');
    this.hourlySection.classList.remove('active');
    this.dailySection.classList.remove('active');
    this.loader.classList.add('active');

    try {
      const data = await fetchWeather(city);
      this.render(data);
    } catch (err) {
      this.showToast(err.message, true);
      this.loader.classList.remove('active');
    }
  }

  async getGeoLocation() {
    if (!navigator.geolocation) {
      this.showToast('浏览器不支持地理定位', true);
      return;
    }
    this.geoBtn.style.opacity = '0.5';
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        this.geoBtn.style.opacity = '1';
        this.loader.classList.add('active');
        this.currentWeather.classList.remove('active');
        this.hourlySection.classList.remove('active');
        this.dailySection.classList.remove('active');
        try {
          const data = await fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
          this.render(data);
        } catch (err) {
          this.showToast(err.message, true);
          this.loader.classList.remove('active');
        }
      },
      () => {
        this.geoBtn.style.opacity = '1';
        this.showToast('获取位置失败', true);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  render(data) {
    const { current, forecasts } = data;
    const matched = matchWeather(current.weather);
    const night = false; // 简化处理

    // 主题
    const themeKey = matched.theme;
    this.setTheme(themeKey);

    // 粒子
    this.particles.start(matched.anim);

    // 更新 UI
    this.updateCurrent(current, matched);
    this.updateHourly(current, forecasts);
    this.updateDaily(forecasts);

    this.loader.classList.remove('active');
    this.currentWeather.classList.add('active');
    this.hourlySection.classList.add('active');
    this.dailySection.classList.add('active');
    this.searchInput.value = '';
  }

  setTheme(theme) {
    if (this.state.currentTheme === theme) return;
    this.state.currentTheme = theme;
    document.body.className = 'theme-' + theme;
  }

  updateCurrent(current, matched) {
    this._text('cw-icon', matched.icon);
    this._text('cw-temp', `${current.temperature}°`);
    this._text('cw-condition', current.weather);
    // 体感近似：高德没有体感温度，用气温 -2° 估算
    const feels = Math.max(0, parseInt(current.temperature) - 2);
    this._text('cw-feels', feels);
    this._text('cw-city', current.city);
    this._text('cw-time', `更新于 ${formatTimeAmap(current.reporttime)}`);
    this._text('cw-high', current._dayTemp || '--');
    this._text('cw-low', current._nightTemp || '--');

    this._text('detail-humidity', `${current.humidity}%`);
    this._text('detail-winddir', current.winddirection);
    this._text('detail-windpower', `${current.windpower}级`);
  }

  updateHourly(current, forecasts) {
    const hourlyData = generateHourlyFromDaily(current, forecasts);
    const track = document.getElementById('hourly-track');
    track.innerHTML = hourlyData.map((item, i) => {
      const w = matchWeather(item.weather);
      return `
        <div class="hourly-item${item.isNow ? ' current' : ''}" style="animation-delay:${i * 0.04}s">
          <span class="hourly-time">${item.isNow ? '现在' : item.hour + ':00'}</span>
          <span class="hourly-icon">${w.icon}</span>
          <span class="hourly-temp">${item.temp}°</span>
        </div>
      `;
    }).join('');
  }

  updateDaily(forecasts) {
    const list = document.getElementById('daily-list');
    list.innerHTML = forecasts.map((cast, i) => {
      const dayMatched = matchWeather(cast.dayweather);
      const nightMatched = matchWeather(cast.nightweather);
      const dayLabel = cast.dayweather;
      const day = formatDayAmap(cast.date);
      const high = cast.daytemp;
      const low = cast.nighttemp;

      return `
        <div class="daily-item" style="animation-delay:${i * 0.06}s">
          <span class="daily-day">${day}</span>
          <span class="daily-icon">
            ${dayMatched.icon}
            <span class="daily-desc">${dayLabel}</span>
          </span>
          <span class="daily-temps">
            <span class="high">${high}°</span>
            <span class="low">${low}°</span>
          </span>
        </div>
      `;
    }).join('');
  }

  _text(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
}


/* ===========================
   启动
   =========================== */
document.addEventListener('DOMContentLoaded', () => {
  new WeatherApp();
});
