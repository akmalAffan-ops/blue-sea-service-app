
console.log("Blue Sea Service Invoice Maker Started");

// =====================================
// ELEMENTS
// =====================================

const itemsContainer = document.getElementById("itemsContainer");
const addItemBtn = document.getElementById("addItem");
const calculateBtn = document.getElementById("calculateBtn");
const saveInvoiceBtn = document.getElementById("saveInvoice");
const printInvoiceBtn = document.getElementById("printInvoice");
const shareInvoiceBtn = document.getElementById("shareInvoice");
const invoiceHistory = document.getElementById("invoiceHistory");

const STORAGE_KEY = "blueSeaInvoices";

// =====================================
// HELPER FUNCTIONS
// =====================================

function money(value) {
    return Number(value || 0).toFixed(2);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getInvoices() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

// =====================================
// ADD INVOICE ITEM
// =====================================

addItemBtn.addEventListener("click", function () {
    const itemRow = document.createElement("div");

    itemRow.className = "item-row";

    itemRow.innerHTML = `
        <input class="item-name"
            placeholder="Item / Service Description">

        <input class="item-qty"
            type="number" min="0" step="any"
            placeholder="Qty">

        <input class="item-unit"
            placeholder="Unit">

        <input class="item-rate"
            type="number" min="0" step="any"
            placeholder="Rate">

        <button type="button" class="remove-item">
            Remove
        </button>
    `;

    itemsContainer.appendChild(itemRow);
});

// =====================================
// REMOVE INVOICE ITEM
// =====================================

itemsContainer.addEventListener("click", function (event) {
    if (event.target.classList.contains("remove-item")) {
        if (itemsContainer.querySelectorAll(".item-row").length > 1) {
            event.target.closest(".item-row").remove();
            calculateInvoice();
        } else {
            alert("At least one item is required.");
        }
    }
});

// =====================================
// NUMBER TO WORDS
// =====================================

function numberToWords(number) {
    const ones = [
        "", "One", "Two", "Three", "Four",
        "Five", "Six", "Seven", "Eight", "Nine",
        "Ten", "Eleven", "Twelve", "Thirteen",
        "Fourteen", "Fifteen", "Sixteen",
        "Seventeen", "Eighteen", "Nineteen"
    ];

    const tens = [
        "", "", "Twenty", "Thirty", "Forty",
        "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    ];

    function convert(n) {
        if (n === 0) return "";

        if (n < 20) return ones[n];

        if (n < 100) {
            return tens[Math.floor(n / 10)] +
                (n % 10 ? " " + ones[n % 10] : "");
        }

        if (n < 1000) {
            return ones[Math.floor(n / 100)] +
                " Hundred " + convert(n % 100);
        }

        return "";
    }

    number = Math.floor(Math.abs(number));

    if (number === 0) return "Zero Rupees Only";

    let result = "";

    const crore = Math.floor(number / 10000000);
    number %= 10000000;

    const lakh = Math.floor(number / 100000);
    number %= 100000;

    const thousand = Math.floor(number / 1000);
    number %= 1000;

    if (crore) result += convert(crore) + " Crore ";
    if (lakh) result += convert(lakh) + " Lakh ";
    if (thousand) result += convert(thousand) + " Thousand ";
    if (number) result += convert(number);

    return result.trim() + " Rupees Only";
}

// =====================================
// GET INVOICE ITEMS
// =====================================

function getItems() {
    return [...itemsContainer.querySelectorAll(".item-row")]
        .map(row => ({
            name: row.querySelector(".item-name").value.trim(),
            quantity: Number(row.querySelector(".item-qty").value) || 0,
            unit: row.querySelector(".item-unit").value.trim(),
            rate: Number(row.querySelector(".item-rate").value) || 0
        }))
        .filter(item => item.name);
}

// =====================================
// CALCULATE INVOICE
// =====================================

function calculateInvoice() {
    const items = getItems();

    const subtotal = items.reduce((total, item) => {
        return total + item.quantity * item.rate;
    }, 0);

    const gstType = document.getElementById("gstType").value;
    const gstRate = Math.max(
        0,
        Number(document.getElementById("gstRate").value) || 0
    );

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (gstType === "CGST_SGST") {
        cgst = subtotal * gstRate / 200;
        sgst = subtotal * gstRate / 200;
    } else if (gstType === "IGST") {
        igst = subtotal * gstRate / 100;
    }

    const roundOff = Number(
        document.getElementById("roundOff").value
    ) || 0;

    const beforeRound = subtotal + cgst + sgst + igst;
    const grandTotal = Math.max(0, beforeRound + roundOff);

    document.getElementById("subtotal").textContent = money(subtotal);
    document.getElementById("cgst").textContent = money(cgst);
    document.getElementById("sgst").textContent = money(sgst);
    document.getElementById("igst").textContent = money(igst);
    document.getElementById("grandTotal").textContent = money(grandTotal);

    document.getElementById("amountWords").textContent =
        numberToWords(grandTotal);

    return {
        subtotal,
        cgst,
        sgst,
        igst,
        roundOff,
        grandTotal
    };
}

// =====================================
// GET COMPLETE INVOICE DATA
// =====================================

function getInvoiceData() {
    const totals = calculateInvoice();

    return {
        businessName: document.getElementById("businessName").value,
        businessAddress: document.getElementById("businessAddress").value,
        businessPhone: document.getElementById("businessPhone").value,
        businessGSTIN: document.getElementById("businessGSTIN").value,

        invoiceNumber: document.getElementById("invoiceNumber").value.trim(),
        invoiceDate: document.getElementById("invoiceDate").value,

        serviceCategory: document.getElementById("serviceCategory").value,

        customerName: document.getElementById("customerName").value.trim(),
        customerAddress: document.getElementById("customerAddress").value,
        customerPhone: document.getElementById("customerPhone").value,
        customerGSTIN: document.getElementById("customerGSTIN").value,

        gstType: document.getElementById("gstType").value,
        gstRate: Number(document.getElementById("gstRate").value) || 0,

        paymentTerms: document.getElementById("paymentTerms").value,
        signatory: document.getElementById("signatory").value,

        items: getItems(),
        ...totals
    };
}

// =====================================
// SAVE INVOICE
// =====================================

saveInvoiceBtn.addEventListener("click", function () {
    const invoice = getInvoiceData();

    if (!invoice.invoiceNumber || !invoice.customerName) {
        alert("Enter Invoice Number and Customer Name.");
        return;
    }

    if (!invoice.items.length) {
        alert("Enter at least one invoice item.");
        return;
    }

    let invoices = getInvoices();

    const existingIndex = invoices.findIndex(item =>
        item.invoiceNumber === invoice.invoiceNumber
    );

    if (existingIndex >= 0) {
        const confirmed = confirm(
            "This invoice number already exists. Update it?"
        );

        if (!confirmed) return;

        invoices[existingIndex] = invoice;
    } else {
        invoices.push(invoice);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));

    displayInvoiceHistory();

    alert("Invoice saved successfully!");
});

// =====================================
// DISPLAY INVOICE HISTORY
// =====================================

function displayInvoiceHistory() {
    const invoices = getInvoices();

    if (!invoices.length) {
        invoiceHistory.innerHTML = "<p>No saved invoices yet.</p>";
        return;
    }

    invoiceHistory.innerHTML = invoices.map((invoice, index) => `
        <div class="history-card">
            <h3>Invoice: ${escapeHTML(invoice.invoiceNumber)}</h3>
            <p>Customer: ${escapeHTML(invoice.customerName)}</p>
            <p>Date: ${escapeHTML(invoice.invoiceDate)}</p>
            <p>Total: ₹${money(invoice.grandTotal)}</p>

            <button type="button" data-view="${index}">
                View Details
            </button>

            <button type="button" data-delete="${index}">
                Delete
            </button>
        </div>
    `).join("");
}

invoiceHistory.addEventListener("click", function (event) {
    const viewIndex = event.target.dataset.view;
    const deleteIndex = event.target.dataset.delete;

    if (viewIndex !== undefined) {
        const invoice = getInvoices()[Number(viewIndex)];

        alert(
            "Invoice: " + invoice.invoiceNumber +
            "\nCustomer: " + invoice.customerName +
            "\nTotal: ₹" + money(invoice.grandTotal)
        );
    }

    if (deleteIndex !== undefined) {
        if (!confirm("Delete this invoice?")) return;

        const invoices = getInvoices();
        invoices.splice(Number(deleteIndex), 1);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));
        displayInvoiceHistory();
    }
});


 
// =====================================
// GENERATE PDF
// =====================================

