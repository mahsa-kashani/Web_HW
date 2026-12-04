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
