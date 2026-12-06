
import SafetyTraining from "../models/SafetyTraining.js";
import Notification from "../models/Notification.js";

const ONE_DAY = 24 * 60 * 60 * 1000;

let isRunning = false;

const checkCertificateExpiry = async () => {
  if (isRunning) return;

  isRunning = true;

  try {
    console.log("Checking certificate expiry reminders...");

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const trainings = await SafetyTraining.find({
      certificateExpiryDate: { $ne: null }
    })
      .populate("worker", "name employeeId")
      .populate({
        path: "site",
        select: "siteName manager",
        populate: {
          path: "manager",
          select: "_id name email role"
        }
      });

    let remindersSent = 0;

    for (const training of trainings) {
      if (!training.certificateExpiryDate) continue;

      const expiryDate = new Date(training.certificateExpiryDate);
      expiryDate.setUTCHours(0, 0, 0, 0);

      const daysRemaining = Math.round(
        (expiryDate.getTime() - today.getTime()) / ONE_DAY
      );

      let reminderType = "";
      let title = "";
      let message = "";

      const workerName = training.worker?.name || "Worker";
      const certificateNumber =
        training.certificateNumber || "N/A";

      if (daysRemaining === 30) {
        reminderType = "30_days";
        title = "Certificate Expiring in 30 Days";

        message =
          `${workerName}'s safety training certificate ` +
          `${certificateNumber} will expire in 30 days. ` +
          "Please arrange renewal.";
      } else if (daysRemaining === 7) {
        reminderType = "7_days";
        title = "Urgent: Certificate Expiring in 7 Days";

        message =
          `${workerName}'s safety training certificate ` +
          `${certificateNumber} will expire in 7 days. ` +
          "Please renew it immediately.";
      } else if (daysRemaining <= 0) {
        reminderType = "expired";
        title = "Safety Certificate Expired";

        message =
          `${workerName}'s safety training certificate ` +
          `${certificateNumber} has expired. ` +
          "Please arrange renewed training and certification.";
      } else {
        continue;
      }

      const expiryDateKey = expiryDate.toISOString().split("T")[0];

      const reminderKey =
        `${expiryDateKey}:${reminderType}`;

      // Prevent duplicate reminders
      if (
        training.expiryReminderKeys.includes(reminderKey)
      ) {
        continue;
      }

      const manager = training.site?.manager;

      // A manager must be assigned to the site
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

      training.expiryReminderKeys.push(reminderKey);

      await training.save();

      remindersSent++;

      console.log(
        `Reminder sent to ${manager.name} for ${certificateNumber}`
      );
    }

    console.log(
      `Certificate expiry check completed. Reminders sent: ${remindersSent}`
    );

  } catch (error) {
    console.error(
      "Certificate expiry reminder error:",
      error.message
    );
  } finally {
    isRunning = false;
  }
};

// Start automatic reminder checking
export const startCertificateExpiryReminder = () => {
  console.log("Certificate expiry reminder scheduler started.");

  // Run once when backend starts
  checkCertificateExpiry();

  // Run again every 24 hours
  setInterval(checkCertificateExpiry, ONE_DAY);
};