printInvoiceBtn.addEventListener("click", function () {
    const invoice = getInvoiceData();

    if (!invoice.invoiceNumber || !invoice.customerName) {
        alert("Enter Invoice Number and Customer Name first.");
        return;
    }

    if (!invoice.items.length) {
        alert("Enter at least one invoice item.");
        return;
    }

    // Open the print window immediately after the button click
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Popup blocked. Please allow pop-ups for this website.");
        return;
    }

    const rows = invoice.items.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.quantity}</td>
            <td>${escapeHTML(item.unit)}</td>
            <td>₹${money(item.rate)}</td>
            <td>₹${money(item.quantity * item.rate)}</td>
        </tr>
    `).join("");

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Invoice ${escapeHTML(invoice.invoiceNumber)}</title>

        <style>
            body {
                font-family: Arial, sans-serif;
                padding: 25px;
                color: #172337;
            }

            header {
                background: #0b1f3a;
                color: white;
                padding: 20px;
                text-align: center;
            }

            h2 { color: #123e69; }

            table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
            }

            th, td {
                border: 1px solid #bbb;
                padding: 9px;
                text-align: left;
            }

            th { background: #e8eef5; }

            .total {
                text-align: right;
                margin-top: 20px;
            }

            .grand {
                font-size: 21px;
                font-weight: bold;
            }

            .footer {
                margin-top: 40px;
                text-align: right;
            }

            @media print {
                body { padding: 10px; }
                header {
                    print-color-adjust: exact;
                    -webkit-print-color-adjust: exact;
                }
            }
        </style>
    </head>

    <body>
        <header>
            <h1>${escapeHTML(invoice.businessName || "BLUE SEA SERVICE")}</h1>
            <p>HVAC &amp; Security Solutions</p>
        </header>

        <h2>TAX INVOICE</h2>

        <p><b>Address:</b> ${escapeHTML(invoice.businessAddress)}</p>
        <p><b>Phone:</b> ${escapeHTML(invoice.businessPhone)}</p>
        <p><b>GSTIN:</b> ${escapeHTML(invoice.businessGSTIN)}</p>

        <hr>

        <p><b>Invoice No:</b> ${escapeHTML(invoice.invoiceNumber)}</p>
        <p><b>Date:</b> ${escapeHTML(invoice.invoiceDate)}</p>
        <p><b>Service:</b> ${escapeHTML(invoice.serviceCategory)}</p>

        <h3>Customer Details</h3>

        <p><b>Name:</b> ${escapeHTML(invoice.customerName)}</p>
        <p><b>Address:</b> ${escapeHTML(invoice.customerAddress)}</p>
        <p><b>Phone:</b> ${escapeHTML(invoice.customerPhone)}</p>
        <p><b>GSTIN:</b> ${escapeHTML(invoice.customerGSTIN)}</p>

        <table>
            <thead>
                <tr>
                    <th>S.No</th>
                    <th>Description</th>
                    <th>Qty</th>
                    <th>Unit</th>
                    <th>Rate</th>
                    <th>Amount</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>

        <div class="total">
            <p>Subtotal: ₹${money(invoice.subtotal)}</p>
            <p>CGST: ₹${money(invoice.cgst)}</p>
            <p>SGST: ₹${money(invoice.sgst)}</p>
            <p>IGST: ₹${money(invoice.igst)}</p>
            <p>Round Off: ₹${money(invoice.roundOff)}</p>
            <p class="grand">Grand Total: ₹${money(invoice.grandTotal)}</p>
        </div>

        <p><b>Amount in Words:</b> ${numberToWords(invoice.grandTotal)}</p>
        <p><b>Payment Terms:</b> ${escapeHTML(invoice.paymentTerms)}</p>

        <div class="footer">
            <p>For Blue Sea Service</p>
            <br><br>
            <p>${escapeHTML(invoice.signatory)}</p>
            <p>Authorized Signatory</p>
        </div>
    </body>
    </html>`;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    printWindow.onload = function () {
        printWindow.focus();
        printWindow.print();
    };
});


