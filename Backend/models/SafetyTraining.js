
import mongoose from "mongoose";

const safetyTrainingSchema = new mongoose.Schema(
  {
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Worker",
      required: true
    },

    site: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
      required: true
    },

    trainingName: {
      type: String,
      required: true,
      trim: true
    },

    trainerName: {
      type: String,
      required: true,
      trim: true
    },

    trainingDate: {
      type: Date,
      required: true
    },

    certificateNumber: {
      type: String,
      trim: true,
      default: ""
    },

    certificateIssueDate: {
      type: Date,
      default: null
    },

    certificateExpiryDate: {
      type: Date,
      default: null
    },

    notes: {
      type: String,
      trim: true,
      default: ""
    },

    // Certificate expiry reminder tracking
expiryReminderKeys: {
  type: [String],
  default: []
},

// Safety training reminder tracking
trainingReminderKeys: {
  type: [String],
  default: []
}

  },
  {
    timestamps: true
  }
);

safetyTrainingSchema.index(
  { certificateNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      certificateNumber: {
        $type: "string",
        $gt: ""
      }
    }
  }
);

const SafetyTraining = mongoose.model(
  "SafetyTraining",
  safetyTrainingSchema
);

export default SafetyTraining;
