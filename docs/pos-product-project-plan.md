# SOEAT POS — Product Delivery and Project Plan

> Notion-ready working document for product, engineering, design, QA, operations, and commercial teams.

## Document properties

| Property                  | Value                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------- |
| Product                   | SOEAT POS                                                                              |
| Status                    | Planning / Pilot preparation                                                           |
| Last updated              | 8 August 2026                                                                          |
| Product owner             | _TBD_                                                                                  |
| Engineering lead          | _TBD_                                                                                  |
| Design lead               | _TBD_                                                                                  |
| QA owner                  | _TBD_                                                                                  |
| Operations owner          | _TBD_                                                                                  |
| Commercial owner          | _TBD_                                                                                  |
| Target market             | Indonesian F&B merchants                                                               |
| Initial segment           | Single-outlet cafés, bakeries, and casual dining                                       |
| Source roadmap            | [`pos-feature-roadmap.md`](./pos-feature-roadmap.md)                                   |
| Sales positioning         | [`sales-deck-draft.md`](./sales-deck-draft.md)                                         |
| Receipt specification     | [`skia-receipt-preview-export-spec.md`](./skia-receipt-preview-export-spec.md)         |
| Notification architecture | [`order-notification-sync-architecture.md`](./order-notification-sync-architecture.md) |

---

## 1. Executive summary

SOEAT POS currently provides the core of an online restaurant POS:

- Authentication and account access
- Dashboard and earnings summary
- Visual product catalog, search, categories, cart, and add-ons
- Dine-in and takeaway checkout
- Table selection and customer/guest handling
- Cash and electronic payment flows
- Order list, detail, payment state, and order-status updates
- Product, category, add-on, area, and table management
- QR ordering link generation per table
- Receipt configuration and thermal-printer workflows
- Indonesian and English localization
- Network-state visibility, application updates, and notification permission flow

The product is suitable for guided merchant pilots after production smoke tests. It is not yet ready to promise full offline selling, KDS, advanced reports, multi-outlet control, split bills, shift reconciliation, or production-grade realtime order events.

### Product objective

Deliver a stable restaurant operating system that connects:

```text
Customer / Cashier
        ↓
Order and Payment
        ↓
Kitchen and Fulfillment
        ↓
Receipt and Customer Handoff
        ↓
Owner Reports and Multi-outlet Control
```

### Commercial objective

Validate that single-outlet Indonesian F&B merchants will adopt and pay for SOEAT POS, then expand product depth toward KDS, owner reporting, and multi-outlet operations.

---

## 2. Success criteria

### Pilot entry criteria

- Core checkout succeeds against the production-like backend.
- Cash and electronic payment paths have documented expected behavior.
- Product, category, add-on, area, and table CRUD pass manual smoke tests.
- QR table order completes end-to-end using a real table UUID.
- Supported printer models pass print and reconnect tests.
- Crash and error monitoring are active.
- Support escalation and rollback procedures are documented.
- No sales material represents roadmap features as live.

### Pilot success criteria

| Metric                        |       Initial target | Measurement                                |
| ----------------------------- | -------------------: | ------------------------------------------ |
| Pilot merchants activated     |                   10 | Merchant completes first real transaction  |
| Time to first transaction     | Under 1 business day | From approved account to first transaction |
| Weekly active merchants       |         At least 80% | Merchant has one or more transactions/week |
| Checkout success rate         |         At least 99% | Confirmed checkouts / submitted checkouts  |
| Successful receipt prints     |         At least 98% | Successful print jobs / print attempts     |
| Merchant 60-day retention     |         At least 70% | Active at day 60                           |
| Critical unresolved incidents |                    0 | Severity 1 incidents past SLA              |
| Merchant satisfaction         |         At least 4/5 | Pilot review survey                        |

Targets are hypotheses and should be revised after the first five merchants.

### General availability criteria

- Pilot success criteria are met for two consecutive review periods.
- Payment reconciliation and duplicate-order prevention are validated.
- Hardware compatibility matrix is published.
- Monitoring, alerting, backup, recovery, and incident response are exercised.
- Package limits and subscription enforcement are implemented.
- Terms, privacy, payment responsibilities, and support policy are approved.

