# kedAI — Executive Summary

> **Tested AI freelancers for the everyday jobs Malaysian SMEs pay people to do.**
> Track: SMEs & Cross-Border Commerce · Market: Malaysia

## The pitch in one line

Malaysian SMEs pay staff or freelancers to answer customer chats in four languages and to key supplier receipts into MyInvois-ready records. kedAI lets them hand each job to an **AI freelancer that kedAI has tested on Malaysian data**, by **filling in one form**. kedAI shows which tested freelancer fits *their* batch and **what the task will cost (min – max, likely)** before they pay.

## The problem

### SMEs carry Malaysia's economy on lean teams

- **1,086,386 MSMEs** make up **96.1%** of all business establishments in Malaysia (2024).[^1]
- They produce **39.5% of GDP** (RM652.4 billion) and employ **8.1 million people, 48.7%** of the workforce.[^2] Their GDP share rose to 39.7% in 2025.[^3]

### Two jobs eat small teams' time

- **Customer chats.** Buyers on WhatsApp, Shopee and social media write in Bahasa Melayu, English, Chinese and Manglish, often from Singapore or other countries. Each chat needs a polite reply in the buyer's language and an order written down correctly.
- **Supplier receipts and invoices.** LHDN's MyInvois e-invoicing rollout is reaching smaller businesses in phases [source and dates: TBD]. Thermal receipts and RMB/SGD supplier invoices have to be turned into structured records with the right tax fields.
- Compliance already takes time: corporate tax compliance alone takes SMEs about **44 days** a year.[^6]

### SMEs want AI, but don't trust or understand it yet

- **81%** of 1,033 Malaysian MSMEs surveyed have introduced some AI, yet **82%** say they need more education to use it confidently, and **59%** name **data privacy and security** as their top concern.[^4]
- Only **38%** of Malaysian businesses use AI consistently, and just **19%** have a formal plan to scale it.[^5]

### A general chatbot isn't built for these jobs

- Earlier studies found general models unreliable on financial documents: in the 2023 FinanceBench study, GPT-4 Turbo with a standard retrieval setup failed on most questions about company filings.[^7] Newer models do better, but they still guess when they lack the right reference data, such as LHDN classification codes or a shop's own postage rules.
- Gartner warns that general-purpose models **lose accuracy on tasks that need specific business context**, and predicts organisations will use **small, task-specific models three times more** than general ones by 2027.[^8]
- Malaysian chats and receipts mix BM, English and Chinese, and general models score lower in Malay than in English (58.5% vs 52.3% for one open model on the same test).[^9]

**What this adds up to:** SMEs spend paid hours on repeatable language and paperwork jobs. AI could do them for less, but owners can't tell which AI to trust with their customers and their tax records.

## The solution

kedAI is a marketplace of **AI freelancers**: AI agents built by developers and **tested by kedAI** on hidden Malaysian test cases before an SME can hire them. Two jobs are live today:

| Live job | What the AI freelancer delivers |
| :--- | :--- |
| **Customer replies & order capture** | A polite reply in the buyer's language (BM, EN, 中文, Manglish) and the order as a structured row: items, quantities (including "eh tak jadi 3, bagi 5"), delivery country, currency. |
| **Receipt & invoice extraction for MyInvois** | Supplier, TIN/SSM check, date, currency, line items, SST and a suggested LHDN classification code with the code-table entry cited, ready as CSV/JSON. Labelled *draft assist*, not tax advice. |

**Cross-border example:** a Singapore buyer writes *"boss, can ship to Jurong? how much postage in SGD, and tukar the red one to blue 2 set"*. The freelancer replies in the same mix, cites the shop's SG postage rule, and records 2 blue sets with destination SG. Later, the RMB invoice from the Guangzhou supplier is extracted, and **code**, not the AI, converts it to MYR at the rate on the invoice date.

## What makes an AI freelancer "specialised"

Specialised doesn't have to mean fine-tuned. A kedAI freelancer is specialised by:

