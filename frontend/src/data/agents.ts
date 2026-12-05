/**
 * Sample marketplace catalogue (UI data only — kept separate from components).
 *
 * - Agents with `live` are REAL kedAI services: their scorecards come from the backend and they can be
 *   compared / rented through the simulated checkout.
 * - All other agents, creators, ratings and reviews are SAMPLE DATA for the prototype.
 * Money is in Malaysian Ringgit (RM).
 */
import type { IconName } from "@/components/Icon";

export type CategoryId = "business-ops" | "marketing-sales" | "finance" | "software-dev" | "data-analytics" | "customer-support" | "hr" | "productivity";
export type PricingModel = "free" | "subscription" | "usage" | "one-time";
export type Collection = "bestseller" | "new" | "trending" | "free" | "sme";

export interface Category { id: CategoryId; name: string; short: string; description: string; icon: IconName; tone: string }
export interface Plan { id: string; name: string; priceRm: number | null; period: "month" | "run" | "once" | null; blurb: string; features: string[]; limit: string; trialDays?: number; highlight?: boolean }
export interface Example { prompt: string; output: string }
export interface Review { author: string; role: string; rating: number; date: string; text: string }
export interface Agent {
  slug: string; name: string; tagline: string; problem: string; category: CategoryId; icon: IconName; hue: [string, string];
  creator: string; creatorVerified: boolean; rating: number; reviews: number; installs: number; createdAt: string;
  model: PricingModel; plans: Plan[]; capabilities: string[]; integrations: string[]; collections: Collection[];
  can: string[]; cannot: string[]; setup: string[]; examples: Example[]; reviewList: Review[]; faqs: { q: string; a: string }[];
  live?: { categorySlug: string; serviceSlug: string };
}

export const CATEGORIES: Category[] = [
  { id: "business-ops", name: "Business & Operations", short: "Operations", description: "Automate admin, scheduling and day-to-day running of the business.", icon: "briefcase", tone: "from-navy-700 to-navy-500" },
  { id: "marketing-sales", name: "Marketing & Sales", short: "Marketing", description: "Campaign copy, lead follow-ups and pipeline help.", icon: "megaphone", tone: "from-gold-600 to-gold-400" },
  { id: "finance", name: "Finance & Accounting", short: "Finance", description: "Receipts, cash flow and MyInvois-ready fields.", icon: "wallet", tone: "from-navy-800 to-navy-600" },
  { id: "software-dev", name: "Software Development", short: "Development", description: "Code review, debugging and everyday engineering tasks.", icon: "code", tone: "from-navy-900 to-navy-600" },
  { id: "data-analytics", name: "Data & Analytics", short: "Analytics", description: "Turn spreadsheets and exports into clear insights.", icon: "chart", tone: "from-gold-500 to-gold-700" },
  { id: "customer-support", name: "Customer Support", short: "Support", description: "Multilingual replies and ticket triage, 24/7.", icon: "headset", tone: "from-navy-600 to-navy-400" },
  { id: "hr", name: "Human Resources", short: "HR", description: "Resume screening and recruitment workflows.", icon: "users", tone: "from-gold-700 to-gold-500" },
  { id: "productivity", name: "Personal Productivity", short: "Productivity", description: "Notes, planning and personal assistants.", icon: "zap", tone: "from-navy-800 to-navy-500" },
];
export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>;

export const INTEGRATIONS = ["WhatsApp Business", "Shopee", "Gmail", "Slack", "Google Sheets", "Notion", "GitHub", "Zendesk", "HubSpot", "Xero", "SQL Accounting", "Telegram"];

const sub = (id: string, name: string, priceRm: number, blurb: string, limit: string, features: string[], extra: Partial<Plan> = {}): Plan =>
  ({ id, name, priceRm, period: "month", blurb, limit, features, ...extra });

