// Get frequently used DOM elements
const searchForm = document.getElementById("search-form");
const searchButton = document.getElementById("search-button");
const cityInput = document.getElementById("city-input");
const messageContainer = document.getElementById("message-container");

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

  if (!response.ok) {
    throw new Error("City search request failed");
  }

  const data = await response.json();

  return data.results || [];
}

// Handle city search form submission
async function handleSearch(event) {
  event.preventDefault();

  const cityName = cityInput.value.trim();

  if (!cityName) {
    showMessage("لطفاً نام شهر را وارد کنید.", "error");
    return;
  }

  hideMessage();
  setLoading(true);

  try {
    const cities = await searchCity(cityName);

    if (cities.length === 0) {
      showMessage("شهری با این نام پیدا نشد.", "error");
      return;
    }

    console.log(cities);
  } catch (error) {
    console.error(error);
    showMessage("در دریافت اطلاعات شهر مشکلی پیش آمد.", "error");
  } finally {
    setLoading(false);
  }
}

// Register the search form event listener
searchForm.addEventListener("submit", handleSearch);
