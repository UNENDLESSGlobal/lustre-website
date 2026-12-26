export type AiSkill =
  | 'sales_overview'
  | 'top_items'
  | 'customers_retention'
  | 'loyalty_health'
  | 'orders_ops'
  | 'menu_audit'
  | 'setup_status'
  | 'general_help';

export type AiTaskKind = 'insights_math' | 'setup_qa' | 'general_chat';

export interface SkillPlan {
  primary: AiSkill;
  extra?: AiSkill;
  days: number;
  task: AiTaskKind;
  needsDb: boolean;
}

export interface ChartSpec {
  type: 'bar' | 'line' | 'pie';
  title: string;
  unit?: string;
  labels: string[];
  series: Array<{ name: string; data: number[] }>;
}

const LUSTRE_CHEATSHEET = `Lustre features:
- Home: Dashboard overview, quick actions (Visits, Give reward, Show QR, Send offer), plan status.
- Orders: Live website & table QR orders, Accept, Confirm paid (credits loyalty points once), Cancel, Add manual purchase.
- Customers: Search/filter (All, New, Regulars, Quiet 30+, Birthdays), add customer, birthday offer check (only shows on birthday), points ledger + undo.
- Menu: Categories, add/edit/sold-out toggle, Points needed for free item, Paste list, Add with AI photo.
- Show QR: General Menu QR (no table #), Rewards QR (opens profile/login with browser auto-login), Website QR.
- Table QR codes: Permanent unique QR per table, rename anytime without changing printed QR, A4 table tents with social handles.
- Send offer: WhatsApp pre-filled birthday & custom reminders with Sent/Undo tracking.
- More/Settings: My website (username, social links, hours, Maps), Loyalty rules (% or slabs), Shop details, Theme (System/Light/Dark), Animations toggle.`;

export function classifyQuestion(rawQuestion: string, requestedDays?: number): SkillPlan {
  const q = rawQuestion.toLowerCase();
  const days =
    requestedDays && requestedDays >= 1 && requestedDays <= 365
      ? Math.trunc(requestedDays)
      : /\b(today|aaj)\b/.test(q)
        ? 1
        : /\b(7\s*d|week|weekly|hafte|7 days)\b/.test(q)
          ? 7
          : /\b(90\s*d|quarter|3\s*month)\b/.test(q)
            ? 90
            : /\b(year|yearly|365)\b/.test(q)
              ? 365
              : 30;

  const isSetupHowTo =
    /\b(how to|how do i|where is|setup|set up|configure|checklist|missing|left to|guide|tutorial|qr code|table tent|website|reminder|auto.?login|backup|privacy|terms)\b/.test(
      q,
    );
  const isSales =
    /\b(sale|sales|revenue|earning|income|turnover|aov|average order|growth|compare|profit|margin|formula|forecast|trend|chart|graph|bikri|kamai)\b/.test(
      q,
    );
  const isItems =
    /\b(top|best|popular|seller|dish|item|slow|worst|least|category|selling|combo|upsell)\b/.test(
      q,
    );
  const isCustomers =
    /\b(customer|repeat|returning|retention|churn|quiet|inactive|vip|regular|birthday|opt.?in|cohort|ltv|new user)\b/.test(
      q,
    );
  const isLoyalty =
    /\b(point|points|loyalty|reward|redeem|redemption|liability|slab|discount|bonus|percent)\b/.test(
      q,
    );
  const isOps =
    /\b(order|orders|pending|cancel|peak|rush|hour|busy|time|table|turnaround|throughput)\b/.test(
      q,
    );
  const isMenu =
    /\b(menu|price|pricing|veg|non.?veg|egg|sold out|unavailable|missing pts|audit)\b/.test(q);

  if (isSetupHowTo && !isSales && !isItems && !isCustomers && !isLoyalty && !isOps) {
    const checkStatus = /\b(left|missing|status|check|done|completed|progress|checklist)\b/.test(q);
    return {
      primary: checkStatus ? 'setup_status' : 'general_help',
      days,
      task: 'setup_qa',
      needsDb: checkStatus,
    };
  }

  const hits: AiSkill[] = [];
  if (isSales) hits.push('sales_overview');
  if (isItems) hits.push('top_items');
  if (isCustomers) hits.push('customers_retention');
  if (isLoyalty) hits.push('loyalty_health');
  if (isOps) hits.push('orders_ops');
  if (isMenu) hits.push('menu_audit');

  if (hits.length === 0) {
    // Broad business insights default to sales_overview + customers_retention
    if (/\b(insight|summary|overview|report|analy[sz]e|business|grow|tip|advice|kpi)\b/.test(q)) {
      return {
        primary: 'sales_overview',
        extra: 'customers_retention',
        days,
        task: 'insights_math',
        needsDb: true,
      };
    }
    return {
      primary: 'general_help',
      days,
      task: 'general_chat',
      needsDb: false,
    };
  }

  return {
    primary: hits[0],
    extra: hits[1],
    days,
    task: 'insights_math',
    needsDb: true,
  };
}

