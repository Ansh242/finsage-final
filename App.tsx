import React, { useState, useEffect, useMemo } from 'react';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import CoachPage from './components/CoachPage';
import DocumentsPage from './components/DocumentsPage';
import { loadTransactions, saveTransactions } from './utils/storage';
import { calculateChartData, calculateHealthScore } from './utils/dataProcessing';
import type { Transaction, Document } from './types';

// Let's add some mock documents for now as the app doesn't save them.
const initialDocuments: Document[] = [];

function App() {
    const [transactions, setTransactions] = useState<Transaction[]>(loadTransactions);
    const [documents, setDocuments] = useState<Document[]>(initialDocuments);
    const [activeTab, setActiveTab] = useState('dashboard');

    // Save transactions to local storage whenever they change
    useEffect(() => {
        saveTransactions(transactions);
    }, [transactions]);

    // Derived state using useMemo for performance
    const chartData = useMemo(() => calculateChartData(transactions), [transactions]);
    const score = useMemo(() => calculateHealthScore(transactions), [transactions]);

    const handleAddTransaction = (newTransaction: Omit<Transaction, 'id'>) => {
        setTransactions(prev => [
            ...prev,
            { ...newTransaction, id: new Date().toISOString() + Math.random() },
        ]);
    };

    const handleAddTransactions = (newTransactions: Omit<Transaction, 'id'>[]) => {
        const transactionsToAdd = newTransactions.map(t => ({
            ...t,
            id: new Date().toISOString() + Math.random() + t.description,
        }));
        setTransactions(prev => [...prev, ...transactionsToAdd]);
    };
    
    // This function is not fully implemented in the child components, but we'll have it ready.
    const handleAddDocument = (newDocument: Omit<Document, 'id' | 'uploadDate'>) => {
        setDocuments(prev => [
            ...prev,
            { 
                ...newDocument, 
                id: new Date().toISOString() + Math.random(),
                uploadDate: new Date().toISOString() 
            },
        ]);
    };

    const handleClearAllData = () => {
        setTransactions([]);
        setDocuments([]);
        // This will trigger the useEffect to save an empty array to localStorage
    };

    const renderContent = () => {
        switch (activeTab) {
            case 'coach':
                return <CoachPage chartData={chartData} transactions={transactions} score={score} />;
            case 'documents':
                 return <DocumentsPage documents={documents} onAddDocument={handleAddDocument} onAddTransactions={handleAddTransactions} />;
            case 'dashboard':
            default:
                return <Dashboard transactions={transactions} chartData={chartData} score={score} onAddTransaction={handleAddTransaction} />;
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 text-slate-200 font-sans">
            <Header activeTab={activeTab} setActiveTab={setActiveTab} onClearAllData={handleClearAllData} />
            <main className="p-4 sm:p-6 lg:p-8">
                {renderContent()}
            </main>
        </div>
    );
}

export default App;
