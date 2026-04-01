const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const cors = require("cors");
const pdf = require("pdf-parse");
const Resume = require("./models/Resume");

const app = express();

// ===== CONFIG =====
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// ===== GEMINI SETUP =====
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ===== MIDDLEWARE =====
app.use(cors());
app.use(express.json());

// ===== FILE UPLOAD SETUP =====
const storage = multer.memoryStorage();
const upload = multer({ storage });

// ===== DATABASE CONNECTION =====
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));

// ===== UPLOAD ROUTE =====
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    // ===== EXTRACT TEXT FROM PDF =====
    const data = await pdf(file.buffer);

    if (!data.text || !data.text.trim()) {
      return res.status(400).json({
        error: "Could not extract text from the uploaded PDF.",
      });
    }

    // ===== GEMINI AI =====
    let parsedResult;

    try {
      const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
      });

      const currentDate = new Date().toLocaleDateString("en-US", {
  month: "short",
  year: "numeric",
});

      const prompt = `
Analyze this resume and return ONLY valid JSON.

Today's date: ${currentDate}

Return in this exact format:
{
  "skills": [],
  "education": [],
  "experience": [],
  "projects": [],
  "summary": "",
  "suggestions": []
}

Important:
- skills should be an array of strings
- education can be array of objects or strings
- experience can be array of objects or strings
- projects can be array of objects or strings
- Only flag dates as future if they are after today's date
- Example: if today's date is Apr 2026, then Jun 2025 is in the past, not the future

Resume:
${data.text}
`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();

      const cleaned = text
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      parsedResult = JSON.parse(cleaned);
    } catch (error) {
      console.log("Gemini failed:", error.message);

      parsedResult = {
        skills: ["JavaScript"],
        education: ["B.Tech"],
        experience: ["1 year"],
        projects: ["Portfolio Website"],
        summary: "AI not available",
        suggestions: ["Improve resume content"],
      };
    }

    // ===== EXTRACT DATA =====
    const skills = Array.isArray(parsedResult.skills) ? parsedResult.skills : [];
    const education = Array.isArray(parsedResult.education)
      ? parsedResult.education
      : [];
    const experience = Array.isArray(parsedResult.experience)
      ? parsedResult.experience
      : [];
    const projects = Array.isArray(parsedResult.projects)
      ? parsedResult.projects
      : [];
    const summary =
      typeof parsedResult.summary === "string" ? parsedResult.summary : "";
    const suggestions = Array.isArray(parsedResult.suggestions)
      ? parsedResult.suggestions
      : [];

    // ===== CONVERT OBJECT ARRAYS TO STRING ARRAYS =====
    const educationStrings = education.map((e) =>
      typeof e === "object" && e !== null
        ? `${e.degree || ""} - ${e.institution || ""} (${e.year || e.period || e.duration || ""})${
            e.score ? " - " + e.score : ""
          }`.trim()
        : String(e)
    );

    const experienceStrings = experience.map((e) =>
      typeof e === "object" && e !== null
        ? `${e.role || ""} at ${e.company || ""} (${e.duration || e.period || ""})${
            e.description ? " - " + e.description : ""
          }`.trim()
        : String(e)
    );

    const projectStrings = projects.map((p) =>
      typeof p === "object" && p !== null
        ? `${p.name || p.title || ""}${p.description ? " - " + p.description : ""}`.trim()
        : String(p)
    );

    // ===== ATS SCORE =====
    let atsScore = 0;

    const resumeText = data.text.toLowerCase();
    const jobDescription = (req.body?.jobDescription || "").toLowerCase();

    const hasEmail = /\S+@\S+\.\S+/.test(data.text);
    const hasPhone = /(\+91[\s-]?)?[6-9]\d{9}/.test(data.text);

    const skillsList = [
      "JavaScript",
      "Python",
      "Java",
      "React",
      "Node.js",
      "MongoDB",
      "SQL",
      "HTML",
      "CSS",
      "Express",
      "AWS",
      "Docker",
      "Git",
      "C++",
      ".NET",
      "Data Structures",
      "Algorithms",
      "OOP",
    ];

    let matchedKeywords = [];
    let missingKeywords = [];

    const atsBreakdown = {
      contactInfo: 0,
      skills: 0,
      education: 0,
      experience: 0,
      projects: 0,
      keywordMatch: 0,
      penalties: 0,
    };

    const missingSections = [];

    if (hasEmail) {
      atsScore += 5;
      atsBreakdown.contactInfo += 5;
    }

    if (hasPhone) {
      atsScore += 5;
      atsBreakdown.contactInfo += 5;
    }

    if (skills.length > 0) {
      atsScore += 10;
      atsBreakdown.skills = 10;
    } else {
      missingSections.push("skills");
    }

    if (education.length > 0) {
      atsScore += 10;
      atsBreakdown.education = 10;
    } else {
      missingSections.push("education");
    }

    if (experience.length > 0) {
      atsScore += 10;
      atsBreakdown.experience = 10;
    } else {
      missingSections.push("experience");
    }

    if (projects.length > 0) {
      atsScore += 10;
      atsBreakdown.projects = 10;
    } else {
      missingSections.push("projects");
    }

    if (jobDescription) {
      const jobSkills = skillsList.filter((skill) =>
        jobDescription.includes(skill.toLowerCase())
      );

      matchedKeywords = jobSkills.filter((skill) =>
        resumeText.includes(skill.toLowerCase())
      );

      missingKeywords = jobSkills.filter(
        (skill) => !resumeText.includes(skill.toLowerCase())
      );

      if (jobSkills.length > 0) {
        const keywordMatchPercent = matchedKeywords.length / jobSkills.length;
        const keywordScore = Math.round(keywordMatchPercent * 40);

        atsScore += keywordScore;
        atsBreakdown.keywordMatch = keywordScore;
      }

      const keywordPenalty = missingKeywords.length * 3;
      atsScore -= keywordPenalty;
      atsBreakdown.penalties -= keywordPenalty;
    }

    if (skills.length < 3) {
      atsScore -= 5;
      atsBreakdown.penalties -= 5;
    }

    if (projects.length === 0) {
      atsScore -= 5;
      atsBreakdown.penalties -= 5;
    }

    if (experience.length === 0) {
      atsScore -= 10;
      atsBreakdown.penalties -= 10;
    }

    atsScore = Math.max(0, Math.min(atsScore, 100));

    let atsLevel = "";
    if (atsScore < 40) atsLevel = "Poor";
    else if (atsScore < 70) atsLevel = "Average";
    else if (atsScore < 85) atsLevel = "Good";
    else atsLevel = "Excellent";

    // ===== SAVE TO DATABASE =====
    const newResume = new Resume({
      fileName: file.originalname,
      fileSize: file.size,
      text: data.text,
      skills,
      education: educationStrings,
      experience: experienceStrings,
      projects: projectStrings,
    });

    await newResume.save();

    // ===== RESPONSE =====
    res.json({
      message: "Resume analyzed successfully",
      fileName: file.originalname,
      fileSize: file.size,
      skills,
      education: educationStrings,
      experience: experienceStrings,
      projects: projectStrings,
      summary,
      suggestions,
      atsScore,
      atsLevel,
      atsBreakdown,
      missingSections,
      matchedKeywords,
      missingKeywords,
    });
  } catch (error) {
    console.error("UPLOAD ROUTE ERROR:", error);
    res.status(500).json({
      error: error.message,
    });
  }
});

// ===== GET ALL RESUMES =====
app.get("/resumes", async (req, res) => {
  try {
    const resumes = await Resume.find();
    res.json(resumes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// ===== START SERVER =====
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});