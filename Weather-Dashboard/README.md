# 🌦️ Weather Dashboard (React + FastAPI + Redis) — GitHub Ready

A simple full‑stack weather dashboard using **React (frontend)**, **FastAPI (backend)** and **Redis (cache)**. The backend caches OpenWeather responses for 5 minutes to reduce API calls. Fully containerized with **Docker Compose**.

---

## 📁 Repository Structure

```
weather-dashboard/
├── README.md
├── docker-compose.yml
├── .gitignore
├── .dockerignore
├── LICENSE
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── Dockerfile
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── App.css
        ├── App.js
        └── index.js
```

---

## 🚀 Quick Start

### 1) Prerequisites

* Docker & Docker Compose
* A free **OpenWeatherMap** API key → [https://openweathermap.org/](https://openweathermap.org/)

### 2) Clone & configure

```bash
git clone https://github.com/<your-username>/weather-dashboard.git
cd weather-dashboard
```

Edit `docker-compose.yml` and set your key:

```yaml
environment:
  - OPENWEATHER_API_KEY=YOUR_API_KEY
```

### 3) Run

```bash
docker-compose up --build
```

### 4) Open

* Frontend → [http://localhost:3000](http://localhost:3000)
* Backend → [http://localhost:8000/weather/Dhaka](http://localhost:8000/weather/Dhaka)

> First request hits the API, subsequent requests within 5 minutes are served from Redis cache.

---

## 🔧 Services

* **frontend**: React app, built and served via `serve` on port **3000**.
* **backend**: FastAPI service on port **8000**.
* **redis**: In‑memory cache broker.

All services are on the same Docker network via Compose.

---

## 🧠 How It Works

1. User enters a city name on the React UI.
2. Frontend calls `GET /weather/{city}` on the FastAPI backend.
3. Backend checks Redis for `weather:{city}`.

   * Cache **hit** → return cached JSON.
   * Cache **miss** → call OpenWeather API, store response in Redis with a **300s TTL**, return data.

---

## 📦 Deploy Notes

* For a single-origin setup in production, consider adding an Nginx reverse proxy in front of both frontend and backend.
* For HTTPS, terminate TLS at the reverse proxy (Caddy/Nginx/Traefik).

---

## 🧪 API Usage

`GET /weather/{city}` → returns JSON

```json
{
  "source": "api | cache",
  "data": { /* OpenWeather JSON payload */ }
}
```

---

## 🐛 Troubleshooting

* **City not found**: Ensure correct spelling; backend returns `{ "error": "City not found" }`.
* **CORS issues** (if you later separate origins): Add appropriate CORS middleware to FastAPI.
* **Empty page**: Check frontend container logs: `docker logs weather_frontend`.
* **API errors**: Check backend logs: `docker logs weather_backend`.
* **Cache not working**: Ensure Redis is healthy: `docker ps`, `docker logs weather_redis`.

---

## 🗂️ Files

### `docker-compose.yml`

```yaml
version: "3.8"

services:
  backend:
    build: ./backend
    container_name: weather_backend
    environment:
      - OPENWEATHER_API_KEY=YOUR_API_KEY   # <-- Put your key here
      - REDIS_HOST=redis
    ports:
      - "8000:8000"
    depends_on:
      - redis

  frontend:
    build: ./frontend
    container_name: weather_frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend

  redis:
    image: redis:alpine
    container_name: weather_redis
```

### `.gitignore`

```gitignore
# Node
frontend/node_modules
frontend/build

# Python
__pycache__
*.pyc

# OS
.DS_Store
Thumbs.db

# Env / secrets (keep your own copies locally)
*.env
.env*
```

### `.dockerignore`

```dockerignore
# Git
.git
.gitignore

# Node
frontend/node_modules
frontend/build

# Python caches
**/__pycache__
**/*.pyc

# Local env files
*.env
.env*
```

### `LICENSE` (MIT)

```text
MIT License

Copyright (c) <YEAR> <YOUR NAME>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 🔙 Backend

### `backend/app.py`

```python
from fastapi import FastAPI
import requests
import redis
import os
import json

app = FastAPI()

REDIS_HOST = os.getenv("REDIS_HOST", "redis")
r = redis.Redis(host=REDIS_HOST, port=6379, db=0)

API_KEY = os.getenv("OPENWEATHER_API_KEY", "demo_key")

@app.get("/weather/{city}")
def get_weather(city: str):
    cache_key = f"weather:{city.lower()}"
    cached = r.get(cache_key)
    if cached:
        return {"source": "cache", "data": json.loads(cached)}

    url = f"http://api.openweathermap.org/data/2.5/weather?q={city}&appid={API_KEY}&units=metric"
    response = requests.get(url)
    if response.status_code == 200:
        data = response.json()
        r.setex(cache_key, 300, json.dumps(data))  # Cache for 5 minutes
        return {"source": "api", "data": data}
    return {"error": "City not found"}
```

### `backend/requirements.txt`

```txt
fastapi
uvicorn
redis
requests
```

### `backend/Dockerfile`

```dockerfile
FROM python:3.9-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## 🎨 Frontend

### `frontend/package.json`

```json
{
  "name": "weather-dashboard",
  "version": "1.0.0",
  "private": true,
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-scripts": "5.0.1"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build"
  }
}
```

### `frontend/public/index.html`

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Weather Dashboard</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
```

### `frontend/src/index.js`

```javascript
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
```

### `frontend/src/App.css`

```css
.app {
  font-family: Arial, sans-serif;
  text-align: center;
  margin-top: 50px;
}

input {
  padding: 10px;
  margin: 10px;
  font-size: 16px;
}

button {
  padding: 10px 15px;
  font-size: 16px;
  cursor: pointer;
}

.weather-card {
  margin-top: 20px;
  padding: 20px;
  border: 2px solid #ccc;
  display: inline-block;
  text-align: left;
  background: #f9f9f9;
}
```

### `frontend/src/App.js`

```javascript
import React, { useState } from "react";
import "./App.css";

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchWeather = async () => {
    if (!city) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`http://localhost:8000/weather/${city}`);
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        setWeather(null);
      } else {
        setWeather(data);
      }
    } catch (e) {
      setError("Failed to fetch weather data");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <h1>🌦 Weather Dashboard</h1>
      <input
        type="text"
        placeholder="Enter city name..."
        value={city}
        onChange={(e) => setCity(e.target.value)}
      />
      <button onClick={fetchWeather} disabled={loading}>
        {loading ? "Loading..." : "Get Weather"}
      </button>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {weather && !error && (
        <div className="weather-card">
          <p><b>Source:</b> {weather.source}</p>
          <p><b>City:</b> {weather.data.name}</p>
          <p><b>Temp:</b> {weather.data.main.temp}°C</p>
          <p><b>Humidity:</b> {weather.data.main.humidity}%</p>
          <p><b>Wind:</b> {weather.data.wind.speed} m/s</p>
          <pre>{JSON.stringify(weather.data.weather, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

export default App;
```

### `frontend/Dockerfile`

```dockerfile
FROM node:16

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

RUN npm run build

# Serve static build
RUN npm install -g serve
CMD ["serve", "-s", "build", "-l", "3000"]
```

---

## ✅ Next Steps (optional)

* Add **CORS middleware** to FastAPI if you deploy frontend separately:

  ```bash
  pip install fastapi[all]
  ```

  ```python
  from fastapi.middleware.cors import CORSMiddleware
  app.add_middleware(
      CORSMiddleware,
      allow_origins=["*"],
      allow_credentials=True,
      allow_methods=["*"],
      allow_headers=["*"],
  )
  ```
* Add **Nginx reverse proxy** for single-origin production.
* Add GitHub Actions workflow to build and push images.

---

## 🙌 Credits

* React, FastAPI, Redis, Docker
* Weather data by OpenWeatherMap

