let allProducts = [];

document.addEventListener("DOMContentLoaded", () => {
  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  // /product/retrieve/?id=1 shows one product, otherwise show them all
  const productId = new URLSearchParams(window.location.search).get("id");
  if (productId) {
    loadProduct(productId);
  } else {
    loadProducts();
  }
});

// =============================================================
// Single product: its details, reviews and comments
// =============================================================
async function loadProduct(productId) {
  document.getElementById("productListView").classList.add("hidden");

  const data = await apiRequest(`/api/product/retrieve/${encodeURIComponent(productId)}`);
  if (!data.success) {
    showError(data.message);
    return;
  }

  const { product, reviews } = data;
  document.getElementById("pageTitle").textContent = product.name;
  document.getElementById("pageSubtitle").textContent = product.productType || "";

  const detail = document.getElementById("productDetail");
  detail.classList.remove("hidden");
  detail.innerHTML = `
    <div class="review-card">
      <p>${escapeHtml(product.description)}</p>
      <p>Made in ${escapeHtml(product.country || "N/A")}</p>
      <p class="product-price">S$${parseFloat(product.unitPrice).toFixed(2)}</p>
      <div class="review-actions">
        <button class="btn" id="btnWriteReview">Write a Review</button>
        <a class="btn btn-plain" href="/product/retrieve">Back to Products</a>
      </div>
    </div>
    <h2 class="section-title">Reviews (${reviews.length})</h2>
    ${reviews.length === 0 ? "<p>No reviews yet.</p>" : reviews.map(renderReview).join("")}`;

  document.getElementById("btnWriteReview").addEventListener("click", () => {
    goToReview(product.id, encodeURIComponent(product.name));
  });

  reviews.forEach((review) => loadComments(review.id));
}

function isMe(username) {
  return username === localStorage.getItem("username");
}

function renderReview(review) {
  const isAuthor = isMe(review.memberUsername);
  // The stored procedure enforces this rule. Hiding the box only saves the author a failed attempt.
  const commentForm = isAuthor
    ? `<p class="hint">This is your review. You can reply to comments from other members.</p>`
    : `<div class="comment-form">
         <textarea id="commentText-${review.id}" aria-label="Your comment" placeholder="Write a comment"></textarea>
         <button class="btn" onclick="window.createComment(${review.id})">Comment</button>
       </div>`;

  return `
    <div class="review-card" id="review-${review.id}" data-is-author="${isAuthor}">
      <h3>${escapeHtml(review.memberUsername)}</h3>
      <p><span class="stars" role="img" aria-label="${review.rating} out of 5">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</span></p>
      <p class="review-text">${escapeHtml(review.reviewText)}</p>
      <p class="hint">Last Updated: ${formatDateTime(review.updatedAt)}</p>
      <h4>Comments</h4>
      <div id="commentMessage-${review.id}" class="message hidden" role="status"></div>
      <div id="comments-${review.id}"></div>
      ${commentForm}
    </div>`;
}

async function loadComments(reviewId) {
  const data = await apiRequest(`/api/comment/retrieve/${reviewId}`);
  if (!data.success) {
    showCommentMessage(reviewId, data.message, "error");
    return;
  }
  const isAuthor = document.getElementById(`review-${reviewId}`).dataset.isAuthor === "true";
  document.getElementById(`comments-${reviewId}`).innerHTML = data.comments.length === 0
    ? `<p class="hint">No comments yet.</p>`
    : data.comments.map((comment) => renderComment(reviewId, comment, isAuthor)).join("");
}

// get_comments returns each reply directly under its parent, so only the indent is needed here
function renderComment(reviewId, comment, isAuthor) {
  const id = comment.commentId;
  const isMine = isMe(comment.memberUsername);
  const canReply = !(isAuthor && isMine);
  const indent = Math.min(comment.depth, 6) * 24; // stop indenting after 6 levels

  return `
    <div class="comment" style="margin-left:${indent}px">
      <p><strong>${escapeHtml(comment.memberUsername)}</strong> <span class="hint">${formatDateTime(comment.createdAt)}</span></p>
      <p class="review-text">${escapeHtml(comment.commentText)}</p>
      ${canReply ? `<button class="btn-link" onclick="toggleReply(${id})">Reply</button>` : ""}
      ${isMine ? `<button class="btn-link btn-link-danger" onclick="deleteComment(${id}, ${reviewId})">Delete</button>` : ""}
      <div id="replyForm-${id}" class="comment-form hidden">
        <textarea id="replyText-${id}" aria-label="Your reply" placeholder="Write a reply"></textarea>
        <button class="btn" onclick="window.createComment(${reviewId}, ${id})">Reply</button>
      </div>
    </div>`;
}

