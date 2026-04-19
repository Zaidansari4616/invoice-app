const form = document.getElementById("invoiceForm");
const invoiceList = document.getElementById("invoiceList");
const productsContainer = document.getElementById("productsContainer");

function addProductRow(product = {}) {
  const productRow = document.createElement("div");

  productRow.classList.add("product-row");

  productRow.innerHTML = `
    <input 
      type="text" 
      class="productDescription" 
      placeholder="Product Description" 
      value="${product.productDescription || ""}"
      required
    >

    <input 
      type="number" 
      class="quantity" 
      placeholder="Quantity" 
      value="${product.quantity || ""}"
      required
    >

    <input 
      type="number" 
      class="price" 
      placeholder="Price" 
      value="${product.price || ""}"
      required
    >

    <button type="button" class="remove-btn">Remove</button>
  `;

  productRow.querySelector(".remove-btn").addEventListener("click", () => {
    productRow.remove();
  });

  productsContainer.appendChild(productRow);
}

document.getElementById("addProductBtn").addEventListener("click", () => {
  addProductRow();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const productRows = document.querySelectorAll(".product-row");

  const products = [];

  productRows.forEach((row) => {
    const productDescription =
      row.querySelector(".productDescription").value;

    const quantity = Number(row.querySelector(".quantity").value);

    const price = Number(row.querySelector(".price").value);

    products.push({
      productDescription,
      quantity,
      price,
    });
  });

  const data = {
    invoiceNo: document.getElementById("invoiceNo").value,
    customerName: document.getElementById("customerName").value,
    customerAddress: document.getElementById("customerAddress").value,
    customerGST: document.getElementById("customerGST").value,
    products,
  };

  const editId = form.getAttribute("data-edit-id");

  if (editId) {
    await fetch(`/api/invoices/${editId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    form.removeAttribute("data-edit-id");
  } else {
    await fetch("/api/invoices", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  }

  form.reset();
  productsContainer.innerHTML = "";
  addProductRow();

  loadInvoices();
});

async function loadInvoices() {
  const res = await fetch("/api/invoices");
  const invoices = await res.json();

  invoiceList.innerHTML = "";

  invoices.forEach((invoice) => {
    invoiceList.innerHTML += `
      <div class="invoice-card">
        <h3>${invoice.invoiceNo}</h3>
        <p><strong>Name:</strong> ${invoice.customerName}</p>
        <p><strong>Total Products:</strong> ${invoice.products.length}</p>
        <p><strong>Total:</strong> Rs. ${invoice.grandTotal}</p>

        <button onclick="downloadPDF('${invoice._id}')">Download PDF</button>
        <button onclick="editInvoice('${invoice._id}')">Edit</button>
        <button onclick="deleteInvoice('${invoice._id}')">Delete</button>
      </div>
    `;
  });
}

function downloadPDF(id) {
  window.open(`/api/invoices/${id}/pdf`, "_blank");
}

async function editInvoice(id) {
  const res = await fetch(`/api/invoices/${id}`);
  const invoice = await res.json();

  document.getElementById("invoiceNo").value = invoice.invoiceNo || "";
  document.getElementById("customerName").value = invoice.customerName || "";
  document.getElementById("customerAddress").value =
    invoice.customerAddress || "";
  document.getElementById("customerGST").value = invoice.customerGST || "";

  productsContainer.innerHTML = "";

  invoice.products.forEach((product) => {
    addProductRow(product);
  });

  form.setAttribute("data-edit-id", id);

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

async function deleteInvoice(id) {
  await fetch(`/api/invoices/${id}`, {
    method: "DELETE",
  });

  loadInvoices();
}

addProductRow();
loadInvoices();