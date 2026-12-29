// Shared by the product, review and admin dashboard pages

// Calls the API with the login token and returns the JSON reply
async function apiRequest(url, method = "GET", body) {
  try {
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: "Cannot connect to server. Please try again." };
  }
}

// An empty box becomes null, so the stored procedure decides what is missing
function valueOrNull(id) {
  return document.getElementById(id).value.trim() || null;
}

function showMessage(text, type) {
  const el = document.getElementById("message");
  el.textContent = text;
  el.className = `message ${type}`;
}

// Stops review text from being run as HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