function toggleReply(commentId) {
  document.getElementById(`replyForm-${commentId}`).classList.toggle("hidden");
  document.getElementById(`replyText-${commentId}`).focus();
}

// Without parentCommentId this adds a top-level comment, with it a reply.
// Buttons must call window.createComment: a plain createComment(...) inside onclick runs the
// browser's built-in document.createComment instead.
async function createComment(reviewId, parentCommentId = null) {
  const inputId = parentCommentId ? `replyText-${parentCommentId}` : `commentText-${reviewId}`;
  const data = await apiRequest("/api/comment/create", "POST", {
    reviewId,
    parentCommentId,
    commentText: valueOrNull(inputId),
  });
  showCommentMessage(reviewId, data.message, data.success ? "success" : "error");
  if (data.success) {
    document.getElementById(inputId).value = "";
    loadComments(reviewId);
  }
}

async function deleteComment(commentId, reviewId) {
  if (!confirm("Delete this comment? Any replies to it will be deleted too.")) return;

  const data = await apiRequest("/api/comment/delete", "DELETE", { commentId });
  showCommentMessage(reviewId, data.message, data.success ? "success" : "error");
  loadComments(reviewId);
}

function showCommentMessage(reviewId, text, type) {
  const el = document.getElementById(`commentMessage-${reviewId}`);
  el.textContent = text;
  el.className = `message ${type}`;
}

function formatDateTime(value) {
  return new Date(value).toLocaleString("en-SG");
}

// =============================================================
// All products
// =============================================================
async function loadProducts() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      allProducts = data.products;
      renderProducts(allProducts);
    } else {
      showError(data.message);
    }
  } catch (err) {
    showError("Failed to load products. Please try again.");
  }
}

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  countEl.textContent = `Showing ${products.length} product${products.length !== 1 ? "s" : ""}`;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your search or filter.</p>
      </div>`;
    return;
  }

  grid.innerHTML = products.map((p) => {
    const stockClass = p.stockQuantity === 0 ? "out" : p.stockQuantity < 20 ? "low" : "";
    const stockLabel = p.stockQuantity === 0 ? "Out of Stock" : `${p.stockQuantity} in stock`;
    return `
      <div class="product-card">
        <div class="product-image-wrapper">
          <div class="product-image-placeholder">🍶</div>
          <span class="product-type-badge">${p.productType || "Bottle"}</span>
        </div>
        <div class="product-body">
          <div class="product-name">${p.name}</div>
          <div class="product-description">${p.description || "No description available."}</div>
          <div class="product-country">🌏 Made in ${p.country || "N/A"}</div>
          <div class="product-meta">
            <span class="product-price">S$${parseFloat(p.unitPrice).toFixed(2)}</span>
            <span class="product-stock ${stockClass}">${stockLabel}</span>
          </div>
          <a class="btn-view" href="/product/retrieve/?id=${p.id}">View Details &amp; Reviews</a>
          <button class="btn-review" onclick="goToReview(${p.id}, '${encodeURIComponent(p.name)}')">
            ✍️ Write a Review
          </button>
        </div>
      </div>`;
  }).join("");
}

function filterProducts() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sort = document.getElementById("sortFilter").value;

  let filtered = allProducts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search) ||
      (p.description && p.description.toLowerCase().includes(search));
    const matchCategory = !category || p.productType === category;
    return matchSearch && matchCategory;
  });

  if (sort === "price-asc") filtered.sort((a, b) => a.unitPrice - b.unitPrice);
  else if (sort === "price-desc") filtered.sort((a, b) => b.unitPrice - a.unitPrice);
  else if (sort === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

function goToReview(productId, productName) {
  localStorage.setItem("selectedProductId", productId);
  localStorage.setItem("selectedProductName", decodeURIComponent(productName));
  window.location.href = "/review/create";
}

function showError(msg) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = "message error";
}