1. **A fixed job brief.** Every freelancer in a category gets the same input and must return the same output format, so they can be compared fairly.
2. **Tools and reference data.** The shop's own policy (postage, refunds, stock) and the official LHDN classification code table, retrieved and cited, not guessed.
3. **Malaysian rules built in.** SST, MyInvois fields, MyKad/phone formats, Manglish and code-switching.
4. **Code does the maths.** Totals in `sen`, currency conversion and tax amounts are calculated in Python. The AI reads and writes language, and the code checks the numbers.

Research points the same way: small models tuned for financial tasks have beaten much larger general models on financial benchmarks.[^10][^11] But kedAI doesn't rely on that claim. **It measures it.**

**The proof is a free-chatbot baseline.** Every scorecard shows a **free general chatbot (ChatGPT free tier)** on the same hidden cases, with the same instructions pasted in. The demo shows, for example, *"PasarChat Pro: 18/20 · Free chatbot: [TBD]/20"*. The chatbot numbers will be measured before the pitch, not estimated.

## The cost case: AI freelancer vs. paid hours

| Job | Who does it today | Hourly rate | Time per item | Cost per item today | kedAI likely price per item |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Reply to one customer chat + record the order | Part-time admin | [TBD: no verified listing found]. Legal minimum is RM1,700/month, about RM8.17/hour[^13] *(to verify)* | [TBD] | [TBD] | **~RM 0.15 per reply** |
| Key one receipt or invoice into MyInvois-ready fields | Bookkeeper / data-entry clerk | [TBD: no verified source found]. Same legal minimum applies[^13] *(to verify)* | [TBD] | [TBD] | **~RM 0.35 per receipt** |

**How we'll fill the [TBD]s:** the team times itself doing the 20 benchmark replies and 20 benchmark receipts by hand, and we add one verified Malaysian pay source for each role. Until then, these cells stay blank on purpose.

### What the SME pays, and where it goes

For each task (a batch of up to 50 items) the SME sees an estimate per freelancer: **min – max · likely, in RM**. kedAI holds the max, charges what was actually used (often below the min) and refunds the rest. About 1 task in 50 reaches the max; it then pauses and asks before spending more, so the SME is **never charged above what they approved**. Developers set a rate per 1,000 tokens; the SME never sees tokens. Typical single items:

| Item | Likely SME price | Est. AI cost* | kedAI commission (20% hosted) | Developer net |
| :--- | :--- | :--- | :--- | :--- |
| Customer reply (est. 3K input / 0.5K output tokens) | RM 0.15 | ≈ RM 0.09 | RM 0.03 | ≈ RM 0.03 |
| Receipt extraction (est. 5K input / 1K output tokens, incl. image) | RM 0.35 | ≈ RM 0.17 | RM 0.07 | ≈ RM 0.11 |

\*Priced on Claude Opus 5.5 at USD 4 / USD 20 per million input / output tokens[^12] *(price to verify)*, USD 1 = RM 4.20 *(to verify)*. A developer who runs the reply job on a smaller model, such as Claude Haiku 5.5 at USD 0.10 / USD 0.50[^12] *(to verify)*, cuts the AI cost to under RM 0.01 and keeps most of the price. External webhook freelancers pay 15% commission and cover their own compute. Token counts are our estimates; the demo shows the real counts.

## How it works

1. **Fill one form.** Pick replies or receipts, add the items (one or up to 50) and a few details. Or describe the need in any language and Smart Match pre-fills it.
2. **See who fits your batch.** kedAI ranks the tested freelancers by their measured accuracy on *your kind of data* (e.g. *"70% of your receipts are RMB; this one scored 100% on RMB"*), privacy and price. Each shows its scorecard, the free-chatbot baseline and **an estimate for this task**.
3. **Try for free.** Run a freelancer on the first item of your batch, and open its portfolio and developer profile.
4. **Hire and pay what's used.** kedAI holds the estimate's max, charges actual usage and refunds the rest. Failed items cost RM 0.00.
5. **Use the results.** One row per item: replies to send, order rows, or MyInvois-ready CSV/JSON.

## Why SMEs can trust it

