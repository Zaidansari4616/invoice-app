const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const PDFDocument = require("pdfkit");

const Invoice = require("./models/Invoice");

require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

app.post("/api/invoices", async (req, res) => {
  try {
    const {
      invoiceNo,
      customerName,
      customerAddress,
      customerGST,
      products,
    } = req.body;

    const total = products.reduce((sum, item) => {
      return sum + item.quantity * item.price;
    }, 0);

    const cgst = total * 0.09;
    const sgst = total * 0.09;
    const grandTotal = total + cgst + sgst;

    const invoiceCount = await Invoice.countDocuments();

    const finalInvoiceNo =
      invoiceNo && invoiceNo.trim() !== ""
        ? invoiceNo
        : `INV-${invoiceCount + 1}`;

    const invoice = new Invoice({
      invoiceNo: finalInvoiceNo,
      date: new Date().toLocaleDateString(),
      customerName,
      customerAddress,
      customerGST,
      products,
      total,
      cgst,
      sgst,
      grandTotal,
    });

    await invoice.save();
    res.json(invoice);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/invoices", async (req, res) => {
  const invoices = await Invoice.find().sort({ createdAt: -1 });
  res.json(invoices);
});

app.get("/api/invoices/:id", async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  res.json(invoice);
});

app.put("/api/invoices/:id", async (req, res) => {
  const {
    invoiceNo,
    customerName,
    customerAddress,
    customerGST,
    products,
  } = req.body;

  const total = products.reduce((sum, item) => {
    return sum + item.quantity * item.price;
  }, 0);

  const cgst = total * 0.09;
  const sgst = total * 0.09;
  const grandTotal = total + cgst + sgst;

  const updatedInvoice = await Invoice.findByIdAndUpdate(
    req.params.id,
    {
      invoiceNo,
      customerName,
      customerAddress,
      customerGST,
      products,
      total,
      cgst,
      sgst,
      grandTotal,
    },
    { new: true }
  );

  res.json(updatedInvoice);
});

app.delete("/api/invoices/:id", async (req, res) => {
  await Invoice.findByIdAndDelete(req.params.id);
  res.json({ message: "Invoice Deleted" });
});

