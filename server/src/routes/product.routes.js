const express = require("express");
const router = express.Router();

const { productImageUpload } = require("../middleware/imageUpload.middleware");
const controller = require("../controllers/product.controller");
const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const validate = require("../middleware/validate.middleware");
const {
  productValidation,
  updateProductValidation,
} = require("../validations/product.validation");

/* =====================================================
   GET ALL PRODUCTS
===================================================== */

router.get("/", controller.getAllProducts);

/* =====================================================
   GET PRODUCT BY SEO SLUG (Keep BEFORE /:id)
===================================================== */

router.get("/slug/:slug", controller.getProductBySlug);

/* =====================================================
   GET PRODUCT BY ID
===================================================== */

router.get("/:id", controller.getProductById);

/* =====================================================
   CREATE PRODUCT
===================================================== */

router.post(
  "/",
  protect,
  authorize("SUPER_ADMIN"),
  productImageUpload.array("images", 5),
  productValidation,
  validate,
  controller.createProduct
);

/* =====================================================
   UPDATE PRODUCT
===================================================== */

router.put(
  "/:id",
  protect,
  authorize("SUPER_ADMIN"),
  productImageUpload.array("images", 5),
  updateProductValidation,
  validate,
  controller.updateProduct
);

/* =====================================================
   DELETE PRODUCT
===================================================== */

router.delete(
  "/:id",
  protect,
  authorize("SUPER_ADMIN"),
  controller.deleteProduct
);

module.exports = router;