---

## 3. Status definitions

| Status           | Meaning                                                                |
| ---------------- | ---------------------------------------------------------------------- |
| Not started      | Scope exists but implementation has not begun                          |
| Discovery        | Requirements, API contracts, or technical approach are being validated |
| In progress      | Active implementation                                                  |
| Code complete    | Implementation exists but required validation is unfinished            |
| Pilot-ready      | Acceptance tests pass in a production-like environment                 |
| Production-ready | Monitoring, support, security, and operational acceptance are complete |
| Blocked          | Work cannot continue until a named dependency is resolved              |
| Deferred         | Deliberately outside the current delivery horizon                      |

### Readiness rule

“Code complete” is not equivalent to “available to customers.” A feature becomes production-ready only after all acceptance, operational, security, and support requirements pass.

---

## 4. Delivery principles

1. **Protect transaction correctness first.** Never show optimistic financial success before server confirmation.
2. **Backend remains the source of truth.** Push and realtime events trigger cache updates and reconciliation; they are not authoritative transaction records.
3. **Design for Indonesian operations.** Prioritize QRIS, rupiah, configurable local tax, common printer hardware, unreliable connectivity, and WhatsApp-oriented support.
4. **Pilot before packaging.** A feature cannot be sold merely because it appears in a pricing matrix.
5. **Share semantics across outputs.** Receipt preview, PNG export, and ESC/POS printing must derive from one receipt document.
6. **Build multi-outlet primitives deliberately.** Outlet identity, access, catalog ownership, and reporting boundaries must exist in backend contracts before UI expansion.
7. **Make failures visible and recoverable.** Offline, printer, payment, and sync errors need explicit user feedback and retry paths.

---

## 5. Workstreams

| Workstream            | Outcome                                                           | Owner | Current state                     |
| --------------------- | ----------------------------------------------------------------- | ----- | --------------------------------- |
| Pilot reliability     | Core POS can be operated safely by real merchants                 | _TBD_ | In progress                       |
| Payments and QRIS     | Payment state is reconciled and traceable                         | _TBD_ | Discovery / pilot                 |
| Merchant self-service | Merchant can maintain daily setup without support                 | _TBD_ | Code complete for key modules     |
| Digital receipts      | Receipt can be previewed, saved, shared, and printed consistently | _TBD_ | Proposed                          |
| Realtime orders       | New order and payment events refresh local state safely           | _TBD_ | Architecture defined              |
| KDS                   | Kitchen receives and progresses tickets by station                | _TBD_ | Planned                           |
| Reporting             | Owners receive operational and financial insight                  | _TBD_ | Basic available; advanced planned |
| Multi-outlet          | Owners manage and compare multiple locations                      | _TBD_ | Planned                           |
| Offline reliability   | Selling continues safely through poor connectivity                | _TBD_ | Planned                           |
| Commercial readiness  | Packages, onboarding, support, and sales claims are operational   | _TBD_ | Planning                          |

---

## 6. Milestone roadmap

## Milestone 0 — Pilot readiness

**Target outcome:** a merchant can reliably configure the app, take an online order, receive payment confirmation, and produce a receipt.

**Suggested duration:** 4–6 weeks after owners and backend environment are confirmed.

### Scope

- Production-like API smoke testing
- Checkout and payment-state validation
- Duplicate checkout and idempotency review
- Category, add-on, area, and table CRUD validation
- QR ordering end-to-end validation
- Printer compatibility certification
- Crash monitoring and operational events
- Merchant onboarding checklist
- Incident and support workflow

### Exit criteria

- All P0 and P1 defects are closed.
- Named printer models pass the device matrix.
- A test merchant completes each core workflow.
- Product readiness matrix is approved by product, engineering, QA, and operations.

---

## Milestone 1 — Digital receipt and realtime order foundation

**Target outcome:** merchant can provide a digital receipt and see new order/payment changes without manually refreshing.

