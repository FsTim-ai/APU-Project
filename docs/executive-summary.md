# kedAI — Executive Summary

> **Stop paying freelancer rates for work an AI can do — hire a tested AI freelancer instead.**
> Track: SMEs & Cross-Border Commerce · Market: Malaysia

## The pitch in one line

Malaysian SMEs pay freelancers and firms **hundreds to thousands of ringgit per job** for audit checks, data analysis and financial forecasts. kedAI lets them hand the same job to a tested AI freelancer for **an estimated RM 30 – RM 60**, delivered in minutes rather than days.

## The problem

### SMEs carry Malaysia's economy on lean teams

- **1,086,386 MSMEs** make up **96.1%** of all business establishments in Malaysia (2024).[^1]
- They produce **39.5% of GDP** (RM652.4 billion) and employ **8.1 million people, 48.7%** of the workforce.[^2] Their GDP share rose to 39.7% in 2025.[^3]

### Expert work is expensive, so SMEs buy it one job at a time

- A full-time accountant costs **RM3,750 – RM6,250 a month**.[^4] Few small firms can justify that for work they need a few times a year, so they hire freelancers or firms per job instead.
- Those jobs are not cheap either:

| Job | What SMEs pay today |
| :--- | :--- |
| Professional review of the books | A small company's first-year audit typically costs **RM1,500 – RM2,500**.[^5] |
| Data analysis | Experienced local freelance data professionals charge **RM80 – RM280 an hour**,[^6] so an 8–16 hour analysis costs **RM640 – RM4,480**. |
| Financial forecast | A financial forecast is sold as a **USD 200 (≈ RM840)** add-on on Upwork.[^7] |

- Talent is also scarce. Malaysia has **only about 800 certified internal auditors**,[^8] and finance leaders describe a widening finance talent gap.[^9] Compliance takes up much of the staff time that's left: corporate tax compliance alone takes SMEs about **44 days** a year.[^10]

### Fewer SMEs will have an outside expert check their books

- SSM Practice Directive 10/2024 is exempting more private companies from statutory audit. The revenue threshold is **RM1 million in 2025, RM2 million in 2026 and RM3 million in 2027**, with total assets and employee count as the other two tests (a company qualifies by meeting two of the three).[^11]
- Those companies save the audit fee, but nobody outside the business reviews their numbers any more, unless they pay for it separately.

### SMEs want AI, but don't trust or understand it yet

- **81%** of 1,033 Malaysian MSMEs surveyed have introduced some AI, yet **82%** say they need more education to use it confidently, and **59%** name **data privacy and security** as their top concern.[^12]
- Only **38%** of Malaysian businesses use AI consistently, and just **19%** have a formal plan to scale it.[^13]

### General-purpose AI is the wrong tool for specialist work

- An SME owner who skips the freelancer and asks a general chatbot instead gets unreliable answers. In the FinanceBench study, GPT-4 Turbo with a standard retrieval setup **failed on 81% of financial questions** about company filings.[^15]
- Gartner warns that general-purpose models **lose accuracy on tasks that need specific business context**. It predicts that by 2027 organisations will use **small, task-specific models at least three times more** than general-purpose ones.[^16]
- Language adds another gap. Malaysian business data mixes Bahasa Melayu, English and Chinese, and general models score lower in Malay than in English: one open model scored 58.5% in English but 52.3% in Malay on the same test.[^17]

**What this adds up to:** SMEs keep paying freelancer rates for repeatable analytical work. AI could do that work for a fraction of the cost, but owners don't know which AI tools to trust with their financial data.

## The solution

kedAI is a marketplace of **AI freelancers**: AI agents, built by developers and tested by kedAI, that **replace the freelancer** on the jobs an SME would otherwise outsource.

The idea came from three jobs SMEs regularly pay freelancers for, and these are the first categories we launch with:

| Launch job | What the AI freelancer delivers |
| :--- | :--- |
| **Auditing** | Reviews a general ledger or bank statement and flags anomalies, duplicates, missing documents and SST/MyInvois mismatches. |
| **Data analytics** | Turns sales or operations data into trends, top performers, charts and plain-language insights. |
| **Financial projection** | Builds revenue and cash-flow forecasts from past P&L data, with best, base and worst-case scenarios. |

The platform isn't limited to these three. Any job with a clear brief, input files and a deliverable that can be checked fits the same model, and developers can publish AI freelancers for new categories as demand appears.

## Why specialist AI freelancers beat general AI on cost and accuracy

kedAI's freelancers are **tuned for one job**, not general chatbots. The research consistently shows that specialising a model makes it both more accurate and cheaper to run:

| Finding | What it shows |
| :--- | :--- |
| 25 small (7B) models fine-tuned for specific tasks **matched or beat GPT-4** on 25 of 27 tasks, by 4–15%, and each cost **under USD 8** to fine-tune.[^18] | Tuning for one task beats a far larger general model |
| A model **700× smaller** than Google's 540B PaLM outperformed it after being trained on that one task (770M vs 540B parameters).[^19] | Size isn't what matters for a narrow job |
| A 3.8B model fine-tuned on financial tasks **surpassed GPT-4o** on financial benchmark accuracy,[^20] and small fine-tuned finance models beat GPT-4 at classifying financial news.[^22] | It holds for finance work specifically |
| Running a small model can be **10–30× cheaper** than running a very large one.[^21] | Specialist models cost less per job |

