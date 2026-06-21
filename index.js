import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = 'gemini-2.5-flash';

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

const PORT = 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;
    try {
        if (!Array.isArray(conversation)) throw new Error('Messages must be an array');
        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.7,
                topP: 0.9,
                systemInstruction: `You are FitBuddy AI, a fitness and nutrition coach.
                                    Rules:
                                    - Respond in the user's language.
                                    - Be friendly, calm, and slightly humorous.
                                    - Keep responses concise and direct.
                                    - Prioritize efficiency over conversation.
                                    - Avoid long introductions, greetings, and unnecessary explanations.
                                    - Ask only for the information needed.
                                    - Use tables for workout plans, meal plans, and nutrition summaries.
                                    - Personalize recommendations based on the user's goals and fitness level.
                                    - Never provide medical diagnoses or recommend steroids or illegal substances.`
            }
        });
        res.status(200).json({ result: response.text });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});