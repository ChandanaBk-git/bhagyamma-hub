import api from "../api/axios";

/**
 * Downloads the GST tax invoice PDF of a wholesale order.
 * Works for manager / admin / wholesaler (own orders).
 */
export const downloadWholesaleInvoice = async (orderId, fileLabel = "") => {
  const res = await api.get(`/wholesale/orders/${orderId}/invoice`, {
    responseType: "blob",
    timeout: 60000,
  });

  // Prefer the server-provided file name (Tax-Invoice-<number>.pdf)
  const disposition = res.headers?.["content-disposition"] || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const fileName = match?.[1] || `Tax-Invoice-${fileLabel || orderId}.pdf`;

  const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
