// Get frequently used DOM elements
const searchForm = document.getElementById("search-form");
const searchButton = document.getElementById("search-button");
const cityInput = document.getElementById("city-input");
const messageContainer = document.getElementById("message-container");

// Get search result elements
const searchResultsSection = document.getElementById("search-results-section");
const searchResultsList = document.getElementById("search-results-list");

// Get current weather elements
const weatherSection = document.getElementById("weather-section");
const currentWeatherCard = document.getElementById("current-weather");
const cityNameElement = document.getElementById("city-name");
const weatherDescriptionElement = document.getElementById(
  "weather-description",
);
const currentWeatherIcon = document.getElementById("current-weather-icon");

const currentTemperatureElement = document.getElementById(
  "current-temperature-value",
);
const temperatureUnitElement = document.getElementById("temperature-unit");
const feelsLikeElement = document.getElementById("feels-like-value");

const humidityElement = document.getElementById("humidity-value");
const windSpeedElement = document.getElementById("wind-speed-value");

// Get forecast container
const forecastList = document.getElementById("forecast-list");

// Get recent cities elements
const recentCitiesSection = document.getElementById("recent-cities-section");
const recentCitiesList = document.getElementById("recent-cities-list");

const temperatureUnitSelect = document.getElementById(
  "temperature-unit-select",
);

// Store the selected temperature unit
let temperatureUnit = localStorage.getItem("temperatureUnit") || "celsius";

// Store the currently selected city
let selectedCity = null;
// Store the latest weather data in application memory
let currentWeatherData = null;

// Cache lifetime in milliseconds
const CACHE_DURATION = 30 * 60 * 1000;

// Map Open-Meteo weather codes to descriptions and icons
const weatherConditions = {
  0: { description: "صاف", icon: "☀️" },

  1: { description: "کمی ابری", icon: "🌤️" },
  2: { description: "کمی ابری", icon: "⛅" },
  3: { description: "ابری", icon: "☁️" },

  45: { description: "مه", icon: "🌫️" },
  48: { description: "مه", icon: "🌫️" },

  51: { description: "نم‌نم باران", icon: "🌦️" },
  53: { description: "نم‌نم باران", icon: "🌦️" },
  55: { description: "نم‌نم باران", icon: "🌧️" },
  56: { description: "نم‌نم باران", icon: "🌧️" },
  57: { description: "نم‌نم باران", icon: "🌧️" },

  61: { description: "باران", icon: "🌧️" },
  63: { description: "باران", icon: "🌧️" },
  65: { description: "باران شدید", icon: "🌧️" },
  66: { description: "باران", icon: "🌧️" },
  67: { description: "باران شدید", icon: "🌧️" },

  71: { description: "برف", icon: "🌨️" },
  73: { description: "برف", icon: "🌨️" },
  75: { description: "برف شدید", icon: "❄️" },
  77: { description: "دانه‌های برف", icon: "❄️" },

  80: { description: "رگبار باران", icon: "🌦️" },
  81: { description: "رگبار باران", icon: "🌧️" },
  82: { description: "رگبار شدید", icon: "⛈️" },

  85: { description: "رگبار برف", icon: "🌨️" },
  86: { description: "رگبار شدید برف", icon: "❄️" },

  95: { description: "رعد و برق", icon: "⛈️" },
  96: { description: "رعد و برق و تگرگ", icon: "⛈️" },
  99: { description: "رعد و برق شدید", icon: "⛈️" },
};

// Display a message to the user
function showMessage(message, type = "info") {
  messageContainer.textContent = message;
  messageContainer.className = `message-container ${type}`;
  messageContainer.hidden = false;
}

// Hide the current message
function hideMessage() {
  messageContainer.hidden = true;
  messageContainer.textContent = "";
  messageContainer.className = "message-container";
}

// Update the loading state
function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  searchButton.textContent = isLoading ? "در حال دریافت..." : "جست‌وجو";
}

// Search for a city using the Open-Meteo Geocoding API
async function searchCity(cityName) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");

  url.searchParams.set("name", cityName);
  url.searchParams.set("count", "5");
  url.searchParams.set("language", "fa");

  const response = await fetch(url);
  // const response = await fetch("./data/search.json");

  if (!response.ok) {
    throw new Error("City search request failed");
  }

  const data = await response.json();

  return data.results || [];
}

// Fetch current weather and seven-day forecast
async function fetchWeather(latitude, longitude) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");

  url.searchParams.set("latitude", latitude);
  url.searchParams.set("longitude", longitude);

  url.searchParams.set(
    "current",
    "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
  );

  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
  );

  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "7");

  const response = await fetch(url);
  //   const response = await fetch("./data/forecast.json");

  if (!response.ok) {
    throw new Error("Weather request failed");
  }

  return await response.json();
}

