export interface Transaction {
    id: string;
    date: string; // YYYY-MM-DD
    description: string;
    amount: number; // Always positive
    type: 'income' | 'expense';
    category: string;
}

export interface ChartData {
    name: string;
    income: number;
    expenses: number;
}

// For Gemini API content parts
export interface Part {
    inlineData: {
        data: string; // base64 encoded string
        mimeType: string;
    };
}

export interface Document {
    id: string;
    name: string;
    mimeType: string;
    base64Data: string;
    summary: string; // AI-generated summary
    uploadDate: string; // ISO string
}