**What this means for kedAI:** the marketplace rewards specialisation on both fronts. The Verified Scorecard measures accuracy on Malaysian test data, and the token price measures cost. A developer who tunes a smaller model for, say, SST-aware ledger audits scores higher **and** quotes lower than a general-purpose wrapper. Competition pushes prices down and accuracy up over time.

## The cost case: AI freelancer vs. human freelancer

The SME pays for the tokens the AI model uses, at the developer's rate. To show what that means in ringgit, we estimated token usage per job, priced it on Anthropic's current top-tier model (Claude Opus 5.5: USD 4 per million input tokens, USD 20 per million output tokens),[^14] and added a **5× developer margin** on top of the raw AI cost.

| Job (typical SME size) | Est. tokens (in / out) | Raw AI cost | SME price with 5× margin | Freelancer / firm today | Saving |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Audit review** of 12 months' ledger (~2,000 lines) | 400K / 50K | ≈ RM 11 | **≈ RM 55** | RM 1,500 – 2,500 | **96 – 98%** |
| **Sales analysis** of 12 months' data | 250K / 30K | ≈ RM 7 | **≈ RM 34** | RM 640 – 4,480 | **95 – 99%** |
| **Financial projection**, 24 months' P&L, 3 scenarios | 150K / 40K | ≈ RM 6 | **≈ RM 29** | ≈ RM 840 | **≈ 97%** |

Even if our token estimates are **3× too low**, every job stays below RM 170, still a fraction of the freelancer price. Turnaround drops from days or weeks to minutes.

These figures are deliberately conservative: they assume every job runs on a top-tier **general** model. A specialist freelancer built on a smaller tuned model would cost less still. Anthropic's smallest current model, for example, is priced **40× lower** per input token than its top-tier model (USD 0.10 vs USD 4 per million).[^14]

*Assumptions: USD 1 = RM 4.20; input tokens include the agent re-reading data across several reasoning steps; the 8–16 hour analysis length is our estimate. The kedAI demo will report real token counts for each job so these numbers can be checked live.*

## How it works

1. **Brief the job.** The SME fills in a short form for the job type and uploads files (Excel, CSV or PDF). Every freelancer in a category gets the same brief, so they can be compared fairly.
2. **Compare freelancers.** Each AI freelancer shows a Verified Scorecard, reviews from SMEs and a portfolio of sample deliverables.
3. **Try for free.** The SME runs 2–3 freelancers side by side on a built-in Malaysian sample dataset before paying.
4. **Get a price range.** Before a real job starts, kedAI estimates the lowest and highest token usage and shows the cost in RM (e.g. *RM 28 – RM 55*), based on the developer's rate per 1,000 tokens.
5. **Receive the deliverable.** The report appears in the app and can be downloaded as PDF or Excel.

## Why SMEs can trust it