// Display available city search results
function renderCityResults(cities) {
  searchResultsList.replaceChildren();

  searchResultsSection.hidden = false;

  cities.forEach((city) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "city-result";

    const name = document.createElement("span");
    name.className = "city-result-name";
    name.textContent = city.name;

    const location = document.createElement("span");
    location.className = "city-result-location";

    location.textContent = [city.admin1, city.country]
      .filter(Boolean)
      .join("، ");

    button.append(name, location);

    button.addEventListener("click", () => {
      selectCity(city);
    });

    searchResultsList.append(button);
  });
}

// Render current weather information
function renderCurrentWeather(weatherData, city) {
  const current = weatherData.current;
  const weatherInfo = getWeatherInfo(current.weather_code);

  cityNameElement.textContent = `${city.name}، ${city.country}`;

  weatherDescriptionElement.textContent = weatherInfo.description;
  currentWeatherIcon.textContent = weatherInfo.icon;

  currentTemperatureElement.textContent = formatTemperature(
    current.temperature_2m,
  );

  temperatureUnitElement.textContent =
    temperatureUnit === "celsius" ? "C" : "F";

  feelsLikeElement.textContent = formatTemperature(
    current.apparent_temperature,
  );

  humidityElement.textContent = `${current.relative_humidity_2m}%`;

  windSpeedElement.textContent = `${current.wind_speed_10m} km/h`;

  currentWeatherCard.classList.toggle("day", current.is_day === 1);

  currentWeatherCard.classList.toggle("night", current.is_day === 0);
}

// Render the seven-day weather forecast
function renderForecast(dailyData) {
  forecastList.replaceChildren();

  dailyData.time.forEach((date, index) => {
    const weatherInfo = getWeatherInfo(dailyData.weather_code[index]);

    const card = document.createElement("article");
    card.className = "forecast-card";

    const day = document.createElement("div");
    day.className = "forecast-day";

    if (index === 0) {
      day.textContent = "امروز";
    } else {
      day.textContent = new Date(`${date}T12:00:00`).toLocaleDateString(
        "fa-IR",
        {
          weekday: "long",
        },
      );
    }

    const icon = document.createElement("div");
    icon.className = "forecast-icon";
    icon.textContent = weatherInfo.icon;

    const temperatures = document.createElement("div");
    temperatures.className = "forecast-temperatures";

    const max = document.createElement("span");
    max.className = "forecast-max";
    max.textContent = formatTemperature(dailyData.temperature_2m_max[index]);

    const min = document.createElement("span");
    min.className = "forecast-min";
    min.textContent = formatTemperature(dailyData.temperature_2m_min[index]);

    temperatures.append(max, min);

    const precipitation = document.createElement("div");
    precipitation.className = "forecast-precipitation";

    precipitation.textContent = `بارش: ${dailyData.precipitation_probability_max[index] ?? "نامشخص"}٪`;

    card.append(day, icon, temperatures, precipitation);

    forecastList.append(card);
  });
}

// Render recent cities
function renderRecentCities() {
  const cities = getRecentCities();

  recentCitiesList.replaceChildren();

  recentCitiesSection.hidden = cities.length === 0;

  cities.forEach((city) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "recent-city-button";
    button.textContent = city.name;

    button.addEventListener("click", () => {
      selectCity(city);
    });

    recentCitiesList.append(button);
  });
}

// Retrieve cached weather data
function getCachedWeather(city) {
  const key = getWeatherCacheKey(city);
  const cachedValue = localStorage.getItem(key);

  if (!cachedValue) {
    return null;
  }

  try {
    return JSON.parse(cachedValue);
  } catch (error) {
    console.error("Invalid cache data:", error);
    localStorage.removeItem(key);
    return null;
  }
}

// Save weather data in localStorage
function saveCachedWeather(city, weatherData) {
  const key = getWeatherCacheKey(city);

  const cacheEntry = {
    data: weatherData,
    timestamp: Date.now(),
  };

  try {
    localStorage.setItem(key, JSON.stringify(cacheEntry));
  } catch (error) {
    console.error("Unable to save weather cache:", error);
  }
}

// Check whether cached data is still fresh
function isCacheValid(cacheEntry) {
  if (!cacheEntry || !cacheEntry.timestamp) {
    return false;
  }

  const cacheAge = Date.now() - cacheEntry.timestamp;

  return cacheAge < CACHE_DURATION;
}

// Retrieve recent cities from localStorage
function getRecentCities() {
  try {
    return JSON.parse(localStorage.getItem("recentCities")) || [];
  } catch (error) {
    console.error("Invalid recent cities data:", error);
    return [];
  }
}

// Save a selected city in recent cities
function saveRecentCity(city) {
  const cities = getRecentCities();

  const cityKey = getWeatherCacheKey(city);

  const updatedCities = [
    city,
    ...cities.filter((item) => getWeatherCacheKey(item) !== cityKey),
  ].slice(0, 5);

  localStorage.setItem("recentCities", JSON.stringify(updatedCities));

  renderRecentCities();
}

// Convert Celsius to Fahrenheit
function convertTemperature(value, unit) {
  if (unit === "fahrenheit") {
    return (value * 9) / 5 + 32;
  }

  return value;
}