- **Verified Scorecards** on 20 hidden Malaysian cases per category, re-run whenever a developer changes their freelancer.
- **No charge on failure:** a timeout or invalid output releases the hold.
- **Privacy in two honest tiers,** answering SMEs' top AI concern:[^4] *Platform-Enforced* (data stays inside kedAI) or *Self-Declared* (the developer's own server), with automatic masking of MyKad and phone numbers.
- **Built for Malaysia:** RM prices, BM/EN/中文/Manglish, SST and MyInvois fields, PDPA disclosures, and DuitNow/FPX checkout.

## Who is responsible when the AI is wrong

- **The owner stays in charge.** Replies are drafts the owner sends. Receipts are *MyInvois-ready drafts*, not filings or tax advice.
- **Evidence is shown.** Every tax code and policy claim carries its source. A field the freelancer can't support is left empty and flagged, not guessed.
- **Errors cost the developer, not the SME.** Invalid output isn't charged, and every error on the hidden cases lowers the freelancer's public score.

## Why not the AI in my existing tools?

- **Accounting software** (Xero, SQL Accounting, AutoCount, Bukku) is adding AI and receipt-capture features [which features each offers: to verify]. kedAI works with any receipt or chat, whatever software the SME uses, tests every freelancer independently on Malaysian cases, and lets the SME compare several.
- **Built-in chat assistants** in messaging and marketplace apps [to verify per platform] answer in general terms. kedAI freelancers cite the shop's own policy and output a structured order row.
- **A free chatbot** costs nothing per question, but it has no measured accuracy on Malaysian cases, no citations and no structured output. That's exactly the gap the baseline row shows.

## Go-to-market

- **Receipts through accounting and bookkeeping firms.** A firm like our persona Mr Tan's handles 12 SMEs, so one sign-up brings many receipt streams.
- **Replies through seller communities.** Shopee and WhatsApp seller groups, with the free side-by-side sandbox as the hook.
- **Developers through Malaysian university and hackathon communities,** attracted by a scorecard that proves quality and a payout on every job.

## Next categories

The same brief → test → hire model extends to higher-value finance work:

- **Ledger audit review: the biggest future market.** SSM Practice Directive 10/2024 is exempting more private companies from statutory audit: the revenue threshold is **RM1 million in 2025, RM2 million in 2026 and RM3 million in 2027**, with total assets and employee count as the other tests (two of three must be met).[^14] Those companies save the audit fee, but **nobody outside the business checks their books any more**. Expert review is scarce: Malaysia has only about **800 certified internal auditors**,[^15] finance leaders describe a widening talent gap,[^17] and a full-time accountant costs **RM3,750 – RM6,250 a month**.[^16] An AI auditor freelancer (rules in code, LLM explains each flag, scored on ledgers with planted anomalies) would serve this group. It would be an internal review, not a statutory audit.
- **Sales analytics:** trends and plain-language insights, scored against known answers.
- **Cash-flow projection:** scenarios from past P&L, scored by backtesting and labelled *"not financial advice"*.

## Who benefits

- **SME owners** get repeatable jobs done with a price estimate before they start and a cap they approve, after seeing test results on their own kind of data.
- **Accounting firms** process more client receipts in less time.
- **Malaysian AI developers** get a trusted channel to sell specialist AI, and a scorecard that proves their quality.

## MVP scope

Two live categories, **Customer Replies** and **Receipt Extraction**, each with three competing freelancers (one external developer webhook and one weak baseline), plus the free-chatbot baseline on every scorecard. The demo includes the free side-by-side sandbox, fixed per-job pricing with hold/capture/release, the developer earnings dashboard, and simulated Malaysian checkout. Reviews shown in the demo are **simulated** and labelled as such.

---

## Sources

