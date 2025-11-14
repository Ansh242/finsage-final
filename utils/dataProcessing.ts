import type { Transaction, ChartData } from '../types';

/**
 * Gets the date for the start of the week (Sunday) for a given date.
 * This version is robust and avoids potential mutation side effects.
 */
function getStartOfWeek(date: Date): Date {
    const d = new Date(date); // Create a copy to work with
    const day = d.getDay(); // 0 for Sunday, 1 for Monday, etc.
    const diff = d.getDate() - day; // Calculate the date for the Sunday of that week
    d.setDate(diff);
    d.setHours(0, 0, 0, 0); // Normalize to the start of the day
    return d; // Return the modified copy
}


/**
 * Groups transactions by week for the last 4 weeks to generate chart data.
 */
export function calculateChartData(transactions: Transaction[]): ChartData[] {
    const weeklyData: { [key: string]: { income: number; expenses: number } } = {};

    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize today to the start of the day
    
    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(today.getDate() - 28);
    fourWeeksAgo.setHours(0, 0, 0, 0);

    // FIX: Use `t.date + 'T00:00:00'` to correctly handle timezones and prevent filtering errors.
    const relevantTransactions = transactions.filter(t => new Date(t.date + 'T00:00:00') >= fourWeeksAgo);

    for (const t of relevantTransactions) {
        // Create a new date object from the transaction date string to avoid timezone issues.
        const transactionDate = new Date(t.date + 'T00:00:00'); 
        
        const startOfWeek = getStartOfWeek(transactionDate);
        const weekKey = startOfWeek.toISOString().split('T')[0];

        if (!weeklyData[weekKey]) {
            weeklyData[weekKey] = { income: 0, expenses: 0 };
        }
        
        if (t.type === 'income') {
            weeklyData[weekKey].income += t.amount;
        } else {
            weeklyData[weekKey].expenses += Math.abs(t.amount); 
        }
    }

    const sortedWeeks = Object.keys(weeklyData).sort();
    
    // Get the last 4 weeks
    const lastFourWeeks = sortedWeeks.slice(-4);

    return lastFourWeeks.map((weekKey, index) => ({
        name: index === lastFourWeeks.length - 1 ? 'This Week' : `Week ${index + 1}`,
        income: weeklyData[weekKey].income,
        expenses: weeklyData[weekKey].expenses,
    }));
}

/**
 * Calculates a financial health score based on savings rate over the last 30 days.
 */
export function calculateHealthScore(transactions: Transaction[]): number {
    if (transactions.length === 0) {
        return 0;
    }

    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);

    const recentTransactions = transactions.filter(t => new Date(t.date) >= thirtyDaysAgo);

    const incomeLast30Days = recentTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const expensesLast30Days = recentTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    if (incomeLast30Days === 0) {
        // No income: score is 25 if no spending, 0 if there is spending.
        return expensesLast30Days > 0 ? 0 : 25;
    }

    const savingsRate = (incomeLast30Days - expensesLast30Days) / incomeLast30Days;
    
    let score: number;

    if (savingsRate >= 0.3) { // Excellent: Saving 30% or more
        // Scale from 80 to 100.
        score = 80 + Math.min((savingsRate - 0.3) / 0.7, 1) * 20; // Max score at 100% savings rate
    } else if (savingsRate >= 0.1) { // Good: Saving between 10% and 30%
        // Scale from 60 to 80
        score = 60 + ((savingsRate - 0.1) / 0.2) * 20;
    } else if (savingsRate >= 0) { // Okay: Saving between 0% and 10%
        // Scale from 50 to 60
        score = 50 + (savingsRate / 0.1) * 10;
    } else { // Needs Improvement: Spending more than earning
        // Scale from 0 to 50. A -1 savings rate (spending 2x income) hits 0.
        score = Math.max(0, 50 * (1 + savingsRate));
    }
    
    return Math.floor(Math.max(0, Math.min(100, score)));
}