// Format a temperature value
function formatTemperature(value) {
  const convertedValue = convertTemperature(value, temperatureUnit);

  return `${Math.round(convertedValue)}°`;
}

// Update the temperature unit
function updateTemperatureUnit() {
  temperatureUnit = temperatureUnitSelect.value;

  localStorage.setItem("temperatureUnit", temperatureUnit);

  if (currentWeatherData && selectedCity) {
    renderCurrentWeather(currentWeatherData, selectedCity);
    renderForecast(currentWeatherData.daily);
  }
}

// Return the priority of a location based on its feature code.
function getFeaturePriority(featureCode) {
  const priorities = {
    PPLC: 1,
    PPLA: 2,
    PPLA2: 3,
    PPLA3: 4,
    PPLA4: 5,
    PPL: 6,
    PPLL: 7,
  };

  return priorities[featureCode] ?? 99;
}

// Keep the highest-priority result among locations with the same name and administrative area.
function filterDuplicateCities(cities) {
  const uniqueCities = new Map();

  cities.forEach((city) => {
    const key = JSON.stringify([
      city.name.trim().toLowerCase(),
      city.admin1 || "",
      city.country || "",
    ]);

    const existingCity = uniqueCities.get(key);

    if (
      !existingCity ||
      getFeaturePriority(city.feature_code) <
        getFeaturePriority(existingCity.feature_code)
    ) {
      uniqueCities.set(key, city);
    }
  });

  return [...uniqueCities.values()];
}

// Get weather information from its code
function getWeatherInfo(code) {
  return (
    weatherConditions[code] || {
      description: "نامشخص",
      icon: "❔",
    }
  );
}

// Generate a unique cache key from city coordinates
function getWeatherCacheKey(city) {
  const latitude = Number(city.latitude).toFixed(4);
  const longitude = Number(city.longitude).toFixed(4);

  return `weather_${latitude}_${longitude}`;
}

// Handle city search form submission
async function handleSearch(event) {
  event.preventDefault();

  const cityName = cityInput.value.trim();
  searchResultsSection.hidden = true;
  weatherSection.hidden = true;

  if (!cityName) {
    showMessage("لطفاً نام شهر را وارد کنید.", "error");
    return;
  }

  hideMessage();
  setLoading(true);

  try {
    const searchResults = await searchCity(cityName);
    const cities = filterDuplicateCities(searchResults);

    if (cities.length === 0) {
      showMessage("شهری با این نام پیدا نشد.", "error");
      return;
    }

    if (cities.length === 1) {
      await selectCity(cities[0]);
    } else {
      renderCityResults(cities);
    }
  } catch (error) {
    console.error(error);
    showMessage("در دریافت اطلاعات شهر مشکلی پیش آمد.", "error");
  } finally {
    setLoading(false);
  }
}

// Handle city selection and load its weather
// Select a city and load its weather data
async function selectCity(city) {
  selectedCity = city;
  saveRecentCity(city);

  searchResultsSection.hidden = true;

  hideMessage();

  const cachedEntry = getCachedWeather(city);

  // Use fresh cached data when available
  if (isCacheValid(cachedEntry)) {
    weatherSection.hidden = false;
    currentWeatherData = cachedEntry.data;
    renderCurrentWeather(cachedEntry.data, city);
    renderForecast(cachedEntry.data.daily);

    const minutesAgo = Math.floor((Date.now() - cachedEntry.timestamp) / 60000);

    showMessage(
      `اطلاعات از حافظه محلی بارگذاری شد. دریافت اطلاعات: ${minutesAgo} دقیقه پیش.`,
      "success",
    );

    return;
  }

  setLoading(true);
  showMessage("در حال دریافت اطلاعات آب‌وهوا...", "info");

  try {
    const weatherData = await fetchWeather(city.latitude, city.longitude);
    currentWeatherData = weatherData;
    weatherSection.hidden = false;

    saveCachedWeather(city, weatherData);

    renderCurrentWeather(weatherData, city);
    renderForecast(weatherData.daily);
  } catch (error) {
    console.error(error);
    // Display expired cached data if the API request fails
    if (cachedEntry) {
      currentWeatherData = cachedEntry.data;
      weatherSection.hidden = false;

      renderCurrentWeather(currentWeatherData, city);
      renderForecast(currentWeatherData.daily);

      showMessage(
        "ارتباط با سرویس برقرار نشد. اطلاعات قدیمی نمایش داده می‌شود.",
        "error",
      );
    } else {
      showMessage(
        "دریافت اطلاعات آب‌وهوا ناموفق بود. اتصال اینترنت خود را بررسی کنید.",
        "error",
      );
    }
  } finally {
    setLoading(false);
    hideMessage();
  }
}

// Register temperature unit selection event listener
temperatureUnitSelect.addEventListener("change", updateTemperatureUnit);

// Register the search form event listener
searchForm.addEventListener("submit", handleSearch);

// Initialize the application
function initializeApp() {
  renderRecentCities();
  temperatureUnitSelect.value = temperatureUnit;
  console.log("Weather App initialized successfully!");
}
initializeApp();
