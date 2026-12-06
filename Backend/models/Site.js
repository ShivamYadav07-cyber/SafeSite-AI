
import mongoose from "mongoose";

const siteSchema = new mongoose.Schema(
  {
    siteName: {
      type: String,
      required: true,
      trim: true
    },

    siteCode: {
      type: String,
      required: true,
      unique: true
    },

    location: {
      type: String,
      required: true
    },

    description: {
      type: String,
      default: ""
    },

    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    startDate: {
      type: Date
    },

    expectedEndDate: {
      type: Date
    },

    status: {
      type: String,
      enum: ["planning", "active", "completed", "suspended"],
      default: "active"
    },

    totalWorkers: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

const Site = mongoose.model("Site", siteSchema);

export default Site;
