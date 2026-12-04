// Get frequently used DOM elements
const searchForm = document.getElementById("search-form");
const searchButton = document.getElementById("search-button");
const cityInput = document.getElementById("city-input");
const messageContainer = document.getElementById("message-container");

// Get search result elements
const searchResultsSection = document.getElementById("search-results-section");
const searchResultsList = document.getElementById("search-results-list");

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

    if (cities.length === 1) {
      selectCity(cities[0]);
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

// Handle the selected city
function selectCity(city) {
  console.log("Selected city:", city);
}

// Register the search form event listener
searchForm.addEventListener("submit", handleSearch);
