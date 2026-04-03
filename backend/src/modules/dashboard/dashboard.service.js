const Groq = require('groq-sdk');
const { prisma } = require('../../config/db');

const createdBySelect = {
  id: true,
  name: true,
  email: true,
  role: true,
};

function serializeRecord(row) {
  if (!row) return row;
  const out = { ...row };
  if (out.amount !== undefined && out.amount !== null) {
    out.amount = Number(out.amount);
  }
  return out;
}

async function getSummary() {
  const baseWhere = { isDeleted: false };

  const [incomeSum, expenseSum, totalRecords, byCategory, recentRecords] =
    await Promise.all([
      prisma.financialRecord.aggregate({
        where: { ...baseWhere, type: 'INCOME' },
        _sum: { amount: true },
      }),
      prisma.financialRecord.aggregate({
        where: { ...baseWhere, type: 'EXPENSE' },
        _sum: { amount: true },
      }),
      prisma.financialRecord.count({ where: baseWhere }),
      prisma.financialRecord.groupBy({
        by: ['category'],
        where: baseWhere,
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.financialRecord.findMany({
        where: baseWhere,
        orderBy: { date: 'desc' },
        take: 5,
        include: {
          createdBy: { select: createdBySelect },
        },
      }),
    ]);

  const totalIncome = Number(incomeSum._sum.amount ?? 0);
  const totalExpenses = Number(expenseSum._sum.amount ?? 0);
  const netBalance = totalIncome - totalExpenses;

  const byCategoryMapped = byCategory.map((c) => ({
    category: c.category,
    total: Number(c._sum.amount ?? 0),
    count: c._count._all,
  }));

  return {
    totalIncome,
    totalExpenses,
    netBalance,
    totalRecords,
    byCategory: byCategoryMapped,
    recentRecords: recentRecords.map(serializeRecord),
  };
}

async function getThisAndLastMonthExpenses() {
  const now = new Date();
  const startThis = new Date(now.getFullYear(), now.getMonth(), 1);
  const startLast = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endLast = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const [thisMonth, lastMonth] = await Promise.all([
    prisma.financialRecord.aggregate({
      where: {
        isDeleted: false,
        type: 'EXPENSE',
        date: { gte: startThis },
      },
      _sum: { amount: true },
    }),
    prisma.financialRecord.aggregate({
      where: {
        isDeleted: false,
        type: 'EXPENSE',
        date: { gte: startLast, lte: endLast },
      },
      _sum: { amount: true },
    }),
  ]);

  return {
    thisMonthExpenses: Number(thisMonth._sum.amount ?? 0),
    lastMonthExpenses: Number(lastMonth._sum.amount ?? 0),
  };
}

async function getTrends(periodQuery) {
  const period = periodQuery === 'weekly' ? 'weekly' : 'monthly';

  const rows =
    period === 'weekly'
      ? await prisma.$queryRaw`
        SELECT
          TO_CHAR(DATE_TRUNC('week', "date"), 'YYYY-MM-DD') AS "period",
          COALESCE(SUM(CASE WHEN type = 'INCOME'::"RecordType" THEN amount::numeric ELSE 0 END), 0)::float8 AS income,
          COALESCE(SUM(CASE WHEN type = 'EXPENSE'::"RecordType" THEN amount::numeric ELSE 0 END), 0)::float8 AS expenses
        FROM "FinancialRecord"
        WHERE "isDeleted" = false
        GROUP BY DATE_TRUNC('week', "date")
        ORDER BY MIN("date")
      `
      : await prisma.$queryRaw`
        SELECT
          TO_CHAR(DATE_TRUNC('month', "date"), 'YYYY-MM') AS "period",
          COALESCE(SUM(CASE WHEN type = 'INCOME'::"RecordType" THEN amount::numeric ELSE 0 END), 0)::float8 AS income,
          COALESCE(SUM(CASE WHEN type = 'EXPENSE'::"RecordType" THEN amount::numeric ELSE 0 END), 0)::float8 AS expenses
        FROM "FinancialRecord"
        WHERE "isDeleted" = false
        GROUP BY DATE_TRUNC('month', "date")
        ORDER BY MIN("date")
      `;

  const data = rows.map((r) => ({
    period: r.period,
    income: Number(r.income),
    expenses: Number(r.expenses),
    net: Number(r.income) - Number(r.expenses),
  }));

  return { period, data };
}

async function getAiSummary() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    const err = new Error('AI summary unavailable');
    err.statusCode = 503;
    err.details = 'GROQ_API_KEY is not set';
    throw err;
  }

  const groq = new Groq({ apiKey });

  const summaryBase = await getSummary();
  const { thisMonthExpenses, lastMonthExpenses } = await getThisAndLastMonthExpenses();
  const summaryData = {
    ...summaryBase,
    thisMonthExpenses,
    lastMonthExpenses,
  };

  const prompt = `You are a financial analyst assistant. Analyze this financial data and write exactly 3 sentences.
Sentence 1: State the current net balance and whether the person is in surplus or deficit.
Sentence 2: Compare this month's spending to last month's — say how much more or less was spent.
Sentence 3: Give one specific actionable tip based on the highest expense category.
Financial data: ${JSON.stringify(summaryData)}
Respond with only the 3 sentences. No headers, no bullet points, no markdown.`;

  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
    });
    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) {
      const err = new Error('AI summary unavailable');
      err.statusCode = 503;
      err.details = 'Groq returned an empty response';
      throw err;
    }
    return {
      summary: text,
      generatedAt: new Date().toISOString(),
    };
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('Groq AI summary error:', e);
    const err = new Error('AI summary unavailable');
    err.statusCode = 503;
    err.details = e.message || String(e);
    throw err;
  }
}

async function chatWithAssistant(messages, _userId) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    const err = new Error('Chat unavailable');
    err.statusCode = 503;
    err.details = 'GROQ_API_KEY is not set';
    throw err;
  }

  const summary = await getSummary();
  const groq = new Groq({ apiKey });

  const systemPrompt = `You are a personal finance assistant for FinanceOS. You ONLY answer questions about the user's financial data, spending habits, budgeting, savings, and money management. If asked anything unrelated to finance or the user's account, respond with: "I can only help with finance and account-related questions."

Current user financial context:
- Total Income: ₹${summary.totalIncome}
- Total Expenses: ₹${summary.totalExpenses}
- Net Balance: ₹${summary.netBalance}
- Top categories: ${JSON.stringify(summary.byCategory?.slice(0, 5) || [])}

Be concise, specific, and reference the user's actual numbers when relevant.`;

  const safeMessages = (Array.isArray(messages) ? messages : [])
    .filter(
      (m) =>
        m &&
        typeof m === 'object' &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string',
    )
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));

  const groqMessages = [{ role: 'system', content: systemPrompt }, ...safeMessages];

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: groqMessages,
      max_tokens: 400,
      temperature: 0.7,
    });
    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      const err = new Error('Chat unavailable');
      err.statusCode = 503;
      err.details = 'Empty response from model';
      throw err;
    }
    return content.trim();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('Groq chat error:', e);
    const err = new Error('Chat unavailable');
    err.statusCode = 503;
    err.details = e.message || String(e);
    throw err;
  }
}

module.exports = {
  getSummary,
  getTrends,
  getAiSummary,
  chatWithAssistant,
};
