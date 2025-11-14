import { GoogleGenAI, Type, Chat } from "@google/genai";
import type { Transaction, Part } from '../types';

// FIX: Initialize GoogleGenAI with apiKey from environment variables.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Chat session instance - keep it in memory
let chat: Chat | null = null;

function getChatSession(): Chat {
    if (!chat) {
        // FIX: Create a chat session with a system instruction.
        chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                 systemInstruction: `You are FinSage, an expert financial coach. Analyze the user's transaction data to provide clear, actionable advice. Be encouraging and focus on helping the user improve their financial habits. Use Indian Rupees (₹) as the currency. Keep your answers concise.`,
            }
        });
    }
    return chat;
}

const transactionToText = (t: Transaction) => `- ${t.date}: ${t.description} (${t.category}) - ${t.type === 'income' ? '+' : '-'}₹${t.amount}`;

const transactionsToContext = (transactions: Transaction[]) => {
    if (transactions.length === 0) return "The user has no transactions yet.";
    const recentTransactions = transactions.slice(-20); // Limit context size
    return `Here are the user's recent transactions:\n${recentTransactions.map(transactionToText).join('\n')}`;
};

export async function generateForecast(transactions: Transaction[]): Promise<string> {
    const context = transactionsToContext(transactions);
    const prompt = `
        ${context}

        Based on these recent transactions, provide a brief (2-3 sentences) financial forecast for the next week. 
        Focus on potential spending patterns and savings opportunities.
    `;
    
    // FIX: Use the correct API call `ai.models.generateContent` with model and contents.
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });

    // FIX: Use response.text to get the text output.
    return response.text;
}

export async function getAdvice(transactions: Transaction[], score: number): Promise<string> {
    const context = transactionsToContext(transactions);
    const prompt = `
        ${context}

        The user's current financial health score is ${score}/100.
        Based on their transactions and score, provide one specific, actionable piece of advice to help them improve their financial health. 
        Keep it friendly and encouraging, and under 50 words.
    `;

    // FIX: Use the correct API call `ai.models.generateContent` with model and contents.
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    
    // FIX: Use response.text to get the text output.
    return response.text;
}

export async function getChatResponse(
    history: { role: string; parts: { text: string }[] }[],
    newMessage: string,
    transactions: Transaction[]
) {
    const chatSession = getChatSession();
    const context = transactionsToContext(transactions);
    const fullMessage = `${context}\n\nUser question: ${newMessage}`;

    // FIX: Use sendMessageStream for a streaming chat response.
    const result = await chatSession.sendMessageStream({ message: fullMessage });
    return result;
}


export async function analyzeReceipt(receiptImage: Part): Promise<{ amount: number, description: string }> {
    const prompt = "Analyze this receipt. Extract the total amount and a brief description of the vendor or items. If you cannot find a clear total, estimate it. Provide only a JSON object with 'amount' (as a number) and 'description' (as a string).";

    // FIX: Correctly construct the parts array for multimodal input.
    const imagePart = {
        inlineData: {
            data: receiptImage.inlineData.data,
            mimeType: receiptImage.inlineData.mimeType,
        },
    };
    const textPart = { text: prompt };

    // FIX: Use generateContent with multimodal parts and a JSON response schema.
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [textPart, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    amount: { type: Type.NUMBER },
                    description: { type: Type.STRING },
                },
                required: ["amount", "description"],
            },
        },
    });

    // FIX: Trim and parse JSON from response.text.
    const jsonString = response.text.trim();
    return JSON.parse(jsonString);
}


export async function extractTransactionsFromDocument(document: Part): Promise<Omit<Transaction, 'id'>[]> {
    const prompt = `
        Analyze this document (receipt or bank statement) and extract all expense transactions.
        For each transaction, provide the date (in YYYY-MM-DD format), a description, and the amount (as a positive number).
        Categorize each expense into one of the following: 'Food', 'Bills', 'Transport', 'Shopping', 'Entertainment', 'Other'.
        Return the data as a JSON array of objects. Each object should have keys: "date", "description", "amount", "type" (always "expense"), and "category".
        If no transactions are found, return an empty array.
    `;
    
    // FIX: Correctly construct the parts array for multimodal input.
    const documentPart = {
        inlineData: {
            data: document.inlineData.data,
            mimeType: document.inlineData.mimeType,
        },
    };
    const textPart = { text: prompt };

    // FIX: Use generateContent with multimodal parts and a JSON response schema for an array.
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [textPart, documentPart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        date: { type: Type.STRING },
                        description: { type: Type.STRING },
                        amount: { type: Type.NUMBER },
                        type: { type: Type.STRING },
                        category: { type: Type.STRING },
                    },
                    required: ["date", "description", "amount", "type", "category"],
                },
            },
        },
    });

    // FIX: Trim and parse JSON from response.text, with error handling.
    const jsonString = response.text.trim();
    if (!jsonString) {
        return [];
    }
    try {
        return JSON.parse(jsonString);
    } catch (e) {
        console.error("Failed to parse JSON from Gemini:", jsonString);
        throw new Error("Could not extract transactions from the document.");
    }
}
