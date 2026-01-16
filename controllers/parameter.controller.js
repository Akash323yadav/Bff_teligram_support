const Parameter = require("../models/paramter.model");

/* =================================================
   🔹 HELPER – RECURSIVE UPSERT (NO DUPLICATES)
================================================= */
async function saveNode(node, parentId = null) {
  const key = node.key.toUpperCase();

  //  UPSERT node (update or insert)
  await Parameter.updateOne(
    { key },
    {
      $set: {
        key,
        label: node.label,
        parent: parentId,
        type: node.content ? "CONTENT" : "NODE",
        content: node.content || undefined
      }
    },
    { upsert: true }
  );

  //  Fetch current node (to get _id)
  const current = await Parameter.findOne({ key });

  //  Recursively save children
  if (node.children && node.children.length > 0) {
    for (const child of node.children) {
      await saveNode(child, current._id);
    }
  }
}

/* =================================================
   POST – BULK TREE CREATE / UPDATE (SAFE)
================================================= */
exports.bulkCreate = async (req, res) => {
  try {
    await saveNode(req.body);
    res.json({
      message: "Tree saved successfully (duplicate-safe)"
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* =================================================
   POST – CREATE SINGLE NODE
================================================= */
exports.createParameter = async (req, res) => {
  try {
    let { key, label, parentKey } = req.body;

    if (!key || !label) {
      return res.status(400).json({
        message: "key and label are required"
      });
    }

    key = key.toUpperCase();

    let parent = null;
    if (parentKey) {
      parent = await Parameter.findOne({
        key: parentKey.toUpperCase()
      });

      if (!parent) {
        return res.status(404).json({
          message: "Parent not found"
        });
      }
    }

    const data = await Parameter.updateOne(
      { key },
      {
        $set: {
          key,
          label,
          parent: parent ? parent._id : null,
          type: "NODE"
        }
      },
      { upsert: true }
    );

    res.status(201).json({
      message: "Node created / updated successfully",
      data
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* =================================================
   PUT – ADD / UPDATE CONTENT
================================================= */
exports.updateContent = async (req, res) => {
  try {
    const key = req.params.key.toUpperCase();

    const updated = await Parameter.findOneAndUpdate(
      { key },
      {
        $set: {
          type: "CONTENT",
          content: req.body
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({
        message: "Parameter not found"
      });
    }

    res.json(updated);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* =================================================
   PATCH – RENAME LABEL / KEY
================================================= */
exports.renameParameter = async (req, res) => {
  try {
    const oldKey = req.params.key.toUpperCase();
    const { label, newKey } = req.body;

    if (!label && !newKey) {
      return res.status(400).json({
        message: "Nothing to update"
      });
    }

    const update = {};
    if (label) update.label = label;
    if (newKey) update.key = newKey.toUpperCase();

    const updated = await Parameter.findOneAndUpdate(
      { key: oldKey },
      update,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({
        message: "Parameter not found"
      });
    }

    res.json({
      message: "Parameter updated successfully",
      data: updated
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* =================================================
   GET – ROOT OR CHILD NODES
================================================= */
exports.getParameters = async (req, res) => {
  try {
    const { parentKey } = req.query;

    let filter = { parent: null };

    if (parentKey) {
      const parent = await Parameter.findOne({
        key: parentKey.toUpperCase()
      });

      if (!parent) {
        return res.status(404).json({
          message: "Parent not found"
        });
      }

      filter = { parent: parent._id };
    }

    const data = await Parameter.find(filter).sort({ createdAt: 1 });
    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* =================================================
   GET – SINGLE NODE BY KEY
================================================= */
exports.getByKey = async (req, res) => {
  try {
    const key = req.params.key.toUpperCase();

    const data = await Parameter.findOne({ key });

    if (!data) {
      return res.status(404).json({
        message: "Parameter not found"
      });
    }

    res.json(data);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
