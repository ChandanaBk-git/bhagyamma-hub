const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");
const business = require("../config/business");

// Authorised signature image printed above "Authorised Signatory".
// Put the image at  src/assets/signature.png  (or .jpg / .jpeg), or set BUSINESS_SIGNATURE_PATH.
// A PNG with a transparent background looks best. If no file is found the space stays blank.
const loadSignature = () => {
  const dir = path.join(__dirname, "..", "assets");
  const candidates = [
    process.env.BUSINESS_SIGNATURE_PATH,
    path.join(dir, "signature.png"),
    path.join(dir, "signature.jpg"),
    path.join(dir, "signature.jpeg"),
  ].filter(Boolean);

  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) return fs.readFileSync(file);
    } catch (err) {
      console.error("Could not read signature image:", err.message);
    }
  }
  return null;
};

/*
 * GST TAX INVOICE (Bhagyamma Enterprises) – A4 portrait.
 *
 * The layout reproduces the printed invoice template. All coordinates below are in
 * "template pixels" (the template is 1654 x 2339 px) and are converted to PDF points
 * with K, so the geometry can be compared 1:1 with the template image.
 */

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const K = PAGE_W / 1654;
const p = (v) => v * K;

const FONT = { regular: "Helvetica", bold: "Helvetica-Bold", italic: "Helvetica-Oblique" };

// Item table geometry (template px)
const TABLE = {
  left: 76,
  right: 1554,
  headTop: 658,
  bodyTop: 718,
  bodyBottom: 1624,
  cols: [76, 171, 841, 994, 1156, 1554], // S.N | Particulars | Qty | Rate | Amount
};
const TOTALS_ROW_Y = [1624, 1696, 1767, 1838, 1910, 1981];

// ---------------------------------------------------------------- formatting helpers

const money = (v) =>
  Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const rateLabel = (v) => String(Number(Number(v || 0).toFixed(2)));

// Helvetica (built-in PDF font) can only print Latin-1 characters.
const clean = (v) =>
  String(v ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const IST = "Asia/Kolkata";

const formatDate = (value) => {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { timeZone: IST, day: "2-digit", month: "2-digit", year: "numeric" });
};

const formatTime = (value) => {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  return d
    .toLocaleTimeString("en-IN", { timeZone: IST, hour: "2-digit", minute: "2-digit", hour12: true })
    .toUpperCase();
};

const amountInWords = (value) => {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const underThousand = (num) => {
    let out = "";
    if (num >= 100) {
      out += `${ones[Math.floor(num / 100)]} Hundred `;
      num %= 100;
    }
    if (num >= 20) {
      out += `${tens[Math.floor(num / 10)]} `;
      num %= 10;
    }
    if (num > 0) out += `${ones[num]} `;
    return out.trim();
  };

  let n = Math.floor(Math.abs(Number(value) || 0));
  if (n === 0) return "Rupees Zero Only";

  const parts = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;

  if (crore) parts.push(`${underThousand(crore)} Crore`);
  if (lakh) parts.push(`${underThousand(lakh)} Lakh`);
  if (thousand) parts.push(`${underThousand(thousand)} Thousand`);
  if (n) parts.push(underThousand(n));

  return `Rupees ${parts.join(" ")} Only`;
};

// ---------------------------------------------------------------- main generator

/**
 * @param {object} order   Order (plain object / lean doc). Uses subtotal, cgst/sgst rate+amount,
 *                         finalAmount, invoiceNumber, invoiceDate, placedAt, carrier, items[].
 * @param {object} buyer   { name, gstin, address, mobile }
 * @param {Array}  items   Optional fallback item list (OrderItem docs) when order.items is empty.
 * @returns {Promise<Buffer>}
 */
const createGstInvoicePdf = async (order, buyer = {}, items = []) => {
  const doc = new PDFDocument({ size: "A4", margin: 0, autoFirstPage: true, compress: true });

  const chunks = [];
  doc.on("data", (c) => chunks.push(c));
  const done = new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  // ------------------------------------------------------------ primitives
  const fontOf = (o = {}) => (o.bold ? FONT.bold : o.italic ? FONT.italic : FONT.regular);

  const widthOf = (str, size, o = {}) => {
    doc.font(fontOf(o)).fontSize(p(size));
    return doc.widthOfString(str) / K; // back to template px
  };

  /** Shrinks the font (down to 70%) and finally truncates so the text fits maxW (px). */
  const fit = (str, maxW, size, o = {}) => {
    let s = size;
    while (s > size * 0.7 && widthOf(str, s, o) > maxW) s -= 0.5;
    let out = str;
    while (out.length > 1 && widthOf(out, s, o) > maxW) out = out.slice(0, -1);
    if (out !== str) out = `${out.replace(/\s+$/, "")}...`;
    return { text: out, size: s };
  };

  /**
   * Draws one line of text. (x, yc) = anchor x and vertical centre of the line, in px.
   * align: left | center | right  – relative to x.
   */
  const text = (str, x, yc, o = {}) => {
    const size = o.size || 22;
    const s = String(str ?? "");
    if (!s) return;
    const w = widthOf(s, size, o);
    let left = x;
    if (o.align === "center") left = x - w / 2;
    if (o.align === "right") left = x - w;
    doc
      .font(fontOf(o))
      .fontSize(p(size))
      .fillColor(o.color || "#111111")
      .text(s, p(left), p(yc) - p(size) * 0.36, { lineBreak: false });
  };

  const fitText = (str, x, yc, maxW, o = {}) => {
    const f = fit(str, maxW, o.size || 22, o);
    text(f.text, x, yc, { ...o, size: f.size });
  };

  const wrap = (str, maxW, size, o = {}) => {
    const words = String(str || "").split(" ").filter(Boolean);
    const lines = [];
    let line = "";
    const push = () => {
      if (line) lines.push(line);
      line = "";
    };
    for (let word of words) {
      // hard-split words longer than the column
      while (widthOf(word, size, o) > maxW) {
        let cut = word.length - 1;
        while (cut > 1 && widthOf(word.slice(0, cut), size, o) > maxW) cut -= 1;
        push();
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      const attempt = line ? `${line} ${word}` : word;
      if (widthOf(attempt, size, o) <= maxW) line = attempt;
      else {
        push();
        line = word;
      }
    }
    push();
    return lines;
  };

  const stroke = (lw = 2.2, color = "#000000") => {
    doc.lineWidth(p(lw)).strokeColor(color).stroke();
  };
  const line = (x1, y1, x2, y2, lw = 2.2) => {
    doc.moveTo(p(x1), p(y1)).lineTo(p(x2), p(y2));
    stroke(lw);
  };
  const rect = (x1, y1, x2, y2, lw = 2.2) => {
    doc.rect(p(x1), p(y1), p(x2 - x1), p(y2 - y1));
    stroke(lw);
  };

  // ------------------------------------------------------------ static template
  const drawFrame = () => {
    // outer rounded border
    doc.roundedRect(p(62), p(17), p(1568 - 62), p(2246 - 17), p(26));
    stroke(3.6);

    text("TAX INVOICE", 815, 105, { size: 30, bold: true, align: "center" });
    text(`GSTIN: ${business.gstin}`, 1553, 108, { size: 21, bold: true, align: "right" });

    // black banner
    doc.rect(p(76), p(148), p(1554 - 76), p(320 - 148)).fill("#222222");
    const title = fit(business.name, 1360, 84, { bold: true });
    text(title.text, 815, 207, { size: title.size, bold: true, align: "center", color: "#FFFFFF" });
    fitText(business.address, 815, 260, 1400, { size: 17.5, align: "center", color: "#FFFFFF" });
    fitText(`Email: ${business.email}  |  Mobile: ${business.mobile}`, 815, 288, 1400, {
      size: 17.5, align: "center", color: "#FFFFFF",
    });

    // No. / Date
    text("No.", 88, 367, { size: 24, bold: true });
    line(171, 381, 489, 381);
    text("Date:", 1124, 367, { size: 24, bold: true });
    line(1230, 381, 1553, 381);

    // buyer box
    rect(76, 415, 1554, 658);
    line(900, 415, 900, 658);
    line(900, 492, 1554, 492);
    line(900, 574, 1554, 574);

    text("M/s.", 92, 454, { size: 24, bold: true });
    line(171, 466, 880, 466);
    line(171, 528, 880, 528);
    line(171, 597, 880, 597);

    text("GSTIN:", 921, 454, { size: 24, bold: true });
    line(1049, 466, 1536, 466);
    text("Carriers:", 921, 533, { size: 24, bold: true });
    line(1054, 545, 1536, 545);
    text("Time of sale:", 921, 619, { size: 24, bold: true });
    line(1124, 632, 1536, 632);

    // item table frame + headings
    rect(TABLE.left, TABLE.headTop, TABLE.right, TABLE.bodyBottom);
    line(TABLE.left, TABLE.bodyTop, TABLE.right, TABLE.bodyTop);
    TABLE.cols.slice(1, -1).forEach((x) => line(x, TABLE.headTop, x, TABLE.bodyBottom));
    const mid = (a, b) => (a + b) / 2;
    const c = TABLE.cols;
    text("S.N.", mid(c[0], c[1]), 690, { size: 24, bold: true, align: "center" });
    text("Particulars", mid(c[1], c[2]), 690, { size: 24, bold: true, align: "center" });
    text("Qty", mid(c[2], c[3]), 690, { size: 24, bold: true, align: "center" });
    text("Rate", mid(c[3], c[4]), 690, { size: 24, bold: true, align: "center" });
    text("Amount", mid(c[4], c[5]), 690, { size: 24, bold: true, align: "center" });

    // footer block (words / bank / totals)
    rect(76, 1624, 1555, 1981);
    line(965, 1624, 965, 1981);
    line(1274, 1624, 1274, 1981);
    TOTALS_ROW_Y.slice(1, -1).forEach((y) => line(965, y, 1555, y));

    text("Amount in words:", 85, 1658, { size: 19.5, bold: true });
    line(309, 1675, 935, 1675);
    line(85, 1744, 935, 1744);

    text("Bank Details", 92, 1795, { size: 23, bold: true });
    line(92, 1811, 303, 1811);
    text("Bank Name:", 92, 1841, { size: 19, bold: true });
    text(business.bank.name, 222, 1841, { size: 19 });
    text("Account Number:", 92, 1880, { size: 19, bold: true });
    text(business.bank.accountNumber, 282, 1880, { size: 19 });
    text("IFSC Code:", 92, 1916, { size: 19, bold: true });
    text(business.bank.ifsc, 211, 1916, { size: 19 });

    // signature / terms block
    rect(76, 2016, 1555, 2224);
    text(`For ${business.shortName}`, 1549, 2057, { size: 24, bold: true, align: "right" });
    business.terms.forEach((t, i) => text(t, 98, 2090 + i * 27.5, { size: 18, italic: true, color: "#222222" }));
    text("Authorised Signatory", 1549, 2185, { size: 18, align: "right" });
  };

  // ------------------------------------------------------------ data
  const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

  const sourceItems =
    Array.isArray(order.items) && order.items.length ? order.items : Array.isArray(items) ? items : [];

  const rows = sourceItems.map((it) => {
    const qty = num(it.quantity, 1);
    const rate = num(it.price ?? it.unitPrice);
    const total = it.total !== undefined && it.total !== null ? num(it.total) : Math.round(qty * rate * 100) / 100;
    const unit = clean(it.unit);
    return {
      name: clean(it.productName || (it.productId && it.productId.name) || "Item") || "Item",
      qty: unit ? `${qty} ${unit}` : String(qty),
      rate,
      total,
    };
  });

  const subtotal = order.subtotal !== undefined && order.subtotal !== null
    ? num(order.subtotal)
    : rows.reduce((s, r) => s + r.total, 0);
  const cgstRate = num(order.cgstRate);
  const sgstRate = num(order.sgstRate);
  const cgstAmount = num(order.cgstAmount, Math.round(subtotal * cgstRate) / 100);
  const sgstAmount = num(order.sgstAmount, Math.round(subtotal * sgstRate) / 100);
  const exact =
    order.finalAmount !== undefined && order.finalAmount !== null
      ? num(order.finalAmount)
      : subtotal + cgstAmount + sgstAmount;
  const grandTotal = Math.round(exact);
  const roundOff = Math.round((grandTotal - exact) * 100) / 100;

  // ------------------------------------------------------------ paginate rows
  const FONT_ROW = 28;
  const LINE_H = 35;
  const PART_W = TABLE.cols[2] - TABLE.cols[1] - 28;
  const rowLayouts = rows.map((r) => {
    const lines = wrap(r.name, PART_W, FONT_ROW);
    return { ...r, lines, h: Math.max(64, lines.length * LINE_H + 26) };
  });

  const pages = [[]];
  let used = 0;
  const capacity = TABLE.bodyBottom - TABLE.bodyTop - 10;
  rowLayouts.forEach((r) => {
    if (used + r.h > capacity && pages[pages.length - 1].length) {
      pages.push([]);
      used = 0;
    }
    pages[pages.length - 1].push(r);
    used += r.h;
  });

  // ------------------------------------------------------------ fill each page
  const buyerAddress = clean(buyer.address);
  const buyerLines = wrap(buyerAddress, 690, 26);
  const addr1 = buyerLines[0] || "";
  let addr2 = buyerLines.slice(1).join(" ");
  if (!addr2 && buyer.mobile) addr2 = `Mob: ${clean(buyer.mobile)}`;

  let serial = 0;
  pages.forEach((pageRows, pageIndex) => {
    if (pageIndex > 0) doc.addPage();
    const isLast = pageIndex === pages.length - 1;

    drawFrame();

    // header values
    fitText(clean(order.invoiceNumber), 178, 368, 305, { size: 32, bold: true });
    text(formatDate(order.invoiceDate || order.placedAt || order.createdAt), 1237, 368, { size: 28, bold: true });

    fitText(clean(buyer.name), 178, 450, 695, { size: 28, bold: true });
    fitText(addr1, 178, 512, 695, { size: 26 });
    fitText(addr2, 178, 581, 695, { size: 26 });
    fitText(clean(buyer.gstin).toUpperCase(), 1056, 450, 475, { size: 27, bold: true });
    fitText(clean(order.carrier), 1062, 529, 470, { size: 27 });
    text(formatTime(order.placedAt || order.createdAt), 1132, 616, { size: 27 });

    // item rows
    let y = TABLE.bodyTop;
    pageRows.forEach((r) => {
      serial += 1;
      const centre = y + r.h / 2;
      const firstLineY = y + (r.h - r.lines.length * LINE_H) / 2 + LINE_H / 2;
      text(String(serial), (TABLE.cols[0] + TABLE.cols[1]) / 2, centre, { size: FONT_ROW, align: "center" });
      r.lines.forEach((ln, i) => text(ln, TABLE.cols[1] + 14, firstLineY + i * LINE_H, { size: FONT_ROW }));
      text(r.qty, (TABLE.cols[2] + TABLE.cols[3]) / 2, centre, { size: FONT_ROW, align: "center" });
      text(money(r.rate), TABLE.cols[4] - 14, centre, { size: FONT_ROW, align: "right" });
      text(money(r.total), TABLE.cols[5] - 14, centre, { size: FONT_ROW, align: "right" });
      y += r.h;
    });

    // totals
    const rowC = (i) => (TOTALS_ROW_Y[i] + TOTALS_ROW_Y[i + 1]) / 2;
    const labelX = 980;
    const valX = 1540;
    text("TOTAL", labelX, rowC(0), { size: 24, bold: true });
    text(`SGST ${rateLabel(sgstRate)} %`, labelX, rowC(1), { size: 24, bold: true });
    text(`CGST ${rateLabel(cgstRate)} %`, labelX, rowC(2), { size: 24, bold: true });
    text("Round off", labelX, rowC(3), { size: 24, bold: true });
    text("Grand TOTAL", labelX, rowC(4), { size: 24, bold: true });

    if (isLast) {
      // signature (right side of the bottom block, between "For ..." and "Authorised Signatory")
      const signature = loadSignature();
      if (signature) {
        try {
          doc.image(signature, p(1289), p(2078), {
            fit: [p(260), p(90)],
            align: "right",
            valign: "center",
          });
        } catch (err) {
          console.error("Could not draw signature image:", err.message);
        }
      }

      text(money(subtotal), valX, rowC(0), { size: 28, align: "right" });
      text(money(sgstAmount), valX, rowC(1), { size: 28, align: "right" });
      text(money(cgstAmount), valX, rowC(2), { size: 28, align: "right" });
      text(money(roundOff), valX, rowC(3), { size: 28, align: "right" });
      text(money(grandTotal), valX, rowC(4), { size: 32, bold: true, align: "right" });

      // amount in words: first line starts after the label, second line full width
      const words = amountInWords(grandTotal).split(" ");
      let first = "";
      let rest = [...words];
      while (rest.length && widthOf(`${first} ${rest[0]}`.trim(), 24, { bold: true }) <= 615) {
        first = `${first} ${rest.shift()}`.trim();
      }
      text(first, 316, 1662, { size: 24, bold: true });
      if (rest.length) fitText(rest.join(" "), 90, 1731, 840, { size: 24, bold: true });
    } else {
      text("Continued on next page...", valX, rowC(2), { size: 22, italic: true, align: "right" });
    }

    if (pages.length > 1) {
      text(`Page ${pageIndex + 1} of ${pages.length}`, 1568, 2292, { size: 16, align: "right", color: "#666666" });
    }
  });

  doc.end();
  return done;
};

module.exports = { createGstInvoicePdf, amountInWords };