import React, { useState } from 'react';
import type { Transaction } from '../types';
import { AddTransactionModal } from './AddTransactionModal';

interface TransactionListProps {
    transactions: Transaction[];
    onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
}

const TransactionItem: React.FC<{ transaction: Transaction }> = ({ transaction }) => {
    const isIncome = transaction.type === 'income';
    const amountColor = isIncome ? 'text-emerald-400' : 'text-rose-400';
    const sign = isIncome ? '+' : '-';

    return (
        <li className="flex items-center justify-between py-3 px-4 bg-slate-800/50 rounded-lg">
            <div className="flex items-center space-x-4">
                <div className={`w-2 h-10 rounded-full ${isIncome ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                <div>
                    <p className="font-medium text-slate-200">{transaction.description}</p>
                    <p className="text-sm text-slate-400">{transaction.category} &bull; {new Date(transaction.date + 'T00:00:00').toLocaleDateString()}</p>
                </div>
            </div>
            <p className={`font-semibold ${amountColor}`}>{sign}₹{transaction.amount.toLocaleString('en-IN')}</p>
        </li>
    );
};

const TransactionList: React.FC<TransactionListProps> = ({ transactions, onAddTransaction }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    // Sort transactions by date, most recent first
    const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return (
        <>
            <div className="bg-slate-800 rounded-2xl p-4 sm:p-6 shadow-lg border border-slate-700">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-slate-200">Recent Transactions</h3>
                    <button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-300 text-sm">
                        Add Transaction
                    </button>
                </div>
                {sortedTransactions.length > 0 ? (
                    <ul className="space-y-3">
                        {sortedTransactions.slice(0, 10).map(t => <TransactionItem key={t.id} transaction={t} />)}
                    </ul>
                ) : (
                    <div className="text-center py-10 text-slate-500">
                        <p>No transactions yet.</p>
                        <p className="text-sm">Click "Add Transaction" to get started.</p>
                    </div>
                )}
            </div>

            {isModalOpen && (
                <AddTransactionModal 
                    onClose={() => setIsModalOpen(false)} 
                    onAddTransaction={onAddTransaction} 
                />
            )}
        </>
    );
};

export default TransactionList;