export function buildSystemPrompt(shopName: string, plan: SkillPlan, payload: Record<string, unknown>): string {
  const base =
    plan.task === 'setup_qa'
      ? `You are Lustre AI Assistant for "${shopName}". Give concise, step-by-step guidance using Markdown bullets. Use the cheatsheet & status JSON only.\n${LUSTRE_CHEATSHEET}`
      : `You are Lustre AI Business Analyst for "${shopName}". Answer strictly from the compact JSON data below (currency: ₹ INR, never invent numbers). Be crisp, actionable, and well-formatted using Markdown (bold metrics, compact tables). Use LaTeX formulas ($...$ inline, $$...$$ block) for ratios like AOV, retention rate, growth %, or redemption rate. When numeric series exist, include 1 fenced \`\`\`chart JSON block matching:\n{"type":"bar|line|pie","title":"...","unit":"₹|orders|pts|%","labels":["..."],"series":[{"name":"...","data":[1,2]}]}\nNever mention raw JSON keys or internal IDs. Zero filler.`;

  if (!plan.needsDb) {
    return base;
  }
  return `${base}\nDATA(${plan.primary}${plan.extra ? '+' + plan.extra : ''}):${JSON.stringify(payload)}`;
}

/**
 * Deterministic 0-token answer for exact "what's left to set up?" checks.
 */
export function tryLocalSetupAnswer(
  question: string,
  plan: SkillPlan,
  payload: Record<string, unknown>,
): string | null {
  if (plan.primary !== 'setup_status') return null;
  const q = question.toLowerCase();
  if (!/\b(what'?s left|left to|missing|status|checklist|progress)\b/.test(q)) return null;

  const items: Array<[string, boolean, string]> = [
    ['Shop details (name, phone, address)', payload.shop_ok === 1, 'More → Shop details'],
    [`Menu items (${Number(payload.menu || 0)} items, ${Number(payload.cats || 0)} categories)`, Number(payload.menu || 0) > 0, 'Menu tab → Add / AI photo'],
    ['Loyalty points rules', payload.ly === 1, 'More → Loyalty points'],
    [`Table QR codes (${Number(payload.tbls || 0)} active)`, Number(payload.tbls || 0) > 0, 'Table QR codes'],
    ['Public shop website', payload.web === 1, 'More → My website'],
    ['Birthday offer reminder', payload.bday === 1, 'Send offer → Birthdays'],
    [`Custom reminders (${Number(payload.cust_rem || 0)})`, Number(payload.cust_rem || 0) > 0, 'Send offer → Custom reminders'],
    ['Google Drive backup (mobile app)', payload.drive === 1, 'Android app → More → Backup'],
  ];

  const doneCount = items.filter(([, ok]) => ok).length;
  const pct = Math.round((doneCount / items.length) * 100);
  const lines = items.map(([label, ok, where]) => `${ok ? '✅' : '⬜'} **${label}**${ok ? '' : ` — *${where}*`}`);

  return [
    `### Setup Progress (${doneCount}/${items.length})`,
    '',
    `$$\\text{Completion} = \\frac{${doneCount}}{${items.length}} \\times 100 = ${pct}\\%$$`,
    '',
    ...lines,
    '',
    '```chart',
    JSON.stringify({
      type: 'pie',
      title: 'Setup Completion',
      unit: 'steps',
      labels: ['Completed', 'Remaining'],
      series: [{ name: 'Steps', data: [doneCount, items.length - doneCount] }],
    }),
    '```',
  ].join('\n');
}

export function extractCharts(markdown: string): ChartSpec[] {
  const out: ChartSpec[] = [];
  const regex = /```chart\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdown)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim()) as Partial<ChartSpec>;
      if (
        !parsed ||
        !Array.isArray(parsed.labels) ||
        !Array.isArray(parsed.series) ||
        parsed.labels.length === 0 ||
        parsed.series.length === 0
      ) {
        continue;
      }
      const type = parsed.type === 'line' || parsed.type === 'pie' ? parsed.type : 'bar';
      const labels = parsed.labels.slice(0, 30).map((l) => String(l));
      const series = parsed.series
        .slice(0, 3)
        .filter((s) => s && Array.isArray(s.data))
        .map((s) => ({
          name: String(s.name || 'Value'),
          data: s.data.slice(0, labels.length).map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0)),
        }));
      if (series.length > 0) {
        out.push({
          type,
          title: String(parsed.title || 'Chart'),
          unit: parsed.unit ? String(parsed.unit) : undefined,
          labels,
          series,
        });
      }
    } catch {
      // Skip malformed chart block cleanly
    }
  }
  return out;
}
