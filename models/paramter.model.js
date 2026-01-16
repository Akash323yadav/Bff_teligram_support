const mongoose = require("mongoose");

const parameterSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      uppercase: true,
      index: true
    },

    label: {
      type: String,
      required: true
    },

    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Parameter",
      default: null // ROOT NODE
    },

    type: {
      type: String,
      enum: ["NODE", "CONTENT"],
      default: "NODE"
    },

    content: {
      title: String,
      description: String,
      steps: [String],
      video: String // Telegram file_id
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Parameter", parameterSchema);
