const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNo: String,
    date: String,
    customerName: String,
    customerAddress: String,
    customerGST: String,
    products: [
  {
    productDescription: String,
    productCode: String,
    quantity: Number,
    price: Number,
    amount: Number,
  },
],
    total: Number,
    cgst: Number,
    sgst: Number,
    grandTotal: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Invoice", invoiceSchema);