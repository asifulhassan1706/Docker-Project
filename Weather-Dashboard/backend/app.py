from fastapi import FastAPI
import requests
import redis
import os

app = FastAPI()

REDIS_HOST = os.getenv("REDIS_HOST", "redis")
r = redis.Redis(host=REDIS_HOST, port=6379, db=0)

API_KEY = os.getenv("OPENWEATHER_API_KEY", "demo_key")

@app.get("/weather/{city}")
def get_weather(city: str):
    cache_key = f"weather:{city}"
    cached = r.get(cache_key)
    if cached:
        return {"source": "cache", "data": cached.decode("utf-8")}

    url = f"http://api.openweathermap.org/data/2.5/weather?q={city}&appid={API_KEY}&units=metric"
    response = requests.get(url)
    if response.status_code == 200:
        r.setex(cache_key, 300, response.text)  # Cache 5 minutes
        return {"source": "api", "data": response.json()}
    return {"error": "City not found"}
