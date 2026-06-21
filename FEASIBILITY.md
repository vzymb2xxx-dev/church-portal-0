# Feasibility Report — Church Management Product

**Date:** 2026-06-21

## Is church management software a viable product?

**Yes, but narrow.** The market exists, is underserved, and a G12-focused tool fills a real gap — but only for G12-structured churches, which is a small niche.

## Market reality

- **300k+ churches in the US alone.** Most use spreadsheets, paper, or legacy software they hate.
- **Existing tools:** ChurchCRM (free, PHP monolith, dated UI), Planning Center ($15–$275/mo, SaaS, good UX), Breeze ($50–$100/mo, simple), Church Community Builder (enterprise, expensive).
- **The gap:** None implement a discipleship hierarchy or structured spiritual growth pipeline. They're flat CRMs — member lists, group lists, donation logs. No "who's discipling who" graph. No growth-stage lifecycle.
- **G12 niche:** G12-structured churches (cell-group multiplication, 1 leader → 12 disciples) are a subset — mostly Pentecostal/charismatic networks in Latin America, Southeast Asia, and parts of Africa. Exact size is unknown but significant enough to sustain a focused product.

## Why this project is feasible as a product

| Factor | Assessment |
|--------|------------|
| **Real pain** | Pastors in G12 churches currently track discipleship trees on paper or spreadsheets. Digital tracking is a genuine need, not speculative. |
| **Clear differentiator** | Discipleship hierarchy + growth lifecycle is the feature no competitor has. This isn't "another church CRM" — it's "church CRM + discipleship intelligence." |
| **Low competition in niche** | G12-specific tooling is an empty space. No established player owns it. |
| **Solo-buildable MVP** | CRUD + hierarchy tree + growth tracking is achievable solo (already proven — Phases 1 & 3 are done). No exotic tech, no infra overhead. |
| **Free = adoption lever** | Open-source/free pricing removes the biggest barrier for small churches (budget). Planning Center and Breeze charge monthly; free tools win adoption at the bottom. |

## Why it's risky as a product

| Risk | Severity | Mitigation |
|------|----------|------------|
| **Niche too small for sustainability** | Medium | Start free/open-source. Revenue comes later (hosted version, premium features). If the niche can't sustain revenue, the project still serves its community. |
| **Church staff tech literacy** | High | Churches have volunteers and staff who struggle with any software. UX must be simpler than Planning Center, not just prettier. Form complexity = adoption death. |
| **Trust barrier — financial data** | High | Giving/tithe records are sensitive. Churches need to trust the tool before entering financial data. On-prem (Docker) helps; cloud-hosted raises trust questions. |
| **One church = one deployment** | Medium | Currently single-tenant (one church per instance). Multi-tenant adds complexity but is needed for a hosted/SaaS product. Don't build it until 3+ churches ask. |
| **Pastor churn = data orphan risk** | Low | When a pastor leaves, the system may go unused. Not a product risk, just a reality of church software — low retention by nature. |

## What makes church management different from generic CRM

1. **People stay forever.** Church membership isn't churn — people are members for decades. Data must handle long histories, not just recent activity.
2. **Volunteers, not employees.** No HR patterns. No salary tracking. Roles are relational (leader/disciple), not organizational (manager/subordinate).
3. **Spiritual data is sensitive.** Growth stage, baptism date, tithe amount — these are personal, not business. Privacy expectations are higher than B2B CRM.
4. **Sunday-driven rhythm.** Attendance peaks on weekends. Giving peaks on Sundays. UI should reflect this cadence (weekly views, not daily).
5. **Hierarchical, not flat.** G12 structure is a tree, not a list. This is the core modeling challenge and the core product value.

## Adoption path (what actually works)

1. **Use it yourself.** If you're in a G12 church, deploy it there first. Real usage > hypothetical feedback.
2. **Give it to one other church.** Find a second G12 church willing to try it. One external deployment proves it's not just your church's custom tool.
3. **Open-source it.** GitHub release. Let the G12 community find it. Free tools spread through pastor networks, not marketing.
4. **Hosted version only when asked.** If 3+ churches want it but can't self-host, that's the signal to build multi-tenancy + billing. Don't speculate.

## Conclusion

**Product feasible, niche real, risk manageable.** The G12 discipleship gap is genuine and unoccupied. The MVP proves the technical side works. The real test isn't code — it's whether one church (yours) actually uses it weekly. If yes, the product has legs. If no, it's a well-built demo.

**Ship it. Use it. Then decide.**