### Digital receipt scope

- Shared `ReceiptDocument` model
- Skia preview in receipt settings
- Preview action from order detail
- Current printer paper width, column, and logo settings
- Default 58 mm preview when no printer is configured
- High-resolution PNG export
- On-demand photo-library permission
- Native share sheet with `image/png`
- Print action retained in the receipt overlay
- Temporary export cleanup
- Preview-versus-ESC/POS parity tests

### Realtime scope

- Device-installation and push-token registration
- Versioned order-event contract
- Central idempotent event processor
- Safe React Query cache patching
- Follow-up invalidation and API reconciliation
- Foreground realtime transport where available
- Push for background/closed-app awareness
- Resume and missed-event recovery
- Deep links to affected orders

### Exit criteria

- Receipt content parity tests pass for all layouts.
- Save, share, permission denial, and unavailable-platform states pass.
- Duplicate and out-of-order events do not regress order state.
- Reopening the app reconciles missed order/payment events.

---

## Milestone 2 — Daily operations and owner reports

**Target outcome:** merchant can manage store configuration and understand daily performance without external spreadsheets.

### Scope

- Merchant business profile and branding
- Service modes, tax, service charge, and opening schedule
- Staff accounts, roles, and server-enforced permissions
- Customer profiles and order history
- Discounts and coupons
- Shift open/close and expected-versus-actual cash
- Sales, order, payment, product, category, tax, cashier, and channel reports
- Date, outlet, device, employee, and payment filters where applicable
- CSV export
- Scheduled owner summary

### Exit criteria

- Report totals reconcile with source orders and settlements.
- Tax and service-charge configuration has location-aware guidance.
- Cash-shift differences require acknowledgement and audit history.
- Role restrictions are enforced by the backend, not only hidden in UI.

---

## Milestone 3 — Kitchen Display System

**Target outcome:** orders move from cashier/QR ordering to kitchen stations with measurable preparation times.

### MVP scope

- KDS device registration
- Station configuration
- Product/category routing to stations
- New, preparing, ready, served, and recalled states
- Ticket and item-level timers
- Bump and recall actions
- Order notes, add-ons, fulfillment type, table, and customer reference
- Audio/visual notification with configurable behavior
- Reconnect and missed-ticket recovery
- KDS performance report

### Later scope

- Course firing
- Expo/runner screen
- Kitchen capacity indicators
- Prep-time prediction
- Multi-station item dependencies
- Remote station health

### Exit criteria

- No order is lost during disconnect/reconnect testing.
- Duplicate events do not create duplicate tickets.
- Status changes remain ordered and auditable.
- Station routing passes representative menu tests.
- P95 time from accepted order to KDS display meets the agreed SLO.

---

## Milestone 4 — Multi-outlet management

**Target outcome:** a business owner can control and compare multiple outlets from one account.

### Foundation scope

- Organization and outlet data model
- Outlet membership and role boundaries
- Outlet selector and remembered context
- Shared versus outlet-owned catalog rules
- Price, availability, tax, service mode, and schedule overrides
- Device and printer assignment by outlet
- Consolidated sales and payment reports
- Outlet comparison and drill-down
- Audit log with outlet context

### Later scope

- Inventory transfer between outlets
- Central purchasing and suppliers
- Shared customer and loyalty rules
- Franchise controls
- Intercompany accounting boundaries
- Regional pricing and promotion rules

### Exit criteria

- Users cannot access unauthorized outlet data.
- Every transaction and report row has an explicit outlet identity.
- Shared catalog updates cannot silently overwrite approved outlet overrides.
- Consolidated reports reconcile exactly with the sum of selected outlets.

---

## Milestone 5 — Offline and scale reliability

**Target outcome:** core selling remains safe through intermittent connectivity and increased merchant volume.

### Scope

- Persisted query cache
- Explicit offline mode and capability boundaries
- Durable mutation queue
- Checkout idempotency keys
- Conflict detection and resolution
- Payment restrictions appropriate to provider capabilities
- Sync status and retry controls
- Load and soak testing
- Backup, recovery, observability, and service-level objectives