const tiered = (base: number, unit: string, trialDays = 7): Plan[] => [
  sub("starter", "Starter", base, "For solo owners getting started.", `500 ${unit} / month`, [`500 ${unit} per month`, "1 workspace", "Email support"], { trialDays }),
  sub("pro", "Pro", Math.round(base * 2.2), "For growing teams.", `3,000 ${unit} / month`, [`3,000 ${unit} per month`, "5 team members", "Priority support", "Usage reports"], { highlight: true, trialDays }),
  sub("team", "Team", Math.round(base * 5), "For busy departments.", `15,000 ${unit} / month`, [`15,000 ${unit} per month`, "Unlimited members", "Custom integrations", "Audit log"], { trialDays }),
];

const FAQ = (name: string) => [
  { q: `Does ${name} need access to my accounts?`, a: "Only the integrations you connect. You choose which tools to link, and you can revoke access any time from your dashboard." },
  { q: "Can I cancel any time?", a: "Yes. Monthly plans can be cancelled before the next renewal date and stay active until the period ends. No cancellation fee." },
  { q: "Who can see my data?", a: "Each listing shows who processes your data and where. Review the privacy disclosure on this page before you connect real data." },
];

const REVIEW_POOL: Review[] = [
  { author: "Aisyah R.", role: "Owner, homeware shop (PJ)", rating: 5, date: "2026-10-12", text: "Setup took under 10 minutes and it already saves me about two hours a day." },
  { author: "Daniel T.", role: "Operations manager", rating: 5, date: "2026-09-28", text: "Clear outputs and honest about what it can't do. Exactly what we needed." },
  { author: "Farah N.", role: "Marketing lead", rating: 4, date: "2026-11-03", text: "Great value. I'd like more integrations, but support replied the same day." },
  { author: "Kevin L.", role: "Founder, trading SME (JB)", rating: 5, date: "2026-10-30", text: "Handles our BM/English/Mandarin mix better than anything we tried." },
  { author: "Siti H.", role: "Accountant", rating: 4, date: "2026-08-19", text: "Accurate on the clean documents; I still review the odd messy one by hand." },
];
const reviewsFor = (i: number): Review[] => [REVIEW_POOL[i % 5], REVIEW_POOL[(i + 2) % 5], REVIEW_POOL[(i + 3) % 5]];

type Seed = Omit<Agent, "reviewList" | "faqs" | "hue">;
const HUES: [string, string][] = [["#14213d", "#2a3d68"], ["#1d2d52", "#55688f"], ["#a35f12", "#d9a441"], ["#2a3d68", "#3b5080"], ["#7f490a", "#c08a2b"], ["#0b1426", "#1d2d52"], ["#3b5080", "#8793ad"], ["#a35f12", "#c08a2b"]];
const payg = (rm: number): Plan => ({ id: "payg", name: "Pay per use", priceRm: rm, period: "run", blurb: "Pay only for valid runs.", limit: "No monthly commitment", features: [`RM ${rm.toFixed(2)} per valid run`, "RM 0.00 charged if a run fails"] });

