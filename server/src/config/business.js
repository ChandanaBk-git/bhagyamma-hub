// Seller (issuer) details printed on every GST tax invoice.
// Override any value from environment variables if the business details change.
module.exports = {
  name: process.env.BUSINESS_NAME || "BHAGYAMMA ENTERPRISES",
  shortName: process.env.BUSINESS_SHORT_NAME || "Bhagyamma Enterprises",
  gstin: process.env.BUSINESS_GSTIN || "29AGDPA4857C1ZN",
  address:
    process.env.BUSINESS_ADDRESS ||
    "Ward No. 22, Near Veeranjaneya Temple, Gadag Betageri, Gadag District, Karnataka - 582101",
  email: process.env.BUSINESS_EMAIL || "bhagyammaenterprises123@gmail.com",
  mobile: process.env.BUSINESS_MOBILE || "+91 90191 74672",
  stateCode: process.env.BUSINESS_STATE_CODE || "29", // Karnataka
  bank: {
    name: process.env.BUSINESS_BANK_NAME || "HDFC Bank, Gadag Branch",
    accountNumber: process.env.BUSINESS_BANK_ACCOUNT || "50200119460118",
    ifsc: process.env.BUSINESS_BANK_IFSC || "HDFC0001762",
  },
  terms: [
    "Goods once sold cannot be taken back or exchanged.",
    "No claim for shortage will be entertained after the",
    "goods leave our premises.",
  ],
};
