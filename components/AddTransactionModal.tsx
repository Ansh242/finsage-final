import React, { useState, useCallback } from 'react';
import type { Transaction } from '../types';
import { analyzeReceipt } from '../services/geminiService';

interface AddTransactionModalProps {
    onClose: () => void;
    onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
}

const CATEGORIES = {
    income: ['Gig Work', 'Freelance', 'Other'],
    expense: ['Food', 'Bills', 'Transport', 'Other']
};

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({ onClose, onAddTransaction }) => {
    const [type, setType] = useState<'income' | 'expense'>('expense');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [category, setCategory] = useState(CATEGORIES.expense[0]);
    const [receiptFile, setReceiptFile] = useState<File | null>(null);
    const [fileName, setFileName] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [error, setError] = useState('');

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setReceiptFile(file);
            setFileName(file.name);
            setIsAnalyzing(true);
            setError('');
            try {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onloadend = async () => {
                    const base64Data = (reader.result as string).split(',')[1];
                    const result = await analyzeReceipt({
                        inlineData: { data: base64Data, mimeType: file.type }
                    });
                    setAmount(result.amount.toString());
                    setDescription(result.description);
                };
            } catch (err: any) {
                setError(err.message || "Failed to analyze receipt.");
            } finally {
                setIsAnalyzing(false);
            }
        }
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!amount || !description || !date || !category) {
            setError('Please fill out all fields.');
            return;
        }
        onAddTransaction({
            // Store all amounts as positive numbers; the 'type' field determines their nature.
            amount: Math.abs(parseFloat(amount)),
            description,
            date,
            type,
            category,
        });
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-20">
            <div className="bg-slate-800 rounded-2xl p-6 sm:p-8 w-full max-w-md m-4 border border-slate-700">
                <h2 className="text-2xl font-bold mb-4 text-white">Add Transaction</h2>
                <form onSubmit={handleSubmit} noValidate>
                    <div className="mb-4">
                        <div className="flex rounded-md shadow-sm bg-slate-700 p-1">
                            <button type="button" onClick={() => { setType('income'); setCategory(CATEGORIES.income[0]); }} className={`w-full py-2 rounded ${type === 'income' ? 'bg-emerald-600' : 'hover:bg-slate-600'}`}>Income</button>
                            <button type="button" onClick={() => { setType('expense'); setCategory(CATEGORIES.expense[0]); }} className={`w-full py-2 rounded ${type === 'expense' ? 'bg-rose-600' : 'hover:bg-slate-600'}`}>Expense</button>
                        </div>
                    </div>

                    <div className="mb-4">
                        <label htmlFor="description" className="block text-slate-300 text-sm font-bold mb-2">Description</label>
                        <input type="text" id="description" value={description} onChange={e => setDescription(e.target.value)} className="shadow appearance-none border border-slate-600 rounded w-full py-2 px-3 bg-slate-700 text-slate-200 leading-tight focus:outline-none focus:shadow-outline focus:border-emerald-500" placeholder="e.g., Coffee with client" required />
                    </div>

                    <div className="mb-4">
                        <label htmlFor="amount" className="block text-slate-300 text-sm font-bold mb-2">Amount (₹)</label>
                        <input type="number" id="amount" value={amount} onChange={e => setAmount(e.target.value)} className="shadow appearance-none border border-slate-600 rounded w-full py-2 px-3 bg-slate-700 text-slate-200 leading-tight focus:outline-none focus:shadow-outline focus:border-emerald-500" placeholder="e.g., 150" required />
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div>
                            <label htmlFor="date" className="block text-slate-300 text-sm font-bold mb-2">Date</label>
                            <input type="date" id="date" value={date} onChange={e => setDate(e.target.value)} className="shadow appearance-none border border-slate-600 rounded w-full py-2 px-3 bg-slate-700 text-slate-200 leading-tight focus:outline-none focus:shadow-outline focus:border-emerald-500" required />
                        </div>
                        <div>
                            <label htmlFor="category" className="block text-slate-300 text-sm font-bold mb-2">Category</label>
                            <select id="category" value={category} onChange={e => setCategory(e.target.value)} className="shadow appearance-none border border-slate-600 rounded w-full py-2 px-3 bg-slate-700 text-slate-200 leading-tight focus:outline-none focus:shadow-outline focus:border-emerald-500">
                                {CATEGORIES[type].map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>
                     <div className="mb-4">
                        <label className="block text-slate-300 text-sm font-bold mb-2">Scan Receipt (Optional)</label>
                         <label className="w-full flex items-center px-4 py-2 bg-slate-700 text-slate-300 rounded-lg border border-slate-600 cursor-pointer hover:bg-slate-600">
                            <svg className="w-6 h-6 mr-2" fill="currentColor" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                                <path d="M16.88 9.1A4 4 0 0 1 16 17H5a5 5 0 0 1-1-9.9V7a3 3 0 0 1 4.52-2.59A4.98 4.98 0 0 1 17 8c0 .38-.04.74-.12 1.1zM11 11h3l-4 4-4-4h3V9h2v2z" />
                            </svg>
                            <span className="truncate">{isAnalyzing ? 'Analyzing...' : (fileName || 'Upload & Scan with AI')}</span>
                            {/* FIX: Corrected typo from handleFilechange to handleFileChange. */}
                            <input type='file' className="hidden" onChange={handleFileChange} accept="image/*" disabled={isAnalyzing} />
                        </label>
                    </div>

                    {error && <p className="text-rose-500 text-sm mb-4">{error}</p>}
                    
                    <div className="flex items-center justify-between">
                        <button onClick={onClose} type="button" className="text-slate-400 hover:text-white font-bold py-2 px-4 rounded">Cancel</button>
                        <button type="submit" disabled={isAnalyzing} className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300">
                            {isAnalyzing ? 'Please Wait...' : 'Add Transaction'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};