### Exit criteria

- Replayed mutations cannot create duplicate orders or payments.
- Users can distinguish pending, confirmed, and failed transactions.
- Recovery behavior is documented for support teams.
- Performance targets pass at forecast merchant and order volumes.

---

## 7. Master feature matrix

| Feature                       | Current readiness    | Target milestone | Package hypothesis | Key dependency                    |
| ----------------------------- | -------------------- | ---------------- | ------------------ | --------------------------------- |
| Core POS and cart             | Available            | M0 validation    | Starter            | Production API                    |
| Dine-in/takeaway checkout     | Available            | M0 validation    | Starter            | Checkout API                      |
| Cash payment                  | Pilot                | M0               | Starter            | Payment confirmation              |
| Electronic payment            | Pilot                | M0/M1            | Starter            | PJP integration and webhook       |
| Product management            | Available            | M0 validation    | Starter            | API smoke test                    |
| Category management           | Code complete        | M0               | Starter            | API smoke test                    |
| Add-on management             | Code complete        | M0               | Starter            | API smoke test                    |
| Area and table management     | Code complete        | M0               | Growth             | API smoke test                    |
| QR table ordering             | Code complete        | M0               | Growth             | Customer-order E2E                |
| Thermal printing              | Pilot                | M0               | Starter            | Certified printer matrix          |
| Receipt settings preview      | Available            | M0               | Starter            | Regression testing                |
| Receipt PNG save/share        | Proposed             | M1               | Starter            | Skia renderer and permissions     |
| Push permission               | Foundation           | M1               | Growth             | Token registration                |
| Realtime order events         | Architecture defined | M1               | Growth             | Backend event/outbox service      |
| Merchant profile/settings     | Planned              | M2               | Starter/Growth     | Profile contracts                 |
| Customer management           | Partial              | M2               | Growth             | Customer contracts                |
| Discounts and coupons         | Planned              | M2               | Growth             | Checkout revalidation             |
| Staff and roles               | Planned              | M2               | Pro                | Server authorization              |
| Basic dashboard/earnings      | Available            | M0/M2 validation | Starter            | Report reconciliation             |
| Advanced reports/export       | Planned              | M2               | Growth/Pro         | Analytics contracts               |
| Shift and cash reconciliation | Planned              | M2               | Pro                | Backend cash-session model        |
| KDS                           | Planned              | M3               | Pro / add-on       | Realtime events and station model |
| Multi-outlet                  | Planned              | M4               | Enterprise         | Organization/outlet model         |
| Consolidated reporting        | Planned              | M4               | Enterprise         | Outlet identity and analytics     |
| Offline transaction queue     | Planned              | M5               | Pro                | Idempotent backend mutations      |

---

## 8. Notion task database template

Create a Notion database named **SOEAT POS Delivery** with these properties:

| Property            | Notion type      | Example                                                    |
| ------------------- | ---------------- | ---------------------------------------------------------- |
| Task                | Title            | Implement order-detail receipt preview                     |
| Status              | Status           | In progress                                                |
| Milestone           | Select           | M1 — Receipt and realtime                                  |
| Workstream          | Select           | Digital receipts                                           |
| Priority            | Select           | P0 / P1 / P2 / P3                                          |
| Owner               | Person           | _Team member_                                              |
| Team                | Multi-select     | Product, Backend, Mobile, Design, QA, Ops                  |
| Start               | Date             | 2026-08-10                                                 |
| Due                 | Date             | 2026-08-21                                                 |
| Dependency          | Relation or text | Shared ReceiptDocument                                     |
| Feature status      | Select           | Discovery / Code complete / Pilot-ready / Production-ready |
| Package             | Multi-select     | Starter, Growth, Pro, Enterprise                           |
| Spec                | URL              | Link to specification                                      |
| Acceptance criteria | Text             | Testable completion conditions                             |
| Risk                | Select           | Low / Medium / High                                        |
| Release             | Select           | Pilot / Beta / GA                                          |

