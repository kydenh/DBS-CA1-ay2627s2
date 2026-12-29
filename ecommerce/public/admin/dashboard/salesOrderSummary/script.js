// The filtering, sorting, grouping and totals are all done by the database function
// get_sale_order_summary. This page only sends the options and displays the result.

const FILTER_IDS = ["groupBy", "sortBy", "startDate", "endDate", "productType",
  "gender", "status", "minAge", "maxAge"];

const GROUP_TITLES = {
  product: "Product",
  product_type: "Category",
  member: "Customer",
  gender: "Gender",
  age_group: "Age Group",
  month: "Month",
  status: "Status",
};

// Each column: title, how to read the value from a row, and how to display it
const ITEM_COLUMNS = [
  { title: "Order ID", value: (r) => r.orderId },
  { title: "Order Date", value: (r) => r.orderDatetime, show: formatDate },
  { title: "Customer Name", value: (r) => r.customerName },
  { title: "Gender", value: (r) => (r.gender === "M" ? "Male" : "Female") },
  { title: "Product Name", value: (r) => r.productName },
  { title: "Category", value: (r) => r.productType },
  { title: "Qty", value: (r) => r.totalQuantity },
  { title: "Unit Price", value: (r) => r.unitPrice, show: formatMoney },
  { title: "Total Amount", value: (r) => r.totalAmount, show: formatMoney },
  { title: "Status", value: (r) => r.status, badge: true },
];

const GROUP_COLUMNS = [
  { title: "Group", value: (r) => r.groupLabel },
  { title: "Orders", value: (r) => r.totalOrders },
  { title: "Customers", value: (r) => r.totalCustomers },
  { title: "Qty Sold", value: (r) => r.totalQuantity },
  { title: "Total Amount", value: (r) => r.totalAmount, show: formatMoney },
  { title: "Avg Order Value", value: (r) => r.avgOrderValue, show: formatMoney },
  { title: "Latest Order", value: (r) => r.orderDatetime, show: formatDate },
];

// What the table is showing now, so Export CSV saves the same thing
let currentRows = [];
let currentColumns = ITEM_COLUMNS;

document.addEventListener("DOMContentLoaded", () => {
  // Hides the page from non-admins. The API also checks the role with verifyAdmin.
  if (!localStorage.getItem("token") || localStorage.getItem("role") !== "1") {
    window.location.href = "/auth/login";
    return;
  }
  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "Admin";
  loadSummary();
});

async function loadSummary() {
  const params = new URLSearchParams();
  FILTER_IDS.forEach((id) => {
    const value = document.getElementById(id).value;
    if (value) params.append(id, value);
  });

  const data = await apiRequest(`/api/admin/dashboard/salesOrderSummary?${params}`);
  if (!data.success) {
    showMessage(data.message, "error");
    renderTable([]);
    updateStatCards(null);
    return;
  }

  document.getElementById("message").className = "message hidden";
  renderTable(data.rows);
  updateStatCards(data.totals);
}

function renderTable(rows) {
  const groupBy = document.getElementById("groupBy").value;
  currentRows = rows;
  currentColumns = groupBy === "none"
    ? ITEM_COLUMNS
    : [{ ...GROUP_COLUMNS[0], title: GROUP_TITLES[groupBy] }, ...GROUP_COLUMNS.slice(1)];

  document.getElementById("summaryTableHead").innerHTML =
    `<tr>${currentColumns.map((col) => `<th>${col.title}</th>`).join("")}</tr>`;

  document.getElementById("summaryTableBody").innerHTML = rows.length === 0
    ? `<tr><td colspan="${currentColumns.length}" class="table-placeholder">No records match your filters.</td></tr>`
    : rows.map((row) => `<tr>${currentColumns.map((col) => renderCell(col, row)).join("")}</tr>`).join("");

  document.getElementById("resultCount").textContent = `${rows.length} row${rows.length === 1 ? "" : "s"}`;
}

function renderCell(col, row) {
  const value = col.value(row);
  const text = escapeHtml(col.show ? col.show(value) : value);
  return col.badge
    ? `<td><span class="status-badge status-${text.toLowerCase()}">${text}</span></td>`
    : `<td>${text}</td>`;
}

// totals is the single "overall" row from the database, or null if nothing matched
function updateStatCards(totals) {
  document.getElementById("statTotalOrders").textContent = totals ? totals.totalOrders : 0;
  document.getElementById("statTotalRevenue").textContent = formatMoney(totals ? totals.totalAmount : 0);
  document.getElementById("statTotalCustomers").textContent = totals ? totals.totalCustomers : 0;
  document.getElementById("statAvgOrder").textContent = formatMoney(totals ? totals.avgOrderValue : 0);
}

function resetFilters() {
  FILTER_IDS.forEach((id) => { document.getElementById(id).value = ""; });
  document.getElementById("groupBy").value = "none";
  document.getElementById("sortBy").value = "order_date";
  loadSummary();
}

function exportCSV() {
  if (currentRows.length === 0) {
    showMessage("There is no data to export.", "error");
    return;
  }

  const lines = [
    currentColumns.map((col) => csvCell(col.title)),
    ...currentRows.map((row) => currentColumns.map((col) => {
      const value = col.value(row);
      return csvCell(col.show === formatDate ? formatDate(value) : value);
    })),
  ];
  const csv = lines.map((cells) => cells.join(",")).join("\r\n");

  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv" }));
  link.download = "sales_order_summary.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text)) text = `'${text}`; // stops Excel running a username as a formula
  return `"${text.replace(/"/g, '""')}"`;
}

function formatMoney(value) {
  return `S$${Number(value).toFixed(2)}`;
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-SG", { day: "2-digit", month: "short", year: "numeric" });
}
