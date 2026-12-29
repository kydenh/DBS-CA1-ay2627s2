document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }
    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    const reviewId = new URLSearchParams(window.location.search).get("id");
    if (reviewId) {
        document.getElementById("reviewId").value = reviewId;
    }
    document.getElementById("reviewForm").addEventListener("submit", deleteReview);
});

async function deleteReview(event) {
    event.preventDefault();
    const data = await apiRequest("/api/review/delete", "DELETE", {
        reviewId: valueOrNull("reviewId"),
    });
    showMessage(data.message, data.success ? "success" : "error");
    if (data.success) {
        setTimeout(() => { window.location.href = "/review/retrieve/all"; }, 1000);
    }
}