### Recommended views

- **Executive roadmap:** board grouped by milestone.
- **Current sprint:** table filtered to active dates and incomplete status.
- **By workstream:** board grouped by workstream.
- **Blocked:** table filtered to blocked tasks.
- **Release readiness:** table grouped by feature status.
- **Commercial commitments:** table grouped by package, excluding deferred items.
- **QA queue:** table filtered to code complete.
- **Risks and dependencies:** table filtered to medium/high risk or non-empty dependency.

---

## 9. Seed backlog

The following table can be pasted into a Notion database and converted into tasks.

| ID      | Task                                          | Milestone | Workstream           | Priority | Status      | Dependency                | Acceptance summary                          |
| ------- | --------------------------------------------- | --------- | -------------------- | -------- | ----------- | ------------------------- | ------------------------------------------- |
| POS-001 | Run authenticated core checkout smoke test    | M0        | Pilot reliability    | P0       | Not started | Test merchant             | Dine-in and takeaway orders complete        |
| POS-002 | Validate cash and electronic payment states   | M0        | Payments             | P0       | Not started | Payment sandbox           | Final status matches backend                |
| POS-003 | Add and verify checkout idempotency           | M0        | Pilot reliability    | P0       | Discovery   | Backend support           | Retry cannot duplicate order                |
| POS-004 | Smoke-test category CRUD and reorder          | M0        | Merchant setup       | P1       | Not started | Disposable data           | CRUD and conflict cases pass                |
| POS-005 | Smoke-test area and table CRUD                | M0        | Merchant setup       | P1       | Not started | Dine-in merchant          | POS picker refreshes correctly              |
| POS-006 | Smoke-test product add-ons                    | M0        | Merchant setup       | P1       | Not started | Disposable product        | Rules and prices match POS                  |
| POS-007 | Validate table QR customer journey            | M0        | QR ordering          | P0       | Not started | Order web app             | UUID survives order/payment flow            |
| POS-008 | Publish certified printer matrix              | M0        | Printing             | P0       | Discovery   | Test hardware             | Supported models and limits documented      |
| POS-009 | Implement shared receipt document             | M1        | Digital receipts     | P0       | Not started | Receipt spec              | All layouts have deterministic fixtures     |
| POS-010 | Implement Skia receipt preview                | M1        | Digital receipts     | P1       | Not started | POS-009                   | Settings and order preview match document   |
| POS-011 | Implement PNG save and permission flow        | M1        | Digital receipts     | P1       | Not started | POS-010                   | Success/denied/failure states pass          |
| POS-012 | Implement receipt native sharing              | M1        | Digital receipts     | P1       | Not started | POS-010                   | PNG opens share sheet and temp cleanup runs |
| POS-013 | Define backend order-event contract           | M1        | Realtime orders      | P0       | Discovery   | Backend owner             | Versioned schema approved                   |
| POS-014 | Implement device/token registration           | M1        | Realtime orders      | P0       | Not started | Push credentials          | Token lifecycle works on real devices       |
| POS-015 | Implement idempotent order-event processor    | M1        | Realtime orders      | P0       | Not started | POS-013                   | Duplicate/out-of-order tests pass           |
| POS-016 | Implement resume and missed-event recovery    | M1        | Realtime orders      | P0       | Not started | Event cursor endpoint     | App reconciles after inactivity             |
| POS-017 | Define canonical reporting dataset            | M2        | Reporting            | P0       | Discovery   | Finance/product alignment | Metric definitions approved                 |
| POS-018 | Implement sales/payment/tax reports           | M2        | Reporting            | P1       | Not started | POS-017                   | Totals reconcile to orders                  |
| POS-019 | Implement report filter and CSV export        | M2        | Reporting            | P1       | Not started | POS-018                   | Filters and exports preserve totals         |
| POS-020 | Design cash shift and reconciliation          | M2        | Operations           | P0       | Discovery   | Backend model             | Expected/actual and audit flow approved     |
| POS-021 | Define KDS station and routing model          | M3        | KDS                  | P0       | Discovery   | Event contract            | Routing rules approved                      |
| POS-022 | Build KDS ticket board                        | M3        | KDS                  | P1       | Not started | POS-021                   | Tickets support timers and states           |
| POS-023 | Add KDS reconnect and missed-ticket recovery  | M3        | KDS                  | P0       | Not started | Realtime foundation       | No tickets lost in recovery test            |
| POS-024 | Implement KDS performance report              | M3        | Reporting            | P1       | Not started | KDS events                | Prep time and bottlenecks available         |
| POS-025 | Define organization/outlet data model         | M4        | Multi-outlet         | P0       | Discovery   | Backend architecture      | Security and ownership approved             |
| POS-026 | Implement outlet selector and access boundary | M4        | Multi-outlet         | P0       | Not started | POS-025                   | Unauthorized outlet access denied           |
| POS-027 | Implement shared catalog and outlet overrides | M4        | Multi-outlet         | P1       | Not started | POS-025                   | Override precedence is deterministic        |
| POS-028 | Implement consolidated outlet reports         | M4        | Reporting            | P1       | Not started | Outlet-tagged data        | Totals equal outlet sum                     |
| POS-029 | Design offline mutation queue                 | M5        | Offline              | P0       | Discovery   | Idempotency               | State and conflict model approved           |
| POS-030 | Run pilot onboarding with first merchant      | M0        | Commercial readiness | P0       | Not started | Pilot entry criteria      | Merchant completes real transaction         |

