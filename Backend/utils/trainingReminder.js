
import SafetyTraining from "../models/SafetyTraining.js";
import Notification from "../models/Notification.js";

const ONE_DAY = 24 * 60 * 60 * 1000;

let isRunning = false;

const checkTrainingReminders = async () => {
  if (isRunning) return;

  isRunning = true;

  try {
    console.log("Checking safety training reminders...");

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const trainings = await SafetyTraining.find({
      trainingDate: { $ne: null }
    })
      .populate("worker", "name")
      .populate({
        path: "site",
        select: "siteName manager",
        populate: {
          path: "manager",
          select: "_id name"
        }
      });

    let remindersSent = 0;

    for (const training of trainings) {
      if (!training.trainingDate) continue;

      const trainingDate = new Date(training.trainingDate);
      trainingDate.setUTCHours(0, 0, 0, 0);

      const daysRemaining = Math.round(
        (trainingDate.getTime() - today.getTime()) / ONE_DAY
      );

      let reminderType = "";
      let title = "";
      let message = "";

      const workerName = training.worker?.name || "Worker";

      if (daysRemaining === 1) {
        reminderType = "1_day";
        title = "Safety Training Tomorrow";

        message =
          `${workerName}'s ${training.trainingName} training ` +
          "is scheduled for tomorrow. Please ensure attendance.";
      } else if (daysRemaining === 0) {
        reminderType = "today";
        title = "Safety Training Today";

        message =
          `${workerName}'s ${training.trainingName} training ` +
          "is scheduled for today. Please ensure attendance.";
      } else {
        continue;
      }

      const dateKey = trainingDate.toISOString().split("T")[0];
      const reminderKey = `${dateKey}:${reminderType}`;

      const sentKeys = training.trainingReminderKeys || [];

      // Prevent duplicate reminders
      if (sentKeys.includes(reminderKey)) {
        continue;
      }

      const manager = training.site?.manager;

      if (!manager?._id) {
        console.log(
          `No manager assigned for training ${training._id}`
        );
        continue;
      }

      await Notification.create({
        recipient: manager._id,
        title,
        message,
        type: "system",
        relatedId: training._id
      });

      training.trainingReminderKeys = [
        ...sentKeys,
        reminderKey
      ];

      await training.save();

      remindersSent++;

      console.log(
        `Training reminder sent to ${manager.name} for ${workerName}`
      );
    }

    console.log(
      `Training reminder check completed. Reminders sent: ${remindersSent}`
    );

  } catch (error) {
    console.error(
      "Training reminder error:",
      error.message
    );
  } finally {
    isRunning = false;
  }
};

export const startTrainingReminder = () => {
  console.log("Safety training reminder scheduler started.");

  // Check immediately when backend starts
  checkTrainingReminders();

  // Check every 24 hours
  setInterval(checkTrainingReminders, ONE_DAY);
};