app.get("/api/invoices/:id/pdf", async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);

  const doc = new PDFDocument({
    size: "A4",
    margin: 20,
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=${invoice.invoiceNo}.pdf`
  );

  doc.pipe(res);

  doc.rect(20, 20, 555, 780).stroke();

  doc.fontSize(22).font("Helvetica-Bold");
  doc.text("ANSARI FURNITURE AND SOFA", 20, 30, {
    width: 555,
    align: "center",
  });

  doc.fontSize(8).font("Helvetica");
  doc.text(
    "GROUND FLOOR SHOP NO.04 KRISHNA KUNJ BUILDING, IMRAN NAGAR, VAISHALI ROAD, VAPI-396191",
    20,
    60,
    {
      width: 555,
      align: "center",
    }
  );

  doc.text("PHONE: 9377015228, 6352899318", 20, 75, {
    width: 555,
    align: "center",
  });

  doc.fillColor("red");
  doc.text("GST NO 24BWPAB262FT1ZJ", 20, 90, {
    width: 555,
    align: "center",
  });

  doc.fillColor("black");

  doc.rect(20, 115, 280, 90).stroke();
  doc.rect(300, 115, 275, 90).stroke();

  doc.fontSize(10).font("Helvetica-Bold");
  doc.text("TO,", 30, 125);

  doc.fontSize(9).font("Helvetica");
  doc.text(invoice.customerName.toUpperCase(), 30, 140);

  doc.text(invoice.customerAddress.toUpperCase(), 30, 155, {
    width: 240,
  });

  doc.text(`GST : ${invoice.customerGST}`, 30, 185);

  doc.fontSize(18).font("Helvetica-Bold");
  doc.text("INVOICE", 390, 125);

  doc.fontSize(9).font("Helvetica-Bold");
  doc.text(`INVOICE NO : ${invoice.invoiceNo}`, 320, 150);
  doc.text(`DATE : ${invoice.date}`, 320, 165);
  doc.text("CHALLAN NO :", 320, 180);
  doc.text("P.O NO :", 320, 195);

  const tableTop = 230;

  doc.rect(20, tableTop, 555, 25).stroke();

  doc.moveTo(60, tableTop).lineTo(60, 500).stroke();
  doc.moveTo(320, tableTop).lineTo(320, 500).stroke();
  doc.moveTo(400, tableTop).lineTo(400, 500).stroke();
  doc.moveTo(490, tableTop).lineTo(490, 500).stroke();

  doc.fontSize(9).font("Helvetica-Bold");
  doc.text("NO.", 30, tableTop + 8);
  doc.text("DESCRIPTION", 120, tableTop + 8);
  doc.text("QUANTITY", 335, tableTop + 8);
  doc.text("PRICE", 420, tableTop + 8);
  doc.text("AMOUNT", 500, tableTop + 8);

  const rowTop = tableTop + 25;

  doc.rect(20, rowTop, 555, 245).stroke();

  doc.moveTo(60, rowTop).lineTo(60, 500).stroke();
  doc.moveTo(320, rowTop).lineTo(320, 500).stroke();
  doc.moveTo(400, rowTop).lineTo(400, 500).stroke();
  doc.moveTo(490, rowTop).lineTo(490, 500).stroke();

  doc.fontSize(9).font("Helvetica");

  let currentY = rowTop + 10;

  invoice.products.forEach((item, index) => {
    const amount = item.quantity * item.price;

    doc.text((index + 1).toString(), 35, currentY);

    doc.text(item.productDescription.toUpperCase(), 70, currentY, {
      width: 230,
      align: "left",
    });

    doc.text(item.quantity.toString(), 330, currentY, {
      width: 50,
      align: "center",
    });

    doc.text(`Rs. ${item.price}`, 405, currentY, {
      width: 70,
      align: "center",
    });

    doc.text(`Rs. ${amount}`, 490, currentY, {
      width: 70,
      align: "center",
    });

    currentY += 25;
  });

  doc.rect(340, 500, 235, 125).stroke();
  doc.moveTo(500, 500).lineTo(500, 625).stroke();

  doc.font("Helvetica");
  doc.text("TOTAL", 360, 515);
  doc.text(`Rs. ${invoice.total.toFixed(0)}`, 470, 515, {
    width: 90,
    align: "right",
  });

  doc.text("TRANSPORT CHARGE", 360, 540);
  doc.text("", 470, 540, {
    width: 90,
    align: "right",
  });

  doc.text("CGST 9%", 360, 565);
  doc.text(`Rs. ${invoice.cgst.toFixed(0)}`, 470, 565, {
    width: 90,
    align: "right",
  });

  doc.text("SGST 9%", 360, 590);
  doc.text(`Rs. ${invoice.sgst.toFixed(0)}`, 470, 590, {
    width: 90,
    align: "right",
  });

  doc.font("Helvetica-Bold");
  doc.fillColor("red");
  doc.text("GRAND TOTAL", 360, 615);

  doc.text(`Rs. ${invoice.grandTotal.toFixed(0)}`, 460, 615, {
    width: 100,
    align: "right",
  });

  doc.fillColor("black");

  doc.rect(20, 625, 555, 45).stroke();

  doc.font("Helvetica-Bold").fontSize(10);
  doc.text("RUPEES IN WORDS :", 30, 638);

  doc.rect(20, 670, 555, 75).stroke();
  doc.moveTo(300, 670).lineTo(300, 745).stroke();

  doc.font("Helvetica-Bold").fontSize(10);
  doc.text("BANK DETAILS", 100, 680);

  doc.font("Helvetica").fontSize(9);
  doc.text("BANK NAME", 30, 700);
  doc.text(": DCB BANK", 120, 700);

  doc.text("ACCOUNT NO", 30, 715);
  doc.text(": 03422900004817", 120, 715);

  doc.text("IFSC CODE", 30, 730);
  doc.text(": DCBL0000035", 120, 730);

  doc.rect(20, 745, 280, 55).stroke();

  doc.moveTo(300, 745).lineTo(575, 745).stroke();
  doc.moveTo(575, 745).lineTo(575, 800).stroke();
  doc.moveTo(300, 800).lineTo(575, 800).stroke();

  doc.font("Helvetica-Bold").fontSize(9);
  doc.text("TERMS & CONDITION", 70, 755);

  doc.font("Helvetica").fontSize(7);

  doc.text(
    "1. A minimum of 50% Advance payment is required to confirm the order.",
    30,
    770
  );

  doc.text(
    "2. All payment must be made before delivery.",
    30,
    782
  );

  doc.text(
    "3. Damage must be reported within 2 days otherwise no claim will be entertained.",
    30,
    793
  );

  doc.font("Helvetica-Bold").fontSize(9);
  doc.text("AUTHORISED SIGNATURE", 350, 780);

  doc.end();
});

app.listen(3000, () => {
  console.log("Server Running on Port 3000");
});