// =====================================
// WHATSAPP SHARE
// =====================================

if (shareInvoiceBtn) {
    shareInvoiceBtn.addEventListener("click", function () {
        const invoice = getInvoiceData();

        if (!invoice.invoiceNumber || !invoice.customerName) {
            alert("Enter Invoice Number and Customer Name first.");
            return;
        }

        const message = [
            "BLUE SEA SERVICE",
            "HVAC & Security Solutions",
            "",
            "Invoice Summary",
            "Invoice No: " + invoice.invoiceNumber,
            "Date: " + invoice.invoiceDate,
            "Customer: " + invoice.customerName,
            "Service: " + invoice.serviceCategory,
            "Grand Total: ₹" + money(invoice.grandTotal),
            "",
            "Thank you for choosing Blue Sea Service."
        ].join("\n");

        const whatsappURL =
            "https://wa.me/?text=" + encodeURIComponent(message);

        window.open(whatsappURL, "_blank");
    });
}

// =====================================
// AUTOMATIC CALCULATION
// =====================================

document.addEventListener("input", function (event) {
    if (
        event.target.closest("#itemsContainer") ||
        event.target.id === "gstRate" ||
        event.target.id === "roundOff"
    ) {
        calculateInvoice();
    }
});

document.addEventListener("change", function (event) {
    if (
        event.target.id === "gstType" ||
        event.target.id === "gstRate"
    ) {
        calculateInvoice();
    }
});

calculateBtn.addEventListener("click", function () {
    calculateInvoice();
    alert("Invoice calculated successfully!");
});

// =====================================
// START APP
// =====================================

calculateInvoice();
displayInvoiceHistory();

console.log("Invoice calculation and saving features loaded.");
