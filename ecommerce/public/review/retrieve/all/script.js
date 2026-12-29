document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }
    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;
    loadReviews();
});

async function loadReviews() {
    const data = await apiRequest("/api/review/retrieve/all");
    if (!data.success) {
        showMessage(data.message, "error");
        return;
    }

    const list = document.getElementById("reviewList");
    if (data.reviews.length === 0) {
        list.innerHTML = `
            <div class="no-results">
                <h3>You have not written any reviews yet</h3>
                <p>Go to Products and choose "Write a Review".</p>
            </div>`;
        return;
    }

    list.innerHTML = data.reviews.map((review) => `
        <div class="review-card">
            <h2>Review ID: ${review.reviewId}</h2>
            <p>Product Name: ${escapeHtml(review.productName)}</p>
            <p>Rating: <span class="stars" role="img" aria-label="${review.rating} out of 5">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</span></p>
            <p>Review Text: <span class="review-text">${escapeHtml(review.reviewText)}</span></p>
            <p>Last Updated: ${new Date(review.updatedAt).toLocaleString("en-SG")}</p>
            <div class="review-actions">
                <a class="btn" href="/review/update/?id=${review.reviewId}">Update</a>
                <a class="btn btn-danger" href="/review/delete/?id=${review.reviewId}">Delete</a>
            </div>
        </div>`).join("");
}
