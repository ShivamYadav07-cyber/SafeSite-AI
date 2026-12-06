
import mongoose from "mongoose";

const inspectionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    site: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
      required: true
    },

    inspector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    inspectionDate: {
      type: Date,
      default: Date.now
    },

    checklist: [
      {
        item: {
          type: String,
          required: true
        },
        status: {
          type: String,
          enum: ["pass", "fail", "not-applicable"],
          required: true
        },
        remarks: {
          type: String,
          default: ""
        }
      }
    ],

    score: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    result: {
      type: String,
      enum: ["pass", "fail"],
      default: "fail"
    },

    observations: {
      type: String,
      default: ""
    },

    recommendations: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["completed", "pending"],
      default: "completed"
    }
  },
  { timestamps: true }
);

const Inspection = mongoose.model("Inspection", inspectionSchema);

export default Inspection;
