import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
dotenv.config();

async function listModels() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  console.log("Checking API Key (last 4):", apiKey.slice(-4));
  
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await response.json();
    
    if (data.error) {
      console.error("API Error:", data.error.message);
      return;
    }

    console.log("\n--- Available Models ---");
    data.models.forEach(m => {
      console.log(`- ${m.name.split('/').pop()} (Version: ${m.version})`);
    });
    console.log("------------------------\n");
  } catch (err) {
    console.error("Fetch Error:", err.message);
  }
}

listModels();
