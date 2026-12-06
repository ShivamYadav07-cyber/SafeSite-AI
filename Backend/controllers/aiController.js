
import { GoogleGenAI } from "@google/genai";
import mongoose from "mongoose";

import Hazard from "../models/Hazard.js";
import Site from "../models/Site.js";
import Notification from "../models/Notification.js";

export const analyzeAndSaveHazards = async (req, res) => {
  try {
    const { siteId } = req.body || {};

    // 1. Check Gemini API key
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is missing"
      });
    }

    // 2. Check uploaded image
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a construction site image"
      });
    }

    // 3. Validate site ID
    if (!siteId || !mongoose.Types.ObjectId.isValid(siteId)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid siteId"
      });
    }

    // 4. Find site
    const site = await Site.findById(siteId);

    if (!site) {
      return res.status(404).json({
        success: false,
        message: "Site not found"
      });
    }

    // 5. Check site access
    if (
      req.user.role !== "admin" &&
      (
        !site.manager ||
        site.manager.toString() !== req.user.id
      )
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this site"
      });
    }

    // 6. Initialize Gemini
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    // Convert image to Base64
    const imageBase64 = req.file.buffer.toString("base64");

    // 7. AI Prompt
    const prompt = `
      You are a construction site safety expert.

      Analyze this construction site image.

      Identify only visible safety hazards.

      Return ONLY valid JSON in this format:

      {
        "hasHazard": true,
        "summary": "Image analysis summary",
        "overallRisk": "high",
        "hazards": [
          {
            "title": "Worker without helmet",
            "description": "Worker is not wearing a safety helmet",
            "category": "ppe",
            "severity": "high",
            "recommendation": "Provide safety helmets"
          }
        ]
      }

      Allowed categories:
      fall, fire, electrical, chemical,
      equipment, ppe, structural, other

      Allowed severity:
      low, medium, high, critical

      Allowed overallRisk:
      low, medium, high, critical

      If no hazard is visible, return:
      hasHazard false and an empty hazards array.

      Do not invent hazards.
    `;

    // 8. Send image to Gemini
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",

      contents: [
        {
          inlineData: {
            mimeType: req.file.mimetype,
            data: imageBase64
          }
        },
        prompt
      ],

      config: {
        responseMimeType: "application/json"
      }
    });

    // 9. Read AI response
    const aiText = result.text;

    if (!aiText) {
      return res.status(500).json({
        success: false,
        message: "Gemini returned an empty response"
      });
    }

    const aiData = JSON.parse(aiText);

    const detectedHazards = Array.isArray(aiData.hazards)
      ? aiData.hazards
      : [];

    // 10. If no hazard found
    if (detectedHazards.length === 0) {
      return res.status(200).json({
        success: true,
        message: "AI analysis completed. No hazards detected.",
        savedCount: 0,
        analysis: aiData,
        savedHazards: []
      });
    }

    // 11. Allowed values
    const allowedCategories = [
      "fall",
      "fire",
      "electrical",
      "chemical",
      "equipment",
      "ppe",
      "structural",
      "other"
    ];

    const allowedSeverities = [
      "low",
      "medium",
      "high",
      "critical"
    ];

    // 12. Prepare hazard documents
    const hazardsToSave = detectedHazards.map((item) => {
      const category = String(
        item.category || "other"
      ).toLowerCase();

      const severity = String(
        item.severity || "medium"
      ).toLowerCase();

      return {
        title: item.title || "AI Detected Hazard",

        description: [
          item.description || "Hazard detected by AI.",
          item.recommendation
            ? `Recommendation: ${item.recommendation}`
            : ""
        ].filter(Boolean).join("\n"),

        category: allowedCategories.includes(category)
          ? category
          : "other",

        severity: allowedSeverities.includes(severity)
          ? severity
          : "medium",

        status: "open",

        site: site._id,

        reportedBy: req.user.id
      };
    });

    // 13. Save hazards in MongoDB
    const savedHazards = await Hazard.insertMany(
      hazardsToSave
    );


    // Create notification for every saved hazard
    try {
      const notifications = savedHazards.map((hazard) => ({
        recipient: req.user.id,

        title: "New AI-Detected Safety Hazard",

        message: `${hazard.title} detected at ${site.siteName}. Severity: ${hazard.severity}. Please review this hazard.`,

        type: "hazard",

        relatedId: hazard._id
      }));

      await Notification.insertMany(notifications);

      console.log("AI hazard notifications created successfully");

    } catch (notificationError) {
      console.error(
        "Notification creation failed:",
        notificationError.message
      );
    }


    // 14. Send response
    return res.status(201).json({
      success: true,
      message: "AI analysis completed and hazards saved successfully",
      savedCount: savedHazards.length,
      analysis: aiData,
      savedHazards
    });

  } catch (error) {
    console.error("AI Hazard Analysis Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to analyze and save hazards",
      error: error.message
    });
  }
};
