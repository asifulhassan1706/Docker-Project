import React, { useState } from "react";
import "./App.css";

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);

  const fetchWeather = async () => {
    if (!city) return;
    const res = await fetch(`http://localhost:8000/weather/${city}`);
    const data = await res.json();
    setWeather(data);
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
      <button onClick={fetchWeather}>Get Weather</button>

      {weather && (
        <div className="weather-card">
          {weather.error ? (
            <p>{weather.error}</p>
          ) : (
            <>
              <p><b>Source:</b> {weather.source}</p>
              <pre>{JSON.stringify(weather.data, null, 2)}</pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
