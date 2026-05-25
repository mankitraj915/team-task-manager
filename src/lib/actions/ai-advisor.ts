"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "placeholder");

export async function getAgenticAdvice(heatmapData: any, urgentTasks: any) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `You are a Senior SRE Advisor. Analyze the current team capacity heatmap and urgent backlog. Provide specific reassignment recommendations to balance the load.

Heatmap (IN_PROGRESS counts): ${JSON.stringify(heatmapData)}
Urgent Tasks: ${JSON.stringify(urgentTasks)}

Respond with a concise, actionable advice string. No markdown, just plain text.`;

    const result = await model.generateContent(prompt);
    return { advice: result.response.text() };
  } catch (error) {
    console.error("AI Advisor error:", error);
    return { advice: "Unable to generate advice at this time." };
  }
}