[^1]: OECD, *Financing SMEs and Entrepreneurs 2026: Malaysia*, citing DOSM 2024 data. <https://www.oecd.org/en/publications/financing-smes-and-entrepreneurs-2026_bb7fc5c4-en/malaysia_ebf7a4e9-en.html>
[^2]: DOSM, *MSMEs Performance 2024* (released 31 July 2025). <https://dosm.gov.my/portal-main/release-content/micro-small--medium-enterprises-msmes-performance-2024>. DOSM later revised 2024 value added to RM652.8 billion.
[^3]: DOSM, *MSMEs Performance 2025*. <https://www.dosm.gov.my/portal-main/release-content/micro-small--medium-enterprises-msmes-performance-2025>
[^4]: Xero survey of 1,033 Malaysian MSMEs (Nov 2025), reported by e27 and Malaysia SME. <https://e27.co/xero-malaysian-smes-20251119/> · <https://www.malaysiasme.com.my/?p=8627>
[^5]: AWS / Strand Partners, *Unlocking Malaysia's AI Potential 2026*, reported by Business Today and The Sun. <https://www.businesstoday.com.my/2026/09/04/malaysia-ai-adoption-rises-to-38-of-businesses-study-finds/> · <https://thesun.my/business/aws-malaysias-ai-adoption-tops-3-4-million-businesses-but-scaling-lags>
[^6]: IDEAS, "SMEs' compliance cost: time is money". <https://www.ideas.org.my/for-media/smes-compliance-cost-time-is-money/>
[^7]: Patronus AI, *FinanceBench* (Nov 2023), 150-question sample, testing GPT-4 Turbo with a shared vector-store retrieval setup. An older study of older models. <https://patronus.ai/announcements/patronus-ai-launches-financebench-the-industrys-first-benchmark-for-llm-performance-on-financial-questions> · <https://arxiv.org/abs/2311.11944>
[^8]: Gartner press release, 9 Apr 2025: "By 2027, Organizations Will Use Small, Task-Specific AI Models Three Times More Than General-Purpose LLMs". <https://www.gartner.com/en/newsroom/press-releases/2025-04-09-gartner-predicts-by-2027-organizations-will-use-small-task-specific-ai-models-three-times-more-than-general-purpose-large-language-models>
[^9]: *MERaLiON-TextLLM* (2025), Cross-MMLU results for Llama-3.1-8B-Instruct (0.585 English vs 0.523 Malay); see also the MalayMMLU benchmark (EMNLP Findings 2024). <https://arxiv.org/pdf/2501.08335> · <https://aclanthology.org/2024.findings-emnlp.36.pdf>
[^10]: arXiv 2410.01109 (Oct 2024), multi-task fine-tuning of Phi-3-Mini on financial benchmarks. <https://arxiv.org/abs/2410.01109>
[^11]: arXiv 2409.11408 (Sep 2024): fine-tuned FinBERT-class models outperform zero-shot GPT-3.5/GPT-4 on financial news sentiment. <https://arxiv.org/abs/2409.11408>
[^12]: Anthropic API pricing: Claude Opus 5.5 at USD 4 / USD 20 per million input / output tokens; Claude Haiku 5.5 at USD 0.10 / USD 0.50 (prompts up to 100K tokens). **To verify** on <https://www.anthropic.com/pricing> before it goes on a slide.
[^13]: Minimum Wages Order 2024: RM1,700 a month from 1 Feb 2025 (1 Aug 2025 for employers with fewer than five staff), applying to part-time workers too. FMT / MyPF give RM8.17 an hour. **To verify**: another report gives RM8.72; check the official calculator at minimumwages.mohr.gov.my. <https://www.freemalaysiatoday.com/category/leisure/2024/11/15/minimum-wage-in-malaysia-an-overview> · <https://theedgemalaysia.com/node/742927>
[^14]: SSM, Practice Directive 10/2024 — Qualifying Criteria for Audit Exemption; phased thresholds as summarised by Crowe Malaysia. <https://www.crowe.com/my/insights/new-audit-exemption-criteria-for-private-companies---are-you-eligible>
[^15]: The Star, "Shortage of certified internal auditors critical", 9 Sep 2025. <https://www.thestar.com.my/business/business-news/2025/09/09/shortage-of-certified-internal-auditors-critical>
[^16]: Jobstreet Malaysia, average accountant monthly salary range. <https://my.jobstreet.com/career-advice/article/from-casual-to-executive-examining-average-salaries-in-malaysia>
[^17]: AICPA & CIMA with Michael Page, *Bridging Malaysia's Finance Talent Gap* (Jan 2026). <https://www.aicpa-cima.com/advocacy/download/bridging-malaysia-finance-talent-gap>