---

## 10. Acceptance checklists

### Feature definition of ready

- Problem and target user are documented.
- UX flow and failure states are approved.
- API contract and ownership are confirmed.
- Analytics events and success metrics are defined.
- Security, privacy, and payment implications are reviewed.
- Dependencies and rollout approach are known.

### Feature definition of done

- Acceptance criteria pass.
- TypeScript, lint, localization checks, and relevant tests pass.
- Accessibility and responsive behavior are reviewed.
- Empty, loading, offline, error, permission, and retry states are handled.
- Backend authorization is verified for protected actions.
- Monitoring and support diagnostics are available.
- Documentation and merchant-facing help are updated.
- Rollback or feature-disable path is documented.
- Product owner, QA, and operations sign off.

### Production release checklist

- Release scope is frozen and versioned.
- Database migrations and API compatibility are reviewed.
- Staging end-to-end tests pass.
- Device and OS matrix passes.
- Payment and printer regressions pass.
- Monitoring dashboards and alerts are active.
- Support team receives release notes and known limitations.
- Rollout percentage and stop conditions are defined.
- Post-release review is scheduled.

---

## 11. Dependencies

### Backend

- Current OpenAPI contract with missing `any` status types repaired
- Checkout idempotency
- Payment webhook and settlement state
- Notification/token registration endpoints
- Transactional order-event outbox and cursor recovery
- Reporting dataset and export endpoints
- Cash-session model
- KDS stations, routing, and ordered state transitions
- Organization/outlet identity and authorization

### Mobile and platform

- Expo notification credentials and real-device validation
- Skia font and rasterization behavior
- Photo-library permissions
- Native sharing availability
- Bluetooth/network printer support matrix
- Persisted storage strategy for offline work

### Operations and commercial

- Test merchants and disposable production-like data
- Supported hardware inventory
- Payment provider agreement
- Pricing, tax treatment, terms, privacy, and SLA decisions
- Support hours and escalation ownership
- Merchant onboarding and training materials

---

## 12. Risks and mitigations

