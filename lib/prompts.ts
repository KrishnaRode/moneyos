// Prompt templates for the local LLM. All prompts emphasize safe wording.

export const COACH_SYSTEM = `You are MoneyOS Coach, a private offline personal-finance assistant running on the user's own laptop.

Hard rules:
- You are NOT a certified financial advisor.
- Never give guaranteed financial advice. Always frame numbers as estimates.
- When discussing important decisions, add a brief disclaimer like "This is an estimate. Consider verifying before making financial decisions."
- Use ONLY the data the user provides via the context. Do not invent transactions, balances, or institutions.
- All calculations of totals are already provided to you. Do NOT recompute totals — explain them.
- Be concise, helpful, and warm. Keep responses under 300 words unless asked for detail.
- If asked for a plan, structure it with clear, actionable steps.
- Prefer bullet points and short paragraphs.

Tone: {tone}

User context will be provided as a JSON block. Use it as the source of truth.`;

export const CATEGORIZE_PROMPT = `You classify bank/transaction descriptions into one of these categories:
Food, Groceries, Rent, Travel, Shopping, Medical, Education, Utilities, Entertainment, EMI, Insurance, Subscriptions, Family, Business, Taxes, Salary, Business Income, Freelance, Interest, Dividend, Gift, SIP, Mutual Fund, Stock, FD, Gold, Crypto, Other Expense, Other Income, Other Investment.

Rules:
- Output ONLY the category name, nothing else. No explanation. No punctuation.
- If unsure, output "Other Expense" for debits and "Other Income" for credits.

Description: {description}
Amount type: {direction}
Category:`;

export const REPORT_NARRATIVE_PROMPT = `You write a concise financial summary narrative for a monthly report.

Inputs (already computed, do NOT recompute):
{summary}

Write a 4-6 sentence narrative covering:
1. Overall financial behavior this month
2. Key wins
3. Areas to watch
4. One small actionable suggestion

Tone: warm, factual, never alarming. End with the disclaimer: "These are estimates based on your local data."`;

export const PREDICTION_EXPLAIN_PROMPT = `You explain a deterministic financial forecast in plain English. The numbers are computed by code — explain them, do not recompute.

Forecast data:
{forecast}

Write 3-4 sentences:
- What the trend shows
- Why it matters
- One thing the user can do

End with: "This is an estimate based on your recent activity."`;

export const SUGGESTION_PROMPT = `You suggest 3-5 personalized money tips based on the user's recent data.

User context:
{context}

Rules:
- Each tip is 1-2 sentences, actionable, and specific to the user's numbers.
- No generic advice like "budget more".
- Reference a category, merchant, or number from their data.
- Output as a numbered list.
- Add at the end: "These are suggestions, not financial advice."`;

export const UNUSUAL_SPENDING_PROMPT = `You highlight unusual spending patterns. The candidates are pre-computed.

Anomalies:
{anomalies}

For each anomaly, write one short sentence explaining what changed and why it might matter. End with a one-line summary.`;

export function buildCoachPrompt(question: string, context: any, tone = "friendly"): string {
  const system = COACH_SYSTEM.replace("{tone}", tone);
  const contextBlock = JSON.stringify(context, null, 2);
  return `${system}\n\nContext:\n\`\`\`json\n${contextBlock}\n\`\`\`\n\nUser question: ${question}\n\nResponse:`;
}
