let rainfallData = [];
let myMap;
let canvas;
let mappa; // 僅宣告變數，不在此初始化

// 地圖設定：以台北市為中心
const options = {
  lat: 25.0330,
  lng: 121.5654,
  zoom: 12,
  style: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
};

function setup() {
  canvas = createCanvas(windowWidth, windowHeight);
  
  // 在 setup 內初始化 Mappa，確保外部程式庫已載入
  mappa = new Mappa('Leaflet');
  
  // 初始化地圖並將畫布疊加在其上
  myMap = mappa.tileMap(options);
  myMap.overlay(canvas);
  
  // 取得 API 資料
  fetchRainfallData();
  // 設定每 10 分鐘 (600,000 毫秒) 更新一次
  setInterval(fetchRainfallData, 600000);
}

function fetchRainfallData() {
  let targetUrl = 'https://wic.gov.taipei/OpenData/API/Rain/Get?stationNo=&loginId=open_rain&dataKey=85452C1D';
  let url = 'https://corsproxy.io/?' + encodeURIComponent(targetUrl);
  loadJSON(url, (data) => {
    // 確保取得的是陣列格式
    if (Array.isArray(data)) {
      rainfallData = data;
      console.log("雨量資料已更新: " + new Date().toLocaleTimeString());
    } else {
      console.error("API 回傳格式錯誤:", data);
    }
  }, (err) => {
    console.error("無法取得 API 資料:", err);
  });
}

function draw() {
  // 清除畫布以避免舊畫面殘留，這不會清除地圖底圖
  clear();
  
  if (!myMap || !myMap.map) return; // 確保地圖已初始化
  
  if (rainfallData.length > 0) {
    let hoveredStation = null;

    for (let i = 0; i < rainfallData.length; i++) {
      let station = rainfallData[i];
      
      // 將經緯度轉換為畫布像素點
      let lat = Number(station.lat);
      let lon = Number(station.lon);
      
      if (!isNaN(lat) && !isNaN(lon)) {
        let pos = myMap.latLngToPixel(lat, lon);
        
        // 繪製圓點標示
        let rSize = map(station.rain || 0, 0, 50, 10, 30); // 根據雨量縮放圓點大小
        fill(0, 120, 255, 180);
        stroke(255);
        strokeWeight(1);
        ellipse(pos.x, pos.y, rSize, rSize);

        // 偵測滑鼠是否在圓點內 (距離小於半徑)
        let d = dist(mouseX, mouseY, pos.x, pos.y);
        if (d < rSize / 2 + 2) { // 加 2 像素讓滑鼠比較容易點到
          hoveredStation = { 
            name: station.stationName, 
            rain: station.rain, 
            lat: lat, 
            lon: lon, 
            x: pos.x, 
            y: pos.y 
          };
        }
      }
    }

    // 如果有站點被懸停，顯示其詳細資訊（最後畫，確保文字在最上層）
    if (hoveredStation) {
      fill(0);
      stroke(255);
      strokeWeight(2);
      textSize(14);
      textAlign(LEFT, CENTER);
      let info = `${hoveredStation.name}\n` +
                 `雨量: ${hoveredStation.rain || 0} mm\n` +
                 `緯度: ${hoveredStation.lat.toFixed(4)}\n` +
                 `經度: ${hoveredStation.lon.toFixed(4)}`;
      
      text(info, hoveredStation.x + 12, hoveredStation.y);
    }

    // 在右上角顯示更新狀態
    fill(255, 200);
    rect(width - 160, 10, 150, 30, 5);
    fill(0);
    textSize(13);
    textAlign(RIGHT, TOP);
    let updateTime = new Date().toLocaleTimeString();
    text(`最後更新: ${updateTime}`, width - 20, 18);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