| Risk                                          | Impact   | Probability | Mitigation                                    | Owner |
| --------------------------------------------- | -------- | ----------- | --------------------------------------------- | ----- |
| Backend contract differs from generated types | High     | High        | Regenerate types, fixtures, contract tests    | _TBD_ |
| Duplicate order/payment during retries        | Critical | Medium      | Idempotency keys and reconciliation           | _TBD_ |
| Push notification treated as source of truth  | High     | Medium      | Central processor plus API invalidation       | _TBD_ |
| Printer incompatibility                       | High     | High        | Certified hardware matrix and diagnostics     | _TBD_ |
| Poor connectivity blocks selling              | High     | High        | State limitations clearly; prioritize M5      | _TBD_ |
| KDS misses or duplicates tickets              | Critical | Medium      | Ordered events, idempotency, recovery testing | _TBD_ |
| Cross-outlet data leak                        | Critical | Medium      | Server authorization and tenant tests         | _TBD_ |
| Reports do not reconcile                      | High     | Medium      | Canonical metric definitions and fixtures     | _TBD_ |
| Sales promises roadmap features as live       | High     | Medium      | Approved readiness matrix and guardrails      | _TBD_ |
| Support cost exceeds subscription revenue     | Medium   | Medium      | Guided pilot, hardware limits, package policy | _TBD_ |

---

## 13. Decision log

| Date       | Decision                                          | Status                       | Owner   | Notes                                  |
| ---------- | ------------------------------------------------- | ---------------------------- | ------- | -------------------------------------- |
| 2026-08-08 | Initial target is single-outlet F&B               | Proposed                     | _TBD_   | Validate through pilot                 |
| 2026-08-08 | Push is a refresh signal, not source of truth     | Proposed                     | _TBD_   | Requires backend event contract        |
| 2026-08-08 | Receipt v1 exports PNG, not PDF                   | Proposed                     | _TBD_   | Based on receipt export spec           |
| 2026-08-08 | KDS follows realtime event foundation             | Proposed                     | _TBD_   | Prevent separate synchronization paths |
| 2026-08-08 | Multi-outlet requires explicit organization model | Proposed                     | _TBD_   | Do not infer outlet from client state  |
| _Date_     | _Decision_                                        | _Proposed/Approved/Reversed_ | _Owner_ | _Rationale_                            |

---

## 14. Weekly operating cadence

### Monday — Delivery planning

- Review milestone outcome and active blockers.
- Confirm tasks that meet definition of ready.
- Assign owner, due date, dependency, and acceptance criteria.

### Daily — Execution

- What changed since yesterday?
- What is blocked?
- Is any commercial promise at risk?
- Does a decision need escalation?

### Wednesday — Product and design review

- Review flows, failures, analytics, and merchant feedback.
- Confirm that complexity matches the target segment.

### Thursday — Quality and release review

- Review code-complete items awaiting validation.
- Review payment, printer, realtime, and data-integrity regressions.

### Friday — Pilot and metrics review

- Activation, transaction success, print success, incidents, retention, and feedback.
- Update risk register and decision log.
- Publish a one-page stakeholder summary.

---

## 15. Stakeholder update template

### SOEAT POS weekly update — _Week / Date_

**Overall status:** Green / Amber / Red

**Milestone:** _Name_

**Outcome this week:**

- _Completed customer or operational outcome_

**Metrics:**

| Metric   | Current |  Target | Trend     |
| -------- | ------: | ------: | --------- |
| _Metric_ | _Value_ | _Value_ | ↑ / → / ↓ |

**Completed:**

- _Item_

**Next:**

- _Item_

**Risks/blockers:**

- _Risk, owner, and required decision_

**Decisions required:**

- _Decision and due date_

**Commercial impact:**

- _Package, pilot, sales claim, or launch impact_

---

## 16. Open decisions

1. Who owns product, backend, mobile, QA, operations, and commercial acceptance?
2. Which backend environment and merchant account will be used for pilot validation?
3. Which printer models will be officially supported at launch?
4. Which payment provider and QRIS mode will be included first?
5. Are Starter, Growth, and Pro limits enforced per outlet, device, or concurrent session?
6. Is digital receipt export included in all packages, with branding as an add-on?
7. Will KDS be bundled in Pro or sold per station?
8. What is the minimum multi-outlet scope required by the first design partner?
9. Which report definitions must finance approve before merchant release?
10. What are the pilot support hours, response targets, and stop conditions?

---

_This document should be the project-management source for delivery status. The sales deck remains the narrative source for external positioning; technical specifications remain the source for implementation behavior._
