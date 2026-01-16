const express = require("express");
const router = express.Router();

const {
  createParameter,
  updateContent,
  bulkCreate,
  getParameters,
  getByKey,
  renameParameter
} = require("../controllers/parameter.controller");

/* ===============================
   BULK TREE (STATIC)
================================ */
router.post("/bulk", bulkCreate);

/* ===============================
   CREATE SINGLE NODE
================================ */
router.post("/", createParameter);

/* ===============================
   GET ROOT / CHILD NODES
================================ */
router.get("/", getParameters);

/* ===============================
   UPDATE CONTENT (STATIC + PARAM)
================================ */
router.put("/:key", updateContent);

/* ===============================
   RENAME LABEL / KEY
================================ */
router.patch("/:key", renameParameter);

/* ===============================
   GET SINGLE NODE BY KEY
    Keep this LAST
================================ */
router.get("/:key", getByKey);

module.exports = router;
