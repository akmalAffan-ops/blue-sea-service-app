console.log("Blue Sea Service Invoice Maker Started");

// ELEMENTS
const itemsContainer = document.getElementById("itemsContainer");
const addItemBtn = document.getElementById("addItem");
const calculateBtn = document.getElementById("calculateBtn");
const saveInvoiceBtn = document.getElementById("saveInvoice");
const printInvoiceBtn = document.getElementById("printInvoice");
const invoiceHistory = document.getElementById("invoiceHistory");

const STORAGE_KEY = "blueSeaInvoices";

// BASIC FUNCTIONS
function money(value) {
    return Number(value || 0).toFixed(2);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getInvoices() {
    try {
        const data = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Storage reading error:", error);
        return [];
    }
}

// ADD ITEM
addItemBtn.addEventListener("click", function () {
    const row = document.createElement("div");
    row.className = "item-row";

    row.innerHTML = `
        <label>Item Description</label>
        <input type="text" class="item-name" placeholder="Enter item">

        <label>Quantity</label>
        <input type="number" class="item-qty" value="1" min="0" step="any">

        <label>Unit</label>
        <input type="text" class="item-unit" placeholder="Nos / Mtr / Job">

        <label>Rate (₹)</label>
        <input type="number" class="item-rate" placeholder="Enter rate" min="0" step="0.01">

        <button type="button" class="remove-item">Remove Item</button>
    `;

    itemsContainer.appendChild(row);
});

// REMOVE ITEM
itemsContainer.addEventListener("click", function (event) {
    if (event.target.classList.contains("remove-item")) {
        const rows = itemsContainer.querySelectorAll(".item-row");

        if (rows.length > 1) {
            event.target.closest(".item-row").remove();
            calculateInvoice();
        } else {
            alert("At least one item is required.");
        }
    }
});

// NUMBER TO WORDS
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
        "Fifty", "Sixty", "Seventy",
        "Eighty", "Ninety"
    ];

    function convert(n) {
        if (n < 20) return ones[n];

        if (n < 100) {
            return tens[Math.floor(n / 10)] +
                (n % 10 ? " " + ones[n % 10] : "");
        }

        if (n < 1000) {
            return ones[Math.floor(n / 100)] +
                " Hundred" +
                (n % 100 ? " " + convert(n % 100) : "");
        }

        return "";
    }

    number = Math.floor(Math.abs(Number(number) || 0));

    if (number === 0) return "Zero";

    const parts = [];

    const crore = Math.floor(number / 10000000);
    number %= 10000000;

    const lakh = Math.floor(number / 100000);
    number %= 100000;

    const thousand = Math.floor(number / 1000);
    number %= 1000;

    if (crore) parts.push(convert(crore) + " Crore");
    if (lakh) parts.push(convert(lakh) + " Lakh");
    if (thousand) parts.push(convert(thousand) + " Thousand");
    if (number) parts.push(convert(number));

    return parts.join(" ");
}

// CALCULATE INVOICE
function calculateInvoice() {
    let subtotal = 0;

    document.querySelectorAll(".item-row").forEach(row => {
        const qty = Math.max(
            0,
            Number(row.querySelector(".item-qty").value) || 0
        );

        const rate = Math.max(
            0,
            Number(row.querySelector(".item-rate").value) || 0
        );

        subtotal += qty * rate;
    });

    const gstType = document.getElementById("gstType").value;

    const gstRate = Math.max(
        0,
        Number(document.getElementById("gstRate").value) || 0
    );

    const roundOff = Number(
        document.getElementById("roundOff").value
    ) || 0;

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const tax = subtotal * gstRate / 100;

    if (gstType === "CGST_SGST") {
        cgst = tax / 2;
        sgst = tax / 2;
    }

    if (gstType === "IGST") {
        igst = tax;
    }

    const beforeRound = subtotal + cgst + sgst + igst;
    const grandTotal = Math.round(beforeRound + roundOff);

    document.getElementById("subtotal").textContent = money(subtotal);
    document.getElementById("cgst").textContent = money(cgst);
    document.getElementById("sgst").textContent = money(sgst);
    document.getElementById("igst").textContent = money(igst);
    document.getElementById("grandTotal").textContent = money(grandTotal);

    document.getElementById("amountWords").textContent =
        "Amount in words: " +
        numberToWords(grandTotal) +
        " Rupees Only";

    return {
        subtotal: money(subtotal),
        cgst: money(cgst),
        sgst: money(sgst),
        igst: money(igst),
        grandTotal: money(grandTotal)
    };
}
// =====================================
// COLLECT INVOICE DATA
// =====================================

function getInvoiceData() {
    const totals = calculateInvoice();
    const items = [];

    document.querySelectorAll(".item-row").forEach(row => {
        items.push({
            name: row.querySelector(".item-name").value,
            quantity: row.querySelector(".item-qty").value,
            unit: row.querySelector(".item-unit").value,
            rate: row.querySelector(".item-rate").value
        });
    });

    return {
        invoiceNumber: document.getElementById("invoiceNumber").value.trim(),
        invoiceDate: document.getElementById("invoiceDate").value,
        serviceCategory: document.getElementById("serviceCategory").value,
        businessName: document.getElementById("businessName").value,
        businessAddress: document.getElementById("businessAddress").value,
        businessPhone: document.getElementById("businessPhone").value,
        businessGSTIN: document.getElementById("businessGSTIN").value,
        customerName: document.getElementById("customerName").value,
        customerAddress: document.getElementById("customerAddress").value,
        customerPhone: document.getElementById("customerPhone").value,
        customerGSTIN: document.getElementById("customerGSTIN").value,
        items: items,
        gstType: document.getElementById("gstType").value,
        gstRate: document.getElementById("gstRate").value,
        roundOff: document.getElementById("roundOff").value,
        paymentTerms: document.getElementById("paymentTerms").value,
        signatory: document.getElementById("signatory").value,
        ...totals,
        savedAt: new Date().toISOString()
    };
}

// =====================================
// SAVE INVOICE
// =====================================

saveInvoiceBtn.addEventListener("click", function () {
    const invoice = getInvoiceData();

    if (!invoice.invoiceNumber || !invoice.customerName.trim()) {
        alert("Please enter Invoice Number and Customer Name.");
        return;
    }

    const invoices = getInvoices();

    const existingIndex = invoices.findIndex(item =>
        item.invoiceNumber === invoice.invoiceNumber
    );

    if (existingIndex !== -1) {
        if (!confirm("Invoice already exists. Update this invoice?")) {
            return;
        }
        invoices[existingIndex] = invoice;
    } else {
        invoices.push(invoice);
    }

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));
        alert("Invoice saved successfully!");
        displayInvoiceHistory();
    } catch (error) {
        console.error(error);
        alert("Unable to save invoice.");
    }
});

// =====================================
// DISPLAY INVOICE HISTORY
// =====================================

function displayInvoiceHistory() {
    const invoices = getInvoices();
    invoiceHistory.innerHTML = "";

    if (invoices.length === 0) {
        invoiceHistory.innerHTML = "<p>No saved invoices yet.</p>";
        return;
    }

    invoices.slice().reverse().forEach(invoice => {
        const card = document.createElement("div");
        card.className = "history-card";

        const heading = document.createElement("h3");
        heading.textContent = "Invoice: " + (invoice.invoiceNumber || "-");

        const customer = document.createElement("p");
        customer.textContent = "Customer: " + (invoice.customerName || "-");

        const date = document.createElement("p");
        date.textContent = "Date: " + (invoice.invoiceDate || "-");

        const total = document.createElement("p");
        total.textContent = "Grand Total: ₹" + money(invoice.grandTotal);

        const viewBtn = document.createElement("button");
        viewBtn.type = "button";
        viewBtn.textContent = "View Details";

        viewBtn.addEventListener("click", function () {
            const details = [
                "Invoice: " + (invoice.invoiceNumber || "-"),
                "Customer: " + (invoice.customerName || "-"),
                "Date: " + (invoice.invoiceDate || "-"),
                "Total: ₹" + money(invoice.grandTotal),
                "",
                "Items:"
            ];

            (invoice.items || []).forEach(item => {
                const quantity = item.quantity ?? item.qty ?? "-";

                details.push(
                    (item.name || "Item") +
                    " | Qty: " + quantity +
                    " | Unit: " + (item.unit || "-") +
                    " | Rate: ₹" + money(item.rate)
                );
            });

            alert(details.join("\n"));
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete Invoice";

        deleteBtn.addEventListener("click", function () {
            if (!confirm("Delete invoice " + invoice.invoiceNumber + "?")) {
                return;
            }

            const updated = getInvoices().filter(item =>
                item.invoiceNumber !== invoice.invoiceNumber
            );

            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
                displayInvoiceHistory();
            } catch (error) {
                alert("Unable to delete invoice.");
                console.error(error);
            }
        });

        card.append(
            heading,
            customer,
            date,
            total,
            viewBtn,
            deleteBtn
        );

        invoiceHistory.appendChild(card);
    });
}
// =====================================
// GENERATE PDF / PRINT INVOICE
// =====================================

printInvoiceBtn.addEventListener("click", function () {
    const invoice = getInvoiceData();

    if (!invoice.invoiceNumber || !invoice.customerName.trim()) {
        alert("Enter Invoice Number and Customer Name first.");
        return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups for this app.");
        return;
    }

    const itemsHTML = invoice.items.map(item => {
        const qty = Number(item.quantity ?? item.qty ?? 0);
        const rate = Number(item.rate || 0);
        const amount = qty * rate;

        return `
            <tr>
                <td>${escapeHTML(item.name)}</td>
                <td>${qty}</td>
                <td>${escapeHTML(item.unit)}</td>
                <td>₹${money(rate)}</td>
                <td>₹${money(amount)}</td>
            </tr>
        `;
    }).join("");

    const subtotal = Number(invoice.subtotal || 0);
    const cgst = Number(invoice.cgst || 0);
    const sgst = Number(invoice.sgst || 0);
    const igst = Number(invoice.igst || 0);
    const total = Number(invoice.grandTotal || 0);

    const qrImageUrl =
    "https://akmalaffan-ops.github.io/blue-sea-service-app/gpay-qr%20(1).webp";

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Blue Sea Service Invoice</title>

            <style>
                * { box-sizing: border-box; }

                body {
                    font-family: Arial, sans-serif;
                    color: #222;
                    padding: 25px;
                    font-size: 13px;
                }

                .header {
                    background: #0b1f3a;
                    color: white;
                    padding: 25px;
                    text-align: center;
                }

                .header h1 {
                    margin: 0;
                    letter-spacing: 2px;
                    font-size: 25px;
                }

                .subtitle { margin-top: 8px; }

                .invoice-title {
                    text-align: center;
                    margin-top: 25px;
                    color: #0b1f3a;
                    font-size: 22px;
                }

                .details {
                    display: flex;
                    justify-content: space-between;
                    gap: 20px;
                    margin: 25px 0;
                }

                .details > div { width: 50%; }
                .section { margin-bottom: 22px; }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 15px;
                }

                th {
                    background: #0b1f3a;
                    color: white;
                }

                th, td {
                    border: 1px solid #ccc;
                    padding: 10px;
                    text-align: left;
                }

                .totals {
                    margin-left: auto;
                    width: 280px;
                    margin-top: 20px;
                }

                .totals p {
                    display: flex;
                    justify-content: space-between;
                }

                .grand {
                    font-size: 18px;
                    font-weight: bold;
                    color: #0b1f3a;
                    border-top: 2px solid #0b1f3a;
                    padding-top: 12px;
                }

                .amount-words {
                    border: 1px solid #ccc;
                    padding: 12px;
                    margin-top: 25px;
                }

                .payment-qr {
                    margin-top: 25px;
                    text-align: left;
                    page-break-inside: avoid;
                }

                .payment-qr img {
                    width: 150px;
                    height: 150px;
                    object-fit: contain;
                    border: 1px solid #ddd;
                    padding: 6px;
                }

                .footer {
                    margin-top: 60px;
                    text-align: right;
                }

                @page {
                    size: A4;
                    margin: 15mm;
                }

                @media print {
                    body { padding: 0; }

                    .header, th {
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }
                }
            </style>
        </head>

        <body>
            <div class="header">
                <h1>${escapeHTML(invoice.businessName)}</h1>
                <p class="subtitle">HVAC & Security Solutions</p>
            </div>

            <h2 class="invoice-title">TAX INVOICE</h2>

            <div class="details">
                <div>
                    <h3>Business Details</h3>
                    <p>${escapeHTML(invoice.businessAddress)}</p>
                    <p>Phone: ${escapeHTML(invoice.businessPhone)}</p>
                    <p>GSTIN: ${escapeHTML(invoice.businessGSTIN)}</p>
                </div>

                <div>
                    <h3>Invoice Details</h3>
                    <p>Invoice No: ${escapeHTML(invoice.invoiceNumber)}</p>
                    <p>Date: ${escapeHTML(invoice.invoiceDate)}</p>
                    <p>Service: ${escapeHTML(invoice.serviceCategory)}</p>
                </div>
            </div>

            <div class="section">
                <h3>Bill To</h3>
                <p><b>${escapeHTML(invoice.customerName)}</b></p>
                <p>${escapeHTML(invoice.customerAddress)}</p>
                <p>Phone: ${escapeHTML(invoice.customerPhone)}</p>
                <p>GSTIN: ${escapeHTML(invoice.customerGSTIN)}</p>
            </div>

            <h3>Service / Material Details</h3>

            <table>
                <thead>
                    <tr>
                        <th>Description</th>
                        <th>Qty</th>
                        <th>Unit</th>
                        <th>Rate</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>${itemsHTML}</tbody>
            </table>

            <div class="totals">
                <p><span>Subtotal:</span><span>₹${money(subtotal)}</span></p>
                <p><span>CGST:</span><span>₹${money(cgst)}</span></p>
                <p><span>SGST:</span><span>₹${money(sgst)}</span></p>
                <p><span>IGST:</span><span>₹${money(igst)}</span></p>
                <p><span>Round Off:</span><span>₹${money(invoice.roundOff)}</span></p>
                <p class="grand">
                    <span>Grand Total:</span>
                    <span>₹${money(total)}</span>
                </p>
            </div>

            <div class="amount-words">
                <b>Amount in Words:</b>
                <p>${escapeHTML(numberToWords(total))} Rupees Only</p>
            </div>

            <div class="section">
                <h3>Payment Terms</h3>
                <p>${escapeHTML(invoice.paymentTerms)}</p>
            </div>

            <div class="payment-qr">
                <h3>Pay with Google Pay</h3>
                <p>Scan this QR code to make a payment.</p>
                <img id="paymentQr"
                     src="${qrImageUrl}"
                     alt="Google Pay QR Code">
            </div>

            <div class="footer">
                <p>For ${escapeHTML(invoice.businessName)}</p>
                <br><br>
                <p>Authorized Signatory</p>
                <p>${escapeHTML(invoice.signatory)}</p>
            </div>
        </body>
        </html>
    `);

    printWindow.document.close();

    const qrImage = printWindow.document.getElementById("paymentQr");
const startPrint = function () {
    printWindow.focus();

    setTimeout(function () {
        printWindow.print();
    }, 1000);
};

    if (qrImage) {
        if (qrImage.complete && qrImage.naturalWidth > 0) {
            startPrint();
        } else {
            qrImage.addEventListener("load", startPrint, { once: true });

            qrImage.addEventListener("error", function () {
                alert("QR image could not load. Check that gpay-qr (1).webp is in the app folder.");
                startPrint();
            }, { once: true });
        }
    } else {
        startPrint();
    }
});
// =====================================
// WHATSAPP SHARE INVOICE SUMMARY
// =====================================

const shareInvoiceBtn = document.getElementById("shareInvoice");

if (shareInvoiceBtn) {
    shareInvoiceBtn.addEventListener("click", function () {
        const invoice = getInvoiceData();

        if (!invoice.invoiceNumber || !invoice.customerName.trim()) {
            alert("Enter Invoice Number and Customer Name first.");
            return;
        }

        const message = [
            "BLUE SEA SERVICE",
            "HVAC & Security Solutions",
            "",
            "Invoice Summary",
            "Invoice No: " + (invoice.invoiceNumber || "-"),
            "Date: " + (invoice.invoiceDate || "-"),
            "Customer: " + (invoice.customerName || "-"),
            "Service: " + (invoice.serviceCategory || "-"),
            "Grand Total: ₹" + money(invoice.grandTotal),
            "",
            "Thank you for choosing Blue Sea Service."
        ].join("\n");

        const whatsappURL =
            "https://wa.me/?text=" + encodeURIComponent(message);

        window.open(whatsappURL, "_blank", "noopener,noreferrer");
    });
}

// =====================================
// AUTOMATIC CALCULATION
// =====================================

document.addEventListener("input", function (event) {
    if (
        event.target.matches(
            ".item-qty, .item-rate, #gstRate, #roundOff"
        )
    ) {
        calculateInvoice();
    }
});

document.getElementById("gstType")
    .addEventListener("change", calculateInvoice);

calculateBtn.addEventListener("click", calculateInvoice);

// =====================================
// INITIAL LOAD
// =====================================

calculateInvoice();
displayInvoiceHistory();

console.log("Blue Sea Service Invoice Maker Loaded Successfully.");