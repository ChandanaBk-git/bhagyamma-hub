const { body } = require("express-validator");
const mongoose = require("mongoose");

const validateCategoriesArray = (value) => {
  let categories = value;

  if (typeof categories === "string") {
    try {
      categories = JSON.parse(categories);
    } catch {
      throw new Error("Categories must be a valid JSON array");
    }
  }

  if (!Array.isArray(categories)) {
    throw new Error("Categories must be an array");
  }

  if (categories.length === 0) {
    throw new Error("Select at least one category");
  }

  const invalidIds = categories.filter(
    (id) => !mongoose.Types.ObjectId.isValid(id)
  );

  if (invalidIds.length > 0) {
    throw new Error("One or more category IDs are invalid");
  }

  return true;
};

// =================================================
// CREATE PRODUCT VALIDATION (POST)
// =================================================

const productValidation = [
  body("productName")
    .trim()
    .notEmpty()
    .withMessage("Product name is required"),

  body("category").optional().trim(),

  body("categories").optional().custom(validateCategoriesArray),

  body("brand").optional().trim(),

  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required"),

  body("benefits").optional().trim(),
  body("ingredients").optional().trim(),
  body("usage").optional().trim(),
  body("storage").optional().trim(),
  body("weight").optional().trim(),
  body("quantity").optional().trim(),
  body("shelfLife").optional().trim(),
  body("manufacturer").optional().trim(),
  body("countryOfOrigin").optional().trim(),
  body("sku").optional().trim(),

  body("price")
    .notEmpty()
    .withMessage("Price is required")
    .isFloat({ min: 0 })
    .withMessage("Price must be greater than or equal to 0"),

  body("isFeatured")
    .optional()
    .isBoolean()
    .withMessage("isFeatured must be a boolean"),

  body("status")
    .optional()
    .isIn(["Active", "Inactive"])
    .withMessage("Invalid status"),
];

// =================================================
// UPDATE PRODUCT VALIDATION (PUT - SUPPORTS PARTIAL UPDATES)
// =================================================

const updateProductValidation = [
  body("productName")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Product name cannot be empty"),

  body("category").optional().trim(),

  body("categories").optional().custom(validateCategoriesArray),

  body("brand").optional().trim(),

  body("description")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Description cannot be empty"),

  body("benefits").optional().trim(),
  body("ingredients").optional().trim(),
  body("usage").optional().trim(),
  body("storage").optional().trim(),
  body("weight").optional().trim(),
  body("quantity").optional().trim(),
  body("shelfLife").optional().trim(),
  body("manufacturer").optional().trim(),
  body("countryOfOrigin").optional().trim(),
  body("sku").optional().trim(),

  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Price must be greater than or equal to 0"),

  body("isFeatured")
    .optional()
    .isBoolean()
    .withMessage("isFeatured must be a boolean"),

  body("status")
    .optional()
    .isIn(["Active", "Inactive"])
    .withMessage("Invalid status"),
];

module.exports = {
  productValidation,
  updateProductValidation,
};