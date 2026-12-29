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
        fillCurrentReview(reviewId);
    }
    document.getElementById("reviewForm").addEventListener("submit", updateReview);
});

// Shows the current rating and text, so the member only edits what changed
async function fillCurrentReview(reviewId) {
    const data = await apiRequest("/api/review/retrieve/all");
    if (!data.success) {
        showMessage(data.message, "error");
        return;
    }
    const review = data.reviews.find((r) => String(r.reviewId) === reviewId);
    if (review) {
        document.getElementById("rating").value = review.rating;
        document.getElementById("reviewText").value = review.reviewText || "";
    }
}

async function updateReview(event) {
    event.preventDefault();
    const data = await apiRequest("/api/review/update", "PUT", {
        reviewId: valueOrNull("reviewId"),
        rating: valueOrNull("rating"),
        reviewText: valueOrNull("reviewText"),
    });
    showMessage(data.message, data.success ? "success" : "error");
    if (data.success) {
        setTimeout(() => { window.location.href = "/review/retrieve/all"; }, 1000);
    }
}