const SEEDS: Seed[] = [
  // ───────────── real kedAI services (live scorecards) ─────────────
  { slug: "myinvois-vision-rag", name: "MyInvois Vision+RAG Extractor", tagline: "Extract receipt & invoice fields with cited LHDN classification codes.",
    problem: "Typing supplier receipts into MyInvois by hand is slow, and wrong classification codes cause rework. This agent reads receipts (MYR, SGD, RMB) and drafts MyInvois-ready fields with a source for every code.",
    category: "finance", icon: "receipt", creator: "Arif Labs", creatorVerified: true, rating: 4.9, reviews: 186, installs: 2140, createdAt: "2026-07-02", model: "subscription", collections: ["bestseller", "trending", "sme"],
    plans: [sub("monthly", "Organisation plan", 59, "Shared by your whole team.", "300 runs / month", ["300 runs per month", "Cited LHDN codes", "CSV / JSON export", "Failed runs refund quota"], { highlight: true }), payg(0.35)],
    capabilities: ["Reads MYR, SGD and RMB receipts", "Suggests LHDN classification codes with citations", "Flags arithmetic mismatches for review", "Exports CSV / JSON"],
    integrations: ["SQL Accounting", "Google Sheets", "Xero"], live: { categorySlug: "myinvois-receipt-extraction", serviceSlug: "myinvois-vision-rag" },
    can: ["Draft MyInvois-ready fields from receipt text", "Cite the source for each suggested code", "Keep the original currency and flag conversion"],
    cannot: ["Submit anything to LHDN for you", "Give tax or legal advice", "Guarantee a code is correct — always review before submitting"],
    setup: ["Start a job: fill the job form with your receipts", "Paste receipt text in your workspace", "Review the draft fields and export"],
    examples: [{ prompt: "PERNIAGAAN BESI MAJU SDN BHD — Skru kayu 2 x RM25, Cat tembok 1 x RM100, SST 6%, Total RM159.00", output: "Supplier: Perniagaan Besi Maju Sdn Bhd · Subtotal RM150.00 · SST RM9.00 · Total RM159.00 · Lines: Code 004 (cited), Code 004 (cited)" }] },
  { slug: "docuscan-cross-border", name: "DocuScan Cross-Border API", tagline: "Bilingual CN/EN invoice extraction for Guangzhou & Singapore suppliers.",
    problem: "Cross-border supplier invoices arrive in two languages and three currencies. DocuScan structures them quickly, with your data handled by the seller's own servers.",
    category: "finance", icon: "globe", creator: "CyberAI Sdn Bhd", creatorVerified: true, rating: 4.6, reviews: 92, installs: 860, createdAt: "2026-06-18", model: "subscription", collections: ["sme"],
    plans: [sub("monthly", "Organisation plan", 45, "Shared by your whole team.", "300 runs / month", ["300 runs per month", "Bilingual CN/EN parsing", "PII masking available"], { highlight: true }), payg(0.25)],
    capabilities: ["Chinese + English invoice parsing", "RMB / SGD / MYR amounts", "Webhook-based processing", "Optional MyKad & phone masking"],
    integrations: ["Google Sheets", "Xero"], live: { categorySlug: "myinvois-receipt-extraction", serviceSlug: "docuscan-cross-border" },
    can: ["Extract totals, currency and supplier details", "Mask MyKad and phone numbers before sending"], cannot: ["Cite official sources (it does not use a knowledge base)", "Guarantee privacy beyond the seller's own declaration"],
    setup: ["Start a job from the job form", "Keep PII masking on", "Paste invoice text and review the output"],
    examples: [{ prompt: "GUANGZHOU HUAXING TRADING — Cotton fabric 4 x ¥180, Carton box 2 x ¥95, Total ¥910", output: "Currency: CNY (conversion to MYR required) · Subtotal ¥910.00 · 2 line items extracted" }] },
  { slug: "fastocr-lite", name: "FastOCR Lite", tagline: "Cheapest text-only receipt reader — no sources, review everything.",
    problem: "A low-cost baseline for simple receipts when you will check every field yourself.", category: "finance", icon: "box", creator: "BasicBot Studio", creatorVerified: true, rating: 3.7, reviews: 41, installs: 530, createdAt: "2026-04-11", model: "usage", collections: ["free"],
    plans: [payg(0.10)], capabilities: ["Plain text extraction", "Basic totals", "Fast responses"], integrations: ["Google Sheets"], live: { categorySlug: "myinvois-receipt-extraction", serviceSlug: "fastocr-lite" },
    can: ["Read simple receipts quickly"], cannot: ["Cite sources for tax codes", "Reliably keep SST breakdowns or foreign currencies", "Replace human review"],
    setup: ["Start a job from the job form", "Paste receipt text", "Check every field"], examples: [{ prompt: "Kedai besi — Skru 2 x 25.00, Cat 1 x 100.00, SST 6%, Total RM159.00", output: "Total may be returned without SST — verify manually." }] },
  { slug: "pasarchat-pro", name: "PasarChat Pro MY-SG", tagline: "Manglish-native customer replies with store-policy citations.",
    problem: "Customers message in BM, English, Mandarin or all three, and change their orders mid-chat. PasarChat replies in their language and turns the chat into a structured order.",
    category: "customer-support", icon: "headset", creator: "Lembah Digital Sdn Bhd", creatorVerified: true, rating: 4.9, reviews: 312, installs: 3980, createdAt: "2026-05-21", model: "subscription", collections: ["bestseller", "trending", "sme"],
    plans: [sub("monthly", "Organisation plan", 39, "Shared by your whole team.", "300 runs / month", ["300 runs per month", "Delivery fees cited from your policy", "Order JSON export"], { highlight: true }), payg(0.15)],
    capabilities: ["BM / EN / 中文 / Manglish replies", "Catches quantity corrections (“tak jadi 3, bagi 5”)", "MY–SG delivery fees cited from policy", "Structured order output"],
    integrations: ["WhatsApp Business", "Shopee", "Google Sheets"], live: { categorySlug: "multilingual-customer-replies", serviceSlug: "pasarchat-pro" },
    can: ["Draft a polite reply in the customer's language", "Extract items, quantities and destination", "Cite your delivery and refund policy"], cannot: ["Send messages by itself — you copy or connect it", "Process refunds or payments", "Answer questions your policy doesn't cover"],
    setup: ["Start a job from the job form", "Paste a customer chat", "Copy the reply and order data"],
    examples: [{ prompt: "Hi kak! nak order cawan kopi 3 set. eh tak jadi 3, bagi 5 set ya 😊 hantar JB boleh?", output: "Reply (BM): confirms 5 set · Order: cawan kopi × 5 (changed from 3) · Destination: MY" }] },
  { slug: "warungbot-webhook-v2", name: "WarungBot Webhook v2", tagline: "Fast and cheap third-party webhook for everyday replies.",
    problem: "A budget option for simple customer replies; it runs on the creator's own server.", category: "customer-support", icon: "lifebuoy", creator: "Arif Labs", creatorVerified: true, rating: 4.3, reviews: 128, installs: 1620, createdAt: "2026-03-09", model: "subscription", collections: ["sme"],
    plans: [sub("monthly", "Organisation plan", 29, "Shared by your whole team.", "300 runs / month", ["300 runs per month", "PII masking available"], { highlight: true }), payg(0.12)],
    capabilities: ["BM and English replies", "Order extraction", "Self-hosted by the creator"], integrations: ["WhatsApp Business", "Telegram"], live: { categorySlug: "multilingual-customer-replies", serviceSlug: "warungbot-webhook-v2" },
    can: ["Reply to simple order and delivery questions"], cannot: ["Cite policy sources", "Handle every Mandarin shipping question", "Guarantee privacy beyond the creator's declaration"],
    setup: ["Start a job from the job form", "Keep PII masking on", "Paste a chat and review the reply"], examples: [{ prompt: "Boss, order kek lapis 2 kotak can? tukar jadi 4 kotak lah", output: "Reply (BM) · Order: kek lapis × 4 (changed from 2)" }] },
  { slug: "quickreply-basic", name: "QuickReply Basic", tagline: "Simple single-prompt replies. Cheap, uncited, check before sending.",
    problem: "A very cheap starter for short, low-risk replies.", category: "customer-support", icon: "zap", creator: "BasicBot Studio", creatorVerified: true, rating: 3.5, reviews: 74, installs: 910, createdAt: "2026-02-14", model: "usage", collections: ["free"],
    plans: [payg(0.05)], capabilities: ["Short replies", "Basic order capture"], integrations: ["Telegram"], live: { categorySlug: "multilingual-customer-replies", serviceSlug: "quickreply-basic" },
    can: ["Draft short replies"], cannot: ["Track quantity corrections reliably", "Quote delivery fees from policy — it may guess", "Replace review"],
    setup: ["Start a job from the job form", "Paste a chat", "Review before sending"], examples: [{ prompt: "Hi order tudung 3 set, change to 5 set please", output: "May keep the original quantity — verify." }] },

  // ───────────── sample agents (prototype data) ─────────────
  { slug: "finpilot-ai", name: "FinPilot AI", tagline: "Analyze cash flow, categorize expenses, and generate financial reports automatically.",
    problem: "Month-end means hours of exporting, categorising and chasing numbers. FinPilot turns your bank and accounting exports into a clean cash-flow view and a draft report.",
    category: "finance", icon: "wallet", creator: "Nusantara Fintech Labs", creatorVerified: true, rating: 4.9, reviews: 428, installs: 5120, createdAt: "2026-08-05", model: "subscription", collections: ["bestseller", "trending", "sme"],
    plans: tiered(89, "transactions"), capabilities: ["Categorises expenses from CSV exports", "Cash-flow summary and trend notes", "Monthly report draft (PDF/Sheets)", "Flags unusual transactions"],
    integrations: ["Xero", "SQL Accounting", "Google Sheets"],
    can: ["Summarise and categorise the data you upload", "Draft a monthly report for you to review", "Highlight anomalies"], cannot: ["Move money or pay bills", "File taxes or give accounting advice", "Read bank accounts unless you connect a supported integration"],
    setup: ["Choose a plan", "Upload a CSV or connect an accounting integration", "Review the first report and adjust categories"],
    examples: [{ prompt: "Categorise this month's expenses and tell me where cash is tight.", output: "Top spend: Inventory 46%, Payroll 31%. Cash dips below RM 5,000 in week 3 — consider moving the supplier payment to week 4." }] },
  { slug: "supportflow-ai", name: "SupportFlow AI", tagline: "Resolve common customer questions, classify support tickets, and assist your support team.",
    problem: "Support queues fill with the same ten questions. SupportFlow answers them from your help centre and routes the rest to the right person.",
    category: "customer-support", icon: "lifebuoy", creator: "HelpDesk Collective", creatorVerified: true, rating: 4.8, reviews: 355, installs: 4470, createdAt: "2026-07-26", model: "subscription", collections: ["bestseller", "trending"],
    plans: tiered(129, "tickets"), capabilities: ["Answers from your help-centre articles", "Classifies and prioritises tickets", "Suggests replies for agents to approve", "Hands over to a human when unsure"],
    integrations: ["Zendesk", "Slack", "Gmail"],
    can: ["Draft answers using your own documents", "Tag, route and prioritise tickets"], cannot: ["Issue refunds or change orders without an integration and your approval", "Answer questions outside the documents you provide"],
    setup: ["Choose a plan", "Connect your help desk", "Upload help articles and set handover rules"],
    examples: [{ prompt: "Customer: where is my order #4821?", output: "Classified: Order status · Priority: normal · Draft reply asks for the tracking number and links the delivery policy." }] },
  { slug: "devmate-ai", name: "DevMate AI", tagline: "Review code, identify potential bugs, and accelerate everyday development tasks.",
    problem: "Code review is a bottleneck. DevMate reads pull requests, flags likely bugs and explains them in plain language so reviewers can focus on design.",
    category: "software-dev", icon: "code", creator: "Cyber Craft Studio", creatorVerified: true, rating: 4.7, reviews: 267, installs: 3310, createdAt: "2026-09-14", model: "subscription", collections: ["new", "trending"],
    plans: tiered(69, "reviews"), capabilities: ["Pull-request review comments", "Bug and edge-case spotting", "Test suggestions", "Explains unfamiliar code"],
    integrations: ["GitHub", "Slack"],
    can: ["Comment on pull requests you connect", "Suggest fixes and tests"], cannot: ["Merge or deploy code", "Guarantee it finds every bug", "Access private repos without your permission"],
    setup: ["Choose a plan", "Install the GitHub app on selected repos", "Pick review strictness"],
    examples: [{ prompt: "Review: function total(items){ return items.reduce((a,b)=>a+b.price) }", output: "Bug: reduce has no initial value — fails on an empty array and sums wrongly for objects. Suggest: reduce((a,b)=>a+b.price, 0)." }] },
  { slug: "marketmuse-ai", name: "MarketMuse AI", tagline: "Plan campaigns and write on-brand social posts in BM, English and Mandarin.",
    problem: "Posting consistently is hard for small teams. MarketMuse drafts a month of content that matches your tone and promotions.",
    category: "marketing-sales", icon: "megaphone", creator: "Kampung Creative", creatorVerified: false, rating: 4.6, reviews: 198, installs: 2760, createdAt: "2026-10-02", model: "subscription", collections: ["new", "sme"],
    plans: tiered(99, "posts"), capabilities: ["30-day content calendar", "Captions in BM / EN / 中文", "Campaign ideas for festive seasons", "Tone and brand-voice memory"],
    integrations: ["Notion", "Google Sheets"],
    can: ["Draft posts and campaign plans for your review"], cannot: ["Publish automatically", "Guarantee reach or sales results"],
    setup: ["Choose a plan", "Describe your brand and offers", "Approve the first calendar"],
    examples: [{ prompt: "Raya promo for a bakery, friendly tone, BM.", output: "Day 1: “Kuih raya segar dari ketuhar, tempah sebelum 15hb dapat diskaun 10%!” + 2 more variations." }] },
  { slug: "leadpilot-ai", name: "LeadPilot AI", tagline: "Qualify leads, draft follow-ups, and keep your pipeline moving.",
    problem: "Leads go cold when follow-ups slip. LeadPilot scores new leads and drafts timely follow-up messages for your sales team.",
    category: "marketing-sales", icon: "users", creator: "Bukit Bintang Digital", creatorVerified: true, rating: 4.5, reviews: 143, installs: 1980, createdAt: "2026-08-22", model: "subscription", collections: ["trending"],
    plans: tiered(119, "leads"), capabilities: ["Lead scoring from your criteria", "Follow-up drafts", "Meeting-note summaries", "Pipeline reminders"],
    integrations: ["HubSpot", "Gmail", "WhatsApp Business"],
    can: ["Score leads and draft messages for approval"], cannot: ["Contact prospects without your approval", "Guarantee conversions"],
    setup: ["Choose a plan", "Connect your CRM", "Define what a qualified lead looks like"],
    examples: [{ prompt: "Lead: 20-person logistics firm asked for pricing yesterday.", output: "Score 82/100 (company size fits, active intent). Draft follow-up proposes a 15-minute call this week." }] },
  { slug: "insightiq-ai", name: "InsightIQ", tagline: "Upload a spreadsheet, ask questions in plain language, get charts and insights.",
    problem: "Spreadsheets hold answers few people have time to dig out. InsightIQ explains what changed and why, with charts you can share.",
    category: "data-analytics", icon: "chart", creator: "DataKopi", creatorVerified: true, rating: 4.7, reviews: 221, installs: 2890, createdAt: "2026-06-30", model: "subscription", collections: ["bestseller"],
    plans: tiered(149, "questions"), capabilities: ["Plain-language questions on your data", "Charts and trend summaries", "Anomaly alerts", "Shareable reports"],
    integrations: ["Google Sheets", "Notion"],
    can: ["Analyse the datasets you upload or connect"], cannot: ["Fix poor-quality data on its own", "Replace a qualified analyst for high-stakes decisions"],
    setup: ["Choose a plan", "Upload a file or connect Sheets", "Ask your first question"],
    examples: [{ prompt: "Why did sales dip in October?", output: "Sales fell 12%, driven by two repeat customers pausing orders. Weekday sales were flat; weekends dropped 21%." }] },
  { slug: "hirewise-ai", name: "HireWise AI", tagline: "Screen resumes against your criteria and organise recruitment workflows.",
    problem: "Reading hundreds of resumes is slow and inconsistent. HireWise ranks candidates against criteria you define and explains each ranking.",
    category: "hr", icon: "users", creator: "TalentTree Labs", creatorVerified: true, rating: 4.4, reviews: 87, installs: 940, createdAt: "2026-10-18", model: "subscription", collections: ["new"],
    plans: tiered(79, "resumes"), capabilities: ["Criteria-based resume ranking", "Interview question suggestions", "Candidate summaries", "Pipeline tracking"],
    integrations: ["Gmail", "Notion"],
    can: ["Summarise and rank resumes using your stated criteria"], cannot: ["Make hiring decisions", "Remove the need for human review of every shortlist"],
    setup: ["Choose a plan", "Define the role criteria", "Upload resumes"],
    examples: [{ prompt: "Rank these 40 resumes for a store supervisor.", output: "Top 5 shortlisted with reasons (e.g. 3 yrs retail supervision, bilingual BM/EN). Review the full list before deciding." }] },
  { slug: "shopsage-ai", name: "ShopSage AI", tagline: "Write product descriptions and answer order enquiries for your online store.",
    problem: "Listing hundreds of products and answering the same order questions eats your day. ShopSage writes listings and drafts replies from your catalogue.",
    category: "business-ops", icon: "store", creator: "Pasar Digital", creatorVerified: true, rating: 4.6, reviews: 164, installs: 2240, createdAt: "2026-09-03", model: "subscription", collections: ["sme", "new"],
    plans: tiered(59, "listings"), capabilities: ["Product descriptions in BM / EN", "Order enquiry drafts", "SEO titles and tags", "Bulk catalogue import"],
    integrations: ["Shopee", "Google Sheets", "WhatsApp Business"],
    can: ["Generate listing copy and reply drafts from your catalogue"], cannot: ["Change prices or stock levels by itself", "Verify product claims — you do that"],
    setup: ["Choose a plan", "Import your catalogue", "Pick tone and language"],
    examples: [{ prompt: "Describe: stainless steel lunch box, 3 compartments.", output: "“Bekas makanan keluli tahan karat 3 petak — kekal segar, mudah dibersihkan, sesuai untuk bekal kerja dan sekolah.”" }] },
  { slug: "opscompass-ai", name: "OpsCompass", tagline: "One-time purchase SOP builder: turn how you work into step-by-step checklists.",
    problem: "Know-how lives in people's heads. OpsCompass interviews you and produces clear SOPs and checklists your team can follow.",
    category: "business-ops", icon: "layers", creator: "Rumah Process", creatorVerified: false, rating: 4.5, reviews: 59, installs: 720, createdAt: "2026-05-12", model: "one-time", collections: ["sme"],
    plans: [{ id: "once", name: "Lifetime licence", priceRm: 249, period: "once", blurb: "Pay once, use this version forever.", limit: "Unlimited SOPs; updates for 12 months", features: ["Unlimited SOP drafts", "Export to Docs / PDF", "12 months of updates"], highlight: true }],
    capabilities: ["Guided SOP interviews", "Checklist generation", "Version history", "Export to Docs"], integrations: ["Notion", "Google Sheets"],
    can: ["Draft SOPs from your answers"], cannot: ["Enforce the process in your team", "Audit compliance"],
    setup: ["Purchase the licence", "Start a guided interview", "Export and share"],
    examples: [{ prompt: "Document our end-of-day shop closing steps.", output: "8-step closing checklist: cash count → POS report → lights/aircond → … (editable)." }] },
  { slug: "taskbuddy-ai", name: "TaskBuddy", tagline: "A free planner that turns messy to-do lists into a realistic daily plan.",
    problem: "Long lists don't tell you what to do first. TaskBuddy prioritises and schedules your day.", category: "productivity", icon: "calendar", creator: "Mamak Labs", creatorVerified: false, rating: 4.4, reviews: 512, installs: 9800, createdAt: "2026-03-28", model: "free", collections: ["free", "trending"],
    plans: [{ id: "free", name: "Free", priceRm: 0, period: null, blurb: "Everything you need for personal use.", limit: "50 plans / month", features: ["50 daily plans per month", "Calendar export", "Community support"], highlight: true },
            sub("plus", "Plus", 12, "More plans and reminders.", "Unlimited plans", ["Unlimited plans", "Smart reminders", "Priority support"], { trialDays: 14 })],
    capabilities: ["Prioritises tasks", "Time-blocks your day", "Daily summaries"], integrations: ["Google Sheets", "Notion"],
    can: ["Plan your day from the list you give it"], cannot: ["Access your calendar unless you connect it", "Complete tasks for you"],
    setup: ["Create a free account", "Paste your task list", "Accept or adjust the plan"],
    examples: [{ prompt: "Reply to suppliers, fix website banner, invoice 3 clients, gym.", output: "9:00 invoices (money first) · 10:30 supplier replies · 14:00 banner fix · 18:00 gym." }] },
  { slug: "notewise-ai", name: "NoteWise", tagline: "Free meeting-notes agent: summaries, decisions and action items in seconds.",
    problem: "Nobody enjoys writing meeting minutes. NoteWise turns transcripts into decisions and owners.", category: "productivity", icon: "sparkles", creator: "Studio Senja", creatorVerified: false, rating: 4.2, reviews: 301, installs: 6200, createdAt: "2026-10-27", model: "free", collections: ["free", "new"],
    plans: [{ id: "free", name: "Free", priceRm: 0, period: null, blurb: "For individuals.", limit: "20 summaries / month", features: ["20 summaries per month", "Action-item extraction"], highlight: true }],
    capabilities: ["Summaries", "Action items with owners", "Decision log"], integrations: ["Notion", "Slack"],
    can: ["Summarise transcripts you paste or upload"], cannot: ["Join or record meetings by itself", "Guarantee attribution of who said what"],
    setup: ["Create a free account", "Paste a transcript", "Copy the summary"],
    examples: [{ prompt: "(transcript of a 30-minute planning meeting)", output: "3 decisions, 5 action items (owner + due date), 2 open questions." }] },
];

