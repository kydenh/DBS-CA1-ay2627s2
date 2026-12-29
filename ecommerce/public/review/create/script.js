document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }
    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    // Filled in when the member clicks "Write a Review" on a product
    const productId = localStorage.getItem("selectedProductId");
    const productName = localStorage.getItem("selectedProductName");
    const productInput = document.getElementById("productId");
    const title = document.getElementById("pageTitle");
    if (productId) {
        productInput.value = productId;
        title.textContent = `Create Review for ${productName}`;
    }
    productInput.addEventListener("input", () => {
        title.textContent = productInput.value === productId
            ? `Create Review for ${productName}`
            : "Create Review";
    });

    document.getElementById("reviewForm").addEventListener("submit", createReview);
});

async function createReview(event) {
    event.preventDefault();
    const data = await apiRequest("/api/review/create", "POST", {
        productId: valueOrNull("productId"),
        rating: valueOrNull("rating"),
        reviewText: valueOrNull("reviewText"),
    });
    showMessage(data.message, data.success ? "success" : "error");
    if (data.success) {
        setTimeout(() => { window.location.href = "/review/retrieve/all"; }, 1000);
    }
}