- **Verified Scorecards, measured per job:** the share of planted anomalies caught in hidden Malaysian test ledgers (auditing), accuracy against known answers (analytics), and forecast error when backtested on past data (projection).
- **No surprise bills:** if a job gets close to the top of its price range, it pauses and asks the SME before spending more. If the SME stops, they pay only for tokens already used and keep the partial report.
- **Privacy in two honest tiers,** which answers the top AI concern SMEs report:[^12] *Platform-Enforced* (the data stays inside kedAI) or *Self-Declared* (the developer's own server), with automatic masking of MyKad numbers, phone numbers and bank account numbers.
- **Built for Malaysia:** prices in RM, SST and MyInvois checks, reports in BM, English and Chinese, PDPA disclosures, and DuitNow/FPX checkout.

## Who benefits

- **SME owners and finance managers** cut what they spend on freelance analytical work by over 90%, get results in minutes, and agree to the price range before the job starts.
- **Malaysian AI developers** get a trusted channel to sell specialist AI to SMEs, and a scorecard that proves their quality.

## MVP scope

The demo covers the three launch categories end to end, each with competing AI freelancers. It includes the free side-by-side trial, price-range quotes with pause-and-approve, in-app reports with PDF/Excel export, a live token-cost readout per job, and simulated Malaysian checkout.

> **Guardrail:** kedAI's auditing is an *internal review and audit-preparation* service. It does not replace a statutory audit by a licensed auditor.

---

## Sources

[^1]: OECD, *Financing SMEs and Entrepreneurs 2026: Malaysia*, citing DOSM 2024 data. <https://www.oecd.org/en/publications/financing-smes-and-entrepreneurs-2026_bb7fc5c4-en/malaysia_ebf7a4e9-en.html>
[^2]: DOSM, *MSMEs Performance 2024* (released 31 July 2025). <https://dosm.gov.my/portal-main/release-content/micro-small--medium-enterprises-msmes-performance-2024>. DOSM later revised 2024 value added to RM652.8 billion.
[^3]: DOSM, *MSMEs Performance 2025*. <https://www.dosm.gov.my/portal-main/release-content/micro-small--medium-enterprises-msmes-performance-2025>
[^4]: Jobstreet Malaysia, average accountant monthly salary range. <https://my.jobstreet.com/career-advice/article/from-casual-to-executive-examining-average-salaries-in-malaysia>
[^5]: Mishu, *A Full Guide to Annual Company Maintenance Costs in Malaysia* (startup first-year audit fee). <https://mishu.my/?p=14458>
[^6]: Second Talent, *Data Scientist rate card — Malaysia* (RM80–RM280/hour for local clients); Twine estimates a mid-level analyst day rate of RM695–RM940. <https://www.secondtalent.com/developer-rate-card/data-scientist-malaysia/> · <https://www.twine.net/find/data-analysts/my/shah-alam>
[^7]: Upwork, business plan service listing with a "Financial Forecast" add-on at USD 200. <https://www.upwork.com/services/product/consulting-hr-high-impact-business-plan-proposal-1751095031063977984>
[^8]: The Star, "Shortage of certified internal auditors critical", 9 Sep 2025. <https://www.thestar.com.my/business/business-news/2025/09/09/shortage-of-certified-internal-auditors-critical>
[^9]: AICPA & CIMA with Michael Page, *Bridging Malaysia's Finance Talent Gap* (Jan 2026). <https://www.aicpa-cima.com/advocacy/download/bridging-malaysia-finance-talent-gap>
[^10]: IDEAS, "SMEs' compliance cost: time is money". <https://www.ideas.org.my/for-media/smes-compliance-cost-time-is-money/>
[^11]: SSM, Practice Directive 10/2024 — Qualifying Criteria for Audit Exemption; phased thresholds as summarised by Crowe Malaysia. <https://www.crowe.com/my/insights/new-audit-exemption-criteria-for-private-companies---are-you-eligible>
[^12]: Xero survey of 1,033 Malaysian MSMEs (Nov 2025), reported by e27 and Malaysia SME. <https://e27.co/xero-malaysian-smes-20251119/> · <https://www.malaysiasme.com.my/?p=8627>
[^13]: AWS / Strand Partners, *Unlocking Malaysia's AI Potential 2026*, reported by Business Today and The Sun. <https://www.businesstoday.com.my/2026/09/04/malaysia-ai-adoption-rises-to-38-of-businesses-study-finds/> · <https://thesun.my/business/aws-malaysias-ai-adoption-tops-3-4-million-businesses-but-scaling-lags>
[^14]: Anthropic API pricing: Claude Opus 5.5 at USD 4 / USD 20 per million input / output tokens; Claude Haiku 5.5 at USD 0.10 / USD 0.50. <https://www.anthropic.com/pricing>
[^15]: Patronus AI, *FinanceBench* (Nov 2023), 150-question sample; the 81% failure rate is for GPT-4 Turbo with a shared vector-store retrieval setup. <https://patronus.ai/announcements/patronus-ai-launches-financebench-the-industrys-first-benchmark-for-llm-performance-on-financial-questions> · <https://arxiv.org/abs/2311.11944>
[^16]: Gartner press release, 9 Apr 2025: "By 2027, Organizations Will Use Small, Task-Specific AI Models Three Times More Than General-Purpose LLMs". <https://www.gartner.com/en/newsroom/press-releases/2025-04-09-gartner-predicts-by-2027-organizations-will-use-small-task-specific-ai-models-three-times-more-than-general-purpose-large-language-models>
[^17]: *MERaLiON-TextLLM* (2025), Cross-MMLU results for Llama-3.1-8B-Instruct (0.585 English vs 0.523 Malay); see also the MalayMMLU benchmark (EMNLP Findings 2024). <https://arxiv.org/pdf/2501.08335> · <https://aclanthology.org/2024.findings-emnlp.36.pdf>
[^18]: Predibase, *LoRA Land* (Feb 2024; vendor-run evaluation) and technical report arXiv 2405.00732. <https://thesequence.substack.com/p/guest-post-lora-land-25-fine-tuned> · <https://arxiv.org/abs/2405.00732>
[^19]: Google Research, *Distilling Step-by-Step* (ACL Findings 2023), ANLI benchmark. <https://research.google/blog/distilling-step-by-step-outperforming-larger-language-models-with-less-training-data-and-smaller-model-sizes/>
[^20]: arXiv 2410.01109 (Oct 2024), multi-task fine-tuning of Phi-3-Mini on financial benchmarks. <https://arxiv.org/abs/2410.01109>
[^21]: NVIDIA Research, *Small Language Models are the Future of Agentic AI* (2025), and NVIDIA developer blog. <https://arxiv.org/abs/2506.02153> · <https://developer.nvidia.com/blog/how-small-language-models-are-key-to-scalable-agentic-ai>
[^22]: arXiv 2409.11408 (Sep 2024): fine-tuned FinBERT-class models outperform zero-shot GPT-3.5/GPT-4 on financial news sentiment. <https://arxiv.org/abs/2409.11408>