export const AGENTS: Agent[] = SEEDS.map((s, i) => ({ ...s, hue: HUES[i % HUES.length], reviewList: reviewsFor(i), faqs: FAQ(s.name) }));
export const AGENT_BY_SLUG = Object.fromEntries(AGENTS.map((a) => [a.slug, a])) as Record<string, Agent>;

// ---------- helpers ----------
export function priceLabel(a: Agent): { main: string; suffix: string } {
  if (a.live) return { main: "Priced per task", suffix: "" }; // verified freelancers: quote from the job form, no plans
  if (a.model === "free") return { main: "Free", suffix: "" };
  const best = [...a.plans].filter((p) => p.priceRm != null).sort((x, y) => x.priceRm! - y.priceRm!)[0];
  if (!best) return { main: "—", suffix: "" };
  const n = best.priceRm!;
  const main = n < 1 ? `RM ${n.toFixed(2)}` : `RM ${n.toLocaleString("en-MY")}`;
  return { main, suffix: best.period === "month" ? "/mo" : best.period === "run" ? "/run" : best.period === "once" ? " once" : "" };
}
/** Comparable numeric price used for filtering/sorting (monthly RM, or per-run ×300 for usage). */
export const priceValue = (a: Agent): number => {
  if (a.model === "free") return 0;
  const p = a.plans.filter((x) => x.priceRm != null).sort((x, y) => x.priceRm! - y.priceRm!)[0];
  if (!p) return 0;
  return p.period === "run" ? p.priceRm! * 100 : p.priceRm!;
};

export const MODEL_LABEL: Record<PricingModel, string> = { free: "Free", subscription: "Subscription", usage: "Pay per use", "one-time": "One-time" };
export const COLLECTIONS: { id: Collection; label: string }[] = [
  { id: "bestseller", label: "Best sellers" }, { id: "new", label: "New launches" }, { id: "trending", label: "Trending" },
  { id: "free", label: "Free to try" }, { id: "sme", label: "Popular with SMEs" },
];
export const SUGGESTED_SEARCHES = ["Automate customer support", "Analyze business finances", "Generate marketing content", "Build software faster"];
