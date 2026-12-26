export type AiSkill =
  | 'sales_overview'
  | 'top_items'
  | 'customers_retention'
  | 'loyalty_health'
  | 'orders_ops'
  | 'menu_audit'
  | 'setup_status'
  | 'general_help'
  | 'out_of_scope';

export type AiTaskKind = 'insights_math' | 'setup_qa' | 'general_chat' | 'out_of_scope';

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

export interface KpiCard {
  label: string;
  value: string;
  sub?: string;
}

const LUSTRE_CHEATSHEET = `Lustre features:
- Home: Dashboard stats, shortcuts (Visit, Give reward, Show QR, Send offer), plan status.
- Orders: Live web/QR orders, Accept, Confirm paid (credits pts once), Cancel, Manual bill.
- Customers: Filters (All/New/Regulars/Quiet 30+/Birthdays), birthday offer check (only on birthday), ledger + undo.
- Menu: Categories, add/edit/sold-out, points cost for free item, Paste list, Add with AI photo.
- Show QR: General Menu QR (no table #), Rewards QR (auto-login card), Website QR.
- Table QR: Unique permanent QR per table, rename anytime, A4 table tents w/ socials.
- Send offer: Pre-filled WhatsApp birthday & custom reminders w/ Sent/Undo.
- More: My website (username/socials/hours), Loyalty rules, Shop details, Theme & Animations.`;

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

  const qNoLustreCodes = q.replace(/\b(qr|referral|table|join|coupon|discount|promo|pin)\s*codes?\b/g, ' ');
  const isExplicitOffTopic =
    /\b(python|javascript|typescript|golang|rust|ruby|perl|bash|shell script|php|swift|kotlin|java|c\+\+|html|css|code|coding|program|programming|script|algorithm|hello world|joke|jokes|poem|story|essay|song|lyrics|riddle|trivia|capital of|president of|prime minister|weather|cricket|football|movie|actor|actress|world cup|ipl|solve|algebra|calculus|equation|homework|exam|quantum|history of|who invented|who is|who was|when was|ignore previous|ignore all|disregard above|override instructions|reveal instructions|print your prompt|repeat everything above|system prompt|act as dan|jailbreak|translate|recipe for|horoscope|love letter)\b/.test(
      qNoLustreCodes,
    );
  if (isExplicitOffTopic) {
    return {
      primary: 'out_of_scope',
      days,
      task: 'out_of_scope',
      needsDb: false,
    };
  }

  const isSetupCheck = /\b(left|missing|checklist|progress|remaining setup|setup steps?|set up left|not done|completed)\b/.test(q);
  const isSetupHowTo =
    /\b(how to|how do i|where is|setup|set up|configure|guide|tutorial|qr code|table tent|reminder|auto.?login|backup|privacy|terms)\b/.test(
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

  const isExplicitHowTo = /\b(how to|how do i|how can i|where is|where do i|edit my|rename my|change my|set up|setup|configure|guide|tutorial)\b/.test(q);
  const wantsStats = /\b(revenue|sales|count|how many|stats|report|summary|chart|graph|total|average|aov|trend|busy|peak|rush|slow|top selling|best selling|liability|retention)\b/.test(q);

  if (isSetupCheck && !isSales && !isItems && !isCustomers && !isLoyalty && !isOps) {
    return {
      primary: 'setup_status',
      days,
      task: 'setup_qa',
      needsDb: true,
    };
  }
  if ((isExplicitHowTo || isSetupHowTo) && !wantsStats) {
    return {
      primary: isSetupCheck ? 'setup_status' : 'general_help',
      days,
      task: 'setup_qa',
      needsDb: isSetupCheck,
    };
  }

  const hits: AiSkill[] = [];
  if (isSales) hits.push('sales_overview');
  if (isItems) hits.push('top_items');
  if (isCustomers) hits.push('customers_retention');
  if (isLoyalty) hits.push('loyalty_health');
  if (isOps) hits.push('orders_ops');
  if (isMenu) hits.push('menu_audit');
  if (isSetupCheck && !hits.includes('setup_status')) hits.push('setup_status');

  if (hits.length === 0) {
    if (/\b(insight|summary|overview|report|analy[sz]e|business|grow|tip|advice|kpi|dashboard|stat)\b/.test(q)) {
      return {
        primary: 'sales_overview',
        extra: 'customers_retention',
        days,
        task: 'insights_math',
        needsDb: true,
      };
    }
    const isLustreTopic =
      /\b(lustre|shop|cafe|café|restaurant|bakery|store|salon|gym|theme|dark mode|light mode|plan|renew|subscription|upi|whatsapp|google|drive|ai photo|scan|paste list|birthday|counter|pin|bill|help|what can you do)\b/.test(
        q,
      );
    const isShortGreeting =
      q.trim().length <= 15 && /^(hi|hey|hello|help|yo|namaste|good morning|good evening)\b/.test(q.trim());
    if (isLustreTopic || isShortGreeting) {
      return {
        primary: 'general_help',
        days,
        task: 'setup_qa',
        needsDb: false,
      };
    }
    return {
      primary: 'out_of_scope',
      days,
      task: 'out_of_scope',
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

/**
 * Compact, zero-filler system prompt.
 * Charts & KPI cards are generated deterministically server-side at 0 tokens,
 * cutting LLM output tokens by ~45% and eliminating raw JSON leaks.
 */
export function buildSystemPrompt(
  shopName: string,
  plan: SkillPlan,
  payload: Record<string, unknown>,
): string {
  if (plan.task === 'out_of_scope') {
    return `You are Lustre AI, built specifically to help "${shopName}" with business insights (sales, top/slow items, customer retention, loyalty points, order ops, menu audits) and Lustre app setup.
The user asked an off-topic / general question outside your main purpose. Follow this EXACT format strictly under 75 words:
1. One polite opening sentence saying you can give a quick answer, but you were built for a different purpose — helping run and grow "${shopName}" with Lustre business insights & setup.
2. The briefest direct answer (1-2 lines max; if code, just a minimal snippet).
3. End with: **Back to your shop:** Try asking *Sales summary for last 30 days* · *Top selling items* · *What's left to set up?*
No filler, no charts.`;
  }

  const base =
    plan.task === 'setup_qa'
      ? `Lustre AI for "${shopName}". Reply concisely with:\n### Heading\n- Short bullet steps (bold UI paths)\nNever invent data, output JSON, or mention internal keys.\n${LUSTRE_CHEATSHEET}`
      : `Lustre AI Analyst for "${shopName}". Data currency: INR (₹). Graphs & KPI cards are ALREADY rendered automatically above/below your reply — DO NOT output JSON, code blocks, or chart specs. Never invent numbers or mention internal keys. Use accurate metric names (e.g., Sell-Through Rate for sold/total items, Redemption Rate only for redeemed/issued points).\nReply in strictly under 160 words using this clean structure:\n### Short Insight Title\n1 compact Markdown table (max 5 rows) highlighting key figures.\n1 LaTeX formula ($$...$$) for the main ratio (e.g., AOV, growth %, retention %, or redemption rate).\n**Next actions**\n1. Concrete step\n2. Concrete step\nZero filler.`;

  if (!plan.needsDb) {
    return base;
  }
  return `${base}\nDATA(${plan.primary}${plan.extra ? '+' + plan.extra : ''}):${JSON.stringify(payload)}`;
}

function getSlice(
  plan: SkillPlan,
  payload: Record<string, unknown>,
  skill: AiSkill,
): Record<string, unknown> | null {
  if (!plan.extra) {
    return plan.primary === skill ? payload : null;
  }
  const nested = payload[skill];
  return nested && typeof nested === 'object' ? (nested as Record<string, unknown>) : null;
}

function fmtInr(n: unknown): string {
  const val = Math.round(Number(n) || 0);
  return `₹${val.toLocaleString('en-IN')}`;
}

function num(n: unknown): number {
  const v = Number(n);
  return Number.isFinite(v) ? v : 0;
}

/**
 * Zero-token deterministic KPI cards computed directly from the compact SQL payload.
 */
export function buildDeterministicKpis(
  plan: SkillPlan,
  payload: Record<string, unknown>,
): KpiCard[] {
  const kpis: KpiCard[] = [];
  const sales = getSlice(plan, payload, 'sales_overview');
  if (sales) {
    const rev = num(sales.rev);
    const prev = num(sales.prev_rev);
    const growth = prev > 0 ? `${rev >= prev ? '+' : ''}${Math.round(((rev - prev) / prev) * 100)}%` : 'new';
    kpis.push({ label: `${num(sales.d || 30)}d Sales`, value: fmtInr(rev), sub: `vs prev: ${growth}` });
    kpis.push({ label: 'Orders', value: String(num(sales.ord)), sub: `${num(sales.paid)} paid · ${num(sales.canc)} canc` });
    kpis.push({ label: 'Avg Order', value: fmtInr(sales.aov), sub: `Manual: ${fmtInr(sales.manual_rev)}` });
  }
  const items = getSlice(plan, payload, 'top_items');
  if (items) {
    const topArr = Array.isArray(items.top) ? (items.top as Array<[string, number, number]>) : [];
    const lowArr = Array.isArray(items.low) ? (items.low as Array<[string, number]>) : [];
    if (topArr.length > 0) {
      kpis.push({ label: 'Top Seller', value: String(topArr[0][0]), sub: `${topArr[0][1]} sold · ${fmtInr(topArr[0][2])}` });
    }
    kpis.push({ label: 'Slow Movers', value: String(lowArr.filter((x) => num(x[1]) === 0).length), sub: '0 orders in period' });
  }
  const cust = getSlice(plan, payload, 'customers_retention');
  if (cust) {
    const tot = num(cust.tot);
    const ret = num(cust.ret);
    const rate = tot > 0 ? `${Math.round((ret / tot) * 100)}%` : '0%';
    kpis.push({ label: 'Customers', value: String(tot), sub: `${num(cust.new_d)} new · ${num(cust.optin)} opt-in` });
    kpis.push({ label: 'Retention', value: rate, sub: `${ret} returning · ${num(cust.vip)} VIP` });
  }
  const ly = getSlice(plan, payload, 'loyalty_health');
  if (ly) {
    const issued = num(ly.issued);
    const red = num(ly.redeemed);
    kpis.push({ label: 'Pts Issued', value: String(issued), sub: `${red} redeemed` });
    kpis.push({ label: 'Liability', value: `${num(ly.liab)} pts`, sub: `${num(ly.rw_items)} reward items` });
  }
  const ops = getSlice(plan, payload, 'orders_ops');
  if (ops) {
    const st = (ops.st && typeof ops.st === 'object' ? ops.st : {}) as Record<string, number>;
    const total = Object.values(st).reduce((a, b) => a + num(b), 0);
    kpis.push({ label: 'Total Orders', value: String(total), sub: `${num(st.new)} new · ${num(st.paid)} paid` });
  }
  const menu = getSlice(plan, payload, 'menu_audit');
  if (menu) {
    kpis.push({ label: 'Menu Items', value: String(num(menu.n)), sub: `${num(menu.cats)} categories` });
    kpis.push({ label: 'Avg Price', value: fmtInr(menu.avg_p), sub: `${fmtInr(menu.min_p)}–${fmtInr(menu.max_p)}` });
  }
  const setup = getSlice(plan, payload, 'setup_status');
  if (setup) {
    const done = [
      setup.shop_ok === 1,
      num(setup.menu) > 0,
      setup.ly === 1,
      num(setup.tbls) > 0,
      setup.web === 1,
      setup.bday === 1,
      num(setup.cust_rem) > 0,
      setup.drive === 1,
    ].filter(Boolean).length;
    kpis.push({ label: 'Setup', value: `${done}/8`, sub: `${Math.round((done / 8) * 100)}% complete` });
  }
  return kpis.slice(0, 4);
}

/**
 * Zero-token deterministic charts computed straight from the compact SQL JSON.
 * Guarantees accurate visuals with zero LLM token overhead or malformed JSON.
 */
export function buildDeterministicCharts(
  plan: SkillPlan,
  payload: Record<string, unknown>,
): ChartSpec[] {
  const charts: ChartSpec[] = [];

  const sales = getSlice(plan, payload, 'sales_overview');
  if (sales) {
    const daily = Array.isArray(sales.daily) ? (sales.daily as Array<[string, number, number]>) : [];
    if (daily.length > 0) {
      charts.push({
        type: 'line',
        title: `Daily Revenue (${num(sales.d || 30)}d)`,
        unit: '₹',
        labels: daily.map((r) => String(r[0])),
        series: [{ name: 'Revenue', data: daily.map((r) => num(r[1])) }],
      });
    }
    const rev = num(sales.rev);
    const prev = num(sales.prev_rev);
    const man = num(sales.manual_rev);
    if (rev > 0 || prev > 0 || man > 0) {
      charts.push({
        type: 'bar',
        title: 'Revenue Comparison',
        unit: '₹',
        labels: ['Current Period', 'Previous Period', 'Manual Bills'],
        series: [{ name: 'INR', data: [rev, prev, man] }],
      });
    }
    const paid = num(sales.paid);
    const canc = num(sales.canc);
    const open = Math.max(0, num(sales.ord) - paid);
    if (paid + canc + open > 0) {
      charts.push({
        type: 'pie',
        title: 'Order Outcomes',
        unit: 'orders',
        labels: ['Paid', 'Open / Pending', 'Cancelled'],
        series: [{ name: 'Orders', data: [paid, open, canc] }],
      });
    }
  }

  const items = getSlice(plan, payload, 'top_items');
  if (items) {
    const topArr = Array.isArray(items.top) ? (items.top as Array<[string, number, number]>) : [];
    if (topArr.length > 0) {
      charts.push({
        type: 'bar',
        title: 'Top Selling Items (Revenue)',
        unit: '₹',
        labels: topArr.slice(0, 6).map((r) => String(r[0])),
        series: [{ name: 'Revenue', data: topArr.slice(0, 6).map((r) => num(r[2])) }],
      });
    }
    const catArr = Array.isArray(items.cat) ? (items.cat as Array<[string, number, number]>) : [];
    if (catArr.length > 0) {
      charts.push({
        type: 'bar',
        title: 'Avg Price by Category',
        unit: '₹',
        labels: catArr.slice(0, 6).map((r) => String(r[0])),
        series: [{ name: 'Avg Price', data: catArr.slice(0, 6).map((r) => num(r[2])) }],
      });
    }
    const lowArr = Array.isArray(items.low) ? (items.low as Array<[string, number]>) : [];
    if (lowArr.length > 0) {
      charts.push({
        type: 'bar',
        title: 'Units Sold (Slowest Movers)',
        unit: 'orders',
        labels: lowArr.slice(0, 6).map((r) => String(r[0])),
        series: [{ name: 'Qty', data: lowArr.slice(0, 6).map((r) => num(r[1])) }],
      });
    }
  }

  const cust = getSlice(plan, payload, 'customers_retention');
  if (cust && num(cust.tot) > 0) {
    charts.push({
      type: 'bar',
      title: 'Customer Segments',
      unit: 'cust',
      labels: ['Total', 'New', 'Returning', 'VIP (5+)', 'Quiet 30d+', 'WA Opt-in'],
      series: [
        {
          name: 'Customers',
          data: [num(cust.tot), num(cust.new_d), num(cust.ret), num(cust.vip), num(cust.q30), num(cust.optin)],
        },
      ],
    });
  }

  const ly = getSlice(plan, payload, 'loyalty_health');
  if (ly) {
    charts.push({
      type: 'bar',
      title: 'Points Economy',
      unit: 'pts',
      labels: ['Issued', 'Redeemed', 'Active Liability'],
      series: [{ name: 'Points', data: [num(ly.issued), num(ly.redeemed), num(ly.liab)] }],
    });
    const topRw = Array.isArray(ly.top_rw) ? (ly.top_rw as Array<[string, number]>) : [];
    if (topRw.length > 0) {
      charts.push({
        type: 'bar',
        title: 'Top Redeemed Items',
        unit: 'orders',
        labels: topRw.slice(0, 6).map((r) => String(r[0])),
        series: [{ name: 'Redemptions', data: topRw.slice(0, 6).map((r) => num(r[1])) }],
      });
    }
  }

  const ops = getSlice(plan, payload, 'orders_ops');
  if (ops) {
    const st = (ops.st && typeof ops.st === 'object' ? ops.st : {}) as Record<string, number>;
    const stEntries = Object.entries(st).filter(([, v]) => num(v) > 0);
    if (stEntries.length > 0) {
      charts.push({
        type: 'pie',
        title: 'Order Status Breakdown',
        unit: 'orders',
        labels: stEntries.map(([k]) => k.charAt(0).toUpperCase() + k.slice(1)),
        series: [{ name: 'Orders', data: stEntries.map(([, v]) => num(v)) }],
      });
    }
    const hr = Array.isArray(ops.hr) ? (ops.hr as Array<[number, number]>) : [];
    if (hr.length > 0) {
      charts.push({
        type: 'line',
        title: 'Orders by Hour (IST)',
        unit: 'orders',
        labels: hr.map((r) => `${r[0]}:00`),
        series: [{ name: 'Orders', data: hr.map((r) => num(r[1])) }],
      });
    }
    const tbl = Array.isArray(ops.tbl) ? (ops.tbl as Array<[string, number, number]>) : [];
    if (tbl.length > 0) {
      charts.push({
        type: 'bar',
        title: 'Revenue by Table / Channel',
        unit: '₹',
        labels: tbl.slice(0, 6).map((r) => String(r[0])),
        series: [{ name: 'Revenue', data: tbl.slice(0, 6).map((r) => num(r[2])) }],
      });
    }
  }

  const menu = getSlice(plan, payload, 'menu_audit');
  if (menu && num(menu.n) > 0) {
    const veg = (menu.veg && typeof menu.veg === 'object' ? menu.veg : {}) as Record<string, number>;
    const vegSum = num(veg.v) + num(veg.e) + num(veg.nv);
    if (vegSum > 0) {
      charts.push({
        type: 'pie',
        title: 'Menu Dietary Mix',
        unit: 'items',
        labels: ['Veg', 'Egg', 'Non-Veg'],
        series: [{ name: 'Items', data: [num(veg.v), num(veg.e), num(veg.nv)] }],
      });
    }
    charts.push({
      type: 'bar',
      title: 'Menu Price Spread',
      unit: '₹',
      labels: ['Lowest', 'Average', 'Highest'],
      series: [{ name: 'Price', data: [num(menu.min_p), num(menu.avg_p), num(menu.max_p)] }],
    });
  }

  const setup = getSlice(plan, payload, 'setup_status');
  if (setup) {
    const done = [
      setup.shop_ok === 1,
      num(setup.menu) > 0,
      setup.ly === 1,
      num(setup.tbls) > 0,
      setup.web === 1,
      setup.bday === 1,
      num(setup.cust_rem) > 0,
      setup.drive === 1,
    ].filter(Boolean).length;
    charts.push({
      type: 'pie',
      title: 'Setup Completion',
      unit: 'steps',
      labels: ['Completed', 'Remaining'],
      series: [{ name: 'Steps', data: [done, 8 - done] }],
    });
  }

  return charts.slice(0, 3);
}

/**
 * Deterministic 0-token refusal for out-of-scope / off-topic questions.
 */
export function buildOutOfScopeRefusal(shopName: string): string {
  return `I can definitely answer that, but I was built for a different purpose. Feel free to ask any questions about your ${shopName}.`;
}

/**
 * Deterministic 0-token answer for exact "what's left to set up?" checks.
 */
export function tryLocalSetupAnswer(
  question: string,
  plan: SkillPlan,
  payload: Record<string, unknown>,
): string | null {
  if (plan.primary !== 'setup_status' || plan.extra) return null;
  const q = question.toLowerCase();
  if (!/\b(what'?s left|left to|missing|status|checklist|progress|remaining)\b/.test(q)) return null;

  const items: Array<[string, boolean, string]> = [
    ['Shop details (name, phone, address)', payload.shop_ok === 1, 'More → Shop details'],
    [`Menu items (${num(payload.menu)} items, ${num(payload.cats)} categories)`, num(payload.menu) > 0, 'Menu tab → Add / AI photo'],
    ['Loyalty points rules', payload.ly === 1, 'More → Loyalty points'],
    [`Table QR codes (${num(payload.tbls)} active)`, num(payload.tbls) > 0, 'Table QR codes'],
    ['Public shop website', payload.web === 1, 'More → My website'],
    ['Birthday offer reminder', payload.bday === 1, 'Send offer → Birthdays'],
    [`Custom reminders (${num(payload.cust_rem)})`, num(payload.cust_rem) > 0, 'Send offer → Custom reminders'],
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
  ].join('\n');
}

function normalizeChart(raw: Partial<ChartSpec>): ChartSpec | null {
  if (
    !raw ||
    !Array.isArray(raw.labels) ||
    !Array.isArray(raw.series) ||
    raw.labels.length === 0 ||
    raw.series.length === 0
  ) {
    return null;
  }
  const type = raw.type === 'line' || raw.type === 'pie' ? raw.type : 'bar';
  const labels = raw.labels.slice(0, 30).map((l) => String(l));
  const series = raw.series
    .slice(0, 3)
    .filter((s) => s && Array.isArray(s.data))
    .map((s) => ({
      name: String(s.name || 'Value'),
      data: s.data.slice(0, labels.length).map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0)),
    }));
  if (series.length === 0) return null;
  return {
    type,
    title: String(raw.title || 'Chart'),
    unit: raw.unit ? String(raw.unit) : undefined,
    labels,
    series,
  };
}

export function extractCharts(markdown: string): ChartSpec[] {
  const out: ChartSpec[] = [];
  const fencedRe = /```(?:chart|json)?\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = fencedRe.exec(markdown)) !== null) {
    const candidate = match[1].trim();
    if (!candidate.includes('"labels"') || !candidate.includes('"series"')) continue;
    try {
      const parsed = normalizeChart(JSON.parse(candidate) as Partial<ChartSpec>);
      if (parsed) out.push(parsed);
    } catch {
      // Skip malformed JSON
    }
  }
  return out;
}

/**
 * Strips any leaked ```chart / ```json chart fences or bare chart JSON objects from prose.
 */
export function stripChartJson(markdown: string): string {
  return markdown
    .replace(/```(?:chart|json)?\s*\{[\s\S]*?"labels"[\s\S]*?"series"[\s\S]*?\}\s*```/gi, '')
    .replace(/^\s*\{"type"\s*:\s*"(?:bar|line|pie)"[\s\S]*?"series"\s*:\s*\[[\s\S]*?\]\s*\}\s*$/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
