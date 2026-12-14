# Oceaneering MyCNAV Modernization & Enterprise Self-Service Portal — Consolidated & Grounded Requirement Specification

> **Document Revision:** v2 | **Approval Gate:** Human Review Required Before Gherkin BDD Generation

## 1. Plain-English Executive Overview
Oceaneering is modernizing its legacy C-NAV maritime GNSS satellite activation and billing systems into a centralized self-service digital portal called MyCNAV, developed on OutSystems 11. The application allows commercial maritime customers to independently manage satellite receiver activations, deactivations, and account records without manual back-office overhead. Internal Key Account Managers (KAMs) and finance teams use the platform to administer customer accounts, maintain pricing catalogs, monitor license expirations, and automate billing. The initiative is split into two phases: Phase 1 establishes the core end-to-end self-service activation engine, customer/user management, basic pricing, and automated ERP billing integration; Phase 2 introduces full self-service sales quotations for hardware and spares, complex discounting models, accessory compatibility matrices, and advanced operational dashboards.

## 2. Technical Grounding & Architectural Context
MyCNAV is architected as an OutSystems 11 Reactive Web application hosted within Oceaneering's Customer Engagement Hub (CEH) and secured by Azure Entra ID (SSO) with granular Role-Based Access Control (RBAC). It integrates synchronously and asynchronously via REST/SOAP APIs with satellite provisioning networks (Hemisphere/Atlas, Iridium, and DDK) and enterprise billing backbones (initiating with PeopleSoft for customer background verification and financial posting, architected for migration to Oracle Fusion AR/Billing). Resiliency rules enforce a 14-day cached Accounts Receivable (AR) tolerance during ERP downtimes, idempotent billing queue retries, IMEI-to-vessel (IMO#) relational integrity, anti-collision overlapping activation guards, and an automated 24-hour expiration cron/timer for Free of Cost (FOC) trial activations.

## 3. Multi-Source Inputs Analyzed
- **Primary BRD / Proposal (Datamatics_Technical_proposal_Oceaneering_MyCNAV__Modernization_Phasewise 1.pdf)** (*BRD / Primary Spec*) — Defines overall solution scope, legacy ASP.NET modernization on OutSystems 11, data migration scope (2 GB across 40+ tables), core activation rules, Oracle Fusion/PeopleSoft ERP billing, and phased functional splits. (14 signals extracted)
- **Meeting Transcription & Video (OII Mycnav.mp4)** (*Meeting Transcript*) — Establishes Phase 1 MVP versus Phase 2 boundary, pulls Customer/User Management and Basic Pricing into Phase 1, introduces DDK vendor API connectivity, mandates FOC 24h UI color-coding, and clarifies PeopleSoft background usage. (8 signals extracted)
- **Human Reviewer Revision Note** (*Tech Q&A / Reviewer Note*) — Explicit instruction to ground PeopleSoft integration as the active authoritative system for Customer background and financial status prior to full Oracle Fusion cutover. (2 signals extracted)

## 4. Annotated & Grounded Requirements (Plain English + Technical Detail)

### REQ-01: Dual-Phase Phasing Boundary & Scope Segregation [Must Have]
- **Category:** Core Workflow
- **Source Provenance:** BRD §3.1, Meeting Transcript 1:09-2:17, Meeting Transcript 12:15-13:00
- **In Plain English:** The project is divided into two distinct releases. Phase 1 provides all core capabilities necessary for customers to activate, deactivate, track, and pay for GNSS satellite services, including essential customer, user, and basic pricing management. Phase 2 introduces self-service quotation generation for hardware and spare parts, complex customer discount simulators, administrative delegation, customer impersonation, and advanced reporting dashboards.
- **Technical Grounding:** The OutSystems 11 architecture must decouple Phase 1 foundational core modules (Authentication, Customer/User Master, Activation Engine, Basic Pricing, OutSystems CEH container, and PeopleSoft/Oracle Fusion Billing Interfaces) from Phase 2 extensions (Quotation Engine, PDF Pro-Forma Builder, Accessory Compatibility Matrix, Impersonation Engine, Delegation, and Scheduled Announcements).
- **Cross-Source Clarification / Decision:** The original BRD document cataloged Customer Administration, User Lifecycle, and Pricing Management under Phase 2. The client meeting superseded this, mandating that Customer Master, User Master, and Basic Pricing be pulled into Phase 1 to allow end-to-end activation and billing checkout to function.

### REQ-02: Automated GNSS Receiver Lifecycle Activation & Deactivation [Must Have]
- **Category:** Core Workflow
- **Source Provenance:** BRD §2, BRD §3.1 Phase 1, Meeting Transcript 4:15-4:45, Meeting Transcript 8:41-8:57
- **In Plain English:** Customers and operations personnel must be able to activate or deactivate satellite receiver licenses either immediately (ASAP) or scheduled for a future date. The portal must support both individual requests and bulk batch submissions.
- **Technical Grounding:** The activation engine executes outbound REST API integrations to third-party satellite networks (Hemisphere/Atlas, Iridium, and DDK monitoring systems) keyed by receiver IMEI and vessel IMO numbers. Bulk activation batches must handle partial success: successful items transition to 'Active' while failed items return discrete error codes without aborting the valid transactions in the batch.
- **Cross-Source Clarification / Decision:** Meeting clarified that DDK monitoring operates as an additional external satellite provisioning vendor API alongside Hemisphere/Atlas and Iridium.

### REQ-03: Activation Validation Rules, Blacklisting & Anti-Collision Constraints [Must Have]
- **Category:** Validation & Business Rule
- **Source Provenance:** BRD §3.1, BRD §3.3, Meeting Transcript 6:12-6:25, Meeting Transcript 7:19-7:49
- **In Plain English:** The system must immediately stop activation requests if a device serial number has been blacklisted due to loss, theft, or tampering. It must also prohibit overlapping active date ranges for the same device while allowing continuous date extensions.
- **Technical Grounding:** The validation service checks the receiver IMEI/Serial against the Blacklist table; if flagged, the transaction is rejected instantly with HTTP 403/422 status and zero billing consequence. The anti-collision validator checks active entitlements: overlapping time periods return an unprocessable error, whereas contiguous future-dated periods are permitted as valid term extensions.
- **Cross-Source Clarification / Decision:** Meeting reaffirmed that blacklist verification is absolute, cannot be overridden in self-service, and incurs no financial or billing posting.

### REQ-04: Free of Cost (FOC) & Trial Activations with Automated Expiry [Must Have]
- **Category:** Validation & Business Rule
- **Source Provenance:** BRD §3.1 Phase 1, BRD §3.3, Meeting Transcript 6:28-6:43, Meeting Transcript 8:06-8:12
- **In Plain English:** Authorized internal staff can issue Free of Cost (FOC) or trial satellite activations that run for a maximum of 24 hours and expire automatically. These records must be visually highlighted with distinct colors on user and admin screens.
- **Technical Grounding:** FOC records are created with an immutable expiration timestamp set to UTC created_at + 24 hours. An asynchronous OutSystems scheduled timer job executes hourly to deactivate expired FOC records across downstream vendor APIs. In the UI, FOC records must render prominent visual badges (amber/colored status tags) to differentiate them from standard billable activations.
- **Cross-Source Clarification / Decision:** Meeting transcript added a mandatory visual UI requirement specifying that FOC/Trial entries must be highlighted using distinct color coding.

### REQ-05: ERP Customer Background Check, Billing Integration & Offline Tolerance [Must Have]
- **Category:** Security & Integration
- **Source Provenance:** BRD §2, BRD §3.1, BRD §3.3, Meeting Transcript 5:17-5:34, Human Reviewer Revision Note
- **In Plain English:** When an activation is generated, the system creates automated billing lines in the enterprise financial system and verifies customer background and credit standing. The system must use PeopleSoft for customer background verification and financial posting during initial deployment, while remaining fully prepared for Oracle Fusion cutover, tolerating financial system outages of up to 14 days using cached account standing.
- **Technical Grounding:** System queries PeopleSoft APIs for real-time customer background checks, credit worthiness, and AR standing prior to activation execution. If PeopleSoft/Oracle Fusion is unavailable, an asynchronous cache fallback allows activations against customer records validated within a 14-day window. Invoices and billing line items are queued in an OutSystems staging table with idempotent GUID keys and retry policies.
- **Cross-Source Clarification / Decision:** Human Reviewer explicitly emphasized using PeopleSoft for customer background and verification during the current lifecycle, reconciling the BRD's forward-looking Oracle Fusion design with current PeopleSoft operational realities.

### REQ-06: Role-Based Access Control (RBAC) & Customer Data Isolation [Must Have]
- **Category:** Security & Integration
- **Source Provenance:** BRD §1, BRD §3.1, BRD §3.3, Meeting Transcript 3:42-4:00, Meeting Transcript 8:12-8:41
- **In Plain English:** Users can only access data and features permitted by their specific assigned role. Maritime customer users must never see data belonging to other companies, while internal staff have operational access appropriate to their role.
- **Technical Grounding:** Authentication integrates with Azure Entra ID Single Sign-On (SSO). The authorization layer enforces role boundaries: External roles (Customer Admin, Customer Finance, Customer User) and Internal roles (KAM, Support, Sales, System Admin). All OutSystems entity queries enforce tenant/customer isolation at the database layer using the authenticated user's Customer_ID foreign key.
- **Cross-Source Clarification / Decision:** Reconciled permissions across sources, confirming that KAM administration and customer role administration are maintained within OutSystems in Phase 1.

### REQ-07: Automated Expiration Warnings & Operational Notifications [Should Have]
- **Category:** Core Workflow
- **Source Provenance:** BRD §3.1 Phase 1, Meeting Transcript 4:52-5:17, Meeting Transcript 9:42-10:11
- **In Plain English:** The portal must alert customers and administrators via automated email notifications when satellite service licenses are approaching expiration (e.g., at 7-day and 5-day intervals) or when activation states change.
- **Technical Grounding:** An OutSystems scheduled batch process runs daily to evaluate active entitlements. Expiring records at predefined intervals (e.g., T-7, T-5, T-1 days) generate event-driven transactional emails using centralized SMTP templates. State transitions (Activated, Deactivated, Cancelled) trigger immediate webhook/email dispatch to customer contact endpoints.
- **Cross-Source Clarification / Decision:** Meeting highlighted the specific operational window (7 days / 5 days) for proactive expiration warning notifications.

### REQ-08: Comprehensive Audit Trail & Historical Transaction Logging [Must Have]
- **Category:** Accessibility & SLA
- **Source Provenance:** BRD §1, BRD §3.1, Meeting Transcript 5:34-5:51, Meeting Transcript 7:38-7:45
- **In Plain English:** Every action taken in the portal—including activation attempts, administrative modifications, license cancellations, and billing syncs—must be permanently recorded in an immutable audit log.
- **Technical Grounding:** An immutable audit entity captures user ID, timestamp (UTC), IP address, previous state, new state, payload metadata, and outcome status for every transactional API call, administrative edit, and activation lifecycle event. Data retention conforms to enterprise audit standards and is queryable by authorized administrators.
- **Cross-Source Clarification / Decision:** Aligned between proposal compliance requirements and verbal meeting mandate that every customer-facing and back-office action must be auditable.

## 5. Technical Team Queries & Authoritative Answers Applied

- **QA-01 — Query (Technical Delivery Team):** Should Customer Master, User Management, and Pricing be in Phase 1 or Phase 2 given discrepancies between the BRD and the meeting?
  - **Answer (Delivery Lead / Business Architect (Meeting Transcript)):** Customer and User Management, along with Basic Pricing, must be included in Phase 1. Without these modules, customer self-service activations and automated billing cannot function.
  - **Requirement Impact:** Refined REQ-01, REQ-05, and REQ-06; moved Customer Master, User Lifecycle, and Basic Pricing from Phase 2 into Phase 1 baseline.
- **QA-02 — Query (Integration Specialist):** Which ERP system is authoritative for Customer Background checks and billing during initial deployment?
  - **Answer (Technical SME / Human Reviewer Revision Note):** PeopleSoft is the active authoritative system for Customer background checks and billing during Phase 1 deployment, while the architecture remains abstracted and ready for Oracle Fusion migration.
  - **Requirement Impact:** Directly grounded REQ-05 to utilize PeopleSoft APIs for customer background and credit checks, backed by 14-day cached AR tolerance.
- **QA-03 — Query (Architecture Team):** How should external satellite activation providers be addressed given the mention of DDK?
  - **Answer (Technical Lead (Meeting Transcript)):** External satellite activations must support DDK monitoring systems as an external provisioning API provider alongside Hemisphere/Atlas and Iridium.
  - **Requirement Impact:** Updated REQ-02 to incorporate DDK vendor API interfaces within the outbound provisioning architecture.

## 6. Noise, Chatter & Out-of-Scope Items Filtered Out

- **[Meeting Transcript (0:12 - 0:36)]** *Inquiries regarding recording permissions, starting the recording session, and audio checks.* → **Excluded:** Administrative meeting logistics and operational small-talk; contains zero software requirements.
- **[Meeting Transcript (18:42 - 19:57)]** *Discussions on Hari's customer visit schedule, urgency of pricing presentation, and deadlines.* → **Excluded:** Project management timeline conversation and sales schedule logistics; no technical or functional specification.
- **[BRD §3.2 & Meeting Transcript (13:07 - 14:16, 15:08 - 15:59)]** *Customer self-service quotation builder, hardware/spare parts compatibility, impersonation engine, and delegation.* → **Excluded:** Explicitly confirmed as Phase 2 scope; excluded from Phase 1 technical baseline implementation.

## 7. Glossary of Technical Words, Domain Terms & Abbreviations

- **GNSS** (*Global Navigation Satellite System*) [Abbreviation / Acronym]: A worldwide satellite system (such as GPS, GLONASS, or Galileo) used to track positioning, navigation, and timing.
  - *Project Grounding:* The core maritime positioning service that Oceaneering C-NAV receivers connect to and activate through MyCNAV.
- **OutSystems 11** (*OutSystems Platform Version 11*) [Software Architecture Term]: A high-performance enterprise low-code platform for building web and mobile applications quickly.
  - *Project Grounding:* The modernization platform replacing the legacy ASP.NET application, running reactive web frontends and microservice integrations.
- **CEH** (*Customer Engagement Hub*) [Abbreviation / Acronym]: An existing unified web portal where Oceaneering's clients log in to access various corporate applications.
  - *Project Grounding:* The host web container within which the new MyCNAV self-service module will be embedded and rendered.
- **IMEI** (*International Mobile Equipment Identity*) [Abbreviation / Acronym]: A unique 15-digit electronic serial number used to uniquely identify hardware devices.
  - *Project Grounding:* The primary hardware key used to validate, activate, and deactivate satellite receivers across Hemisphere, Iridium, and DDK APIs.
- **IMO Number** (*International Maritime Organization Number*) [Domain Jargon]: A permanent, unique seven-digit identifier assigned to commercial sea vessels.
  - *Project Grounding:* Used as the primary relational key to link customer satellite receivers (IMEIs) to specific maritime vessels.
- **FOC** (*Free of Cost*) [Abbreviation / Acronym]: A complimentary or evaluation service provided without charging the customer.
  - *Project Grounding:* Trial activations that are strictly capped at 24 hours, automatically expire via timer jobs, and render in distinct UI colors.
- **AR** (*Accounts Receivable*) [Abbreviation / Acronym]: The accounting balance of money owed to a company by its customers for delivered goods or services.
  - *Project Grounding:* Financial status check querying PeopleSoft to ensure a customer is creditworthy before approving satellite activation.
- **PeopleSoft** (*Oracle PeopleSoft Enterprise ERP*) [Domain Jargon]: An enterprise business software system used for operations, financials, and customer background management.
  - *Project Grounding:* The current authoritative system for customer background validation, credit standing, and invoice generation prior to Oracle Fusion.
- **Oracle Fusion** (*Oracle Fusion Cloud Applications (ERP)*) [Software Architecture Term]: A modern cloud-based suite for enterprise accounting, billing, and resource planning.
  - *Project Grounding:* The target future ERP system into which MyCNAV billing line items and accounts receivable workflows will ultimately integrate.
- **RBAC** (*Role-Based Access Control*) [Abbreviation / Acronym]: A security setup that restricts system access and operations based on a user's specific job role.
  - *Project Grounding:* Separates customer roles (Admin, Finance, User) from internal Oceaneering roles (KAM, Support, Sales, System Admin).
- **KAM** (*Key Account Manager*) [Abbreviation / Acronym]: An internal Oceaneering representative responsible for overseeing specific customer accounts and contract terms.
  - *Project Grounding:* Internal administrative role with permissions to configure customer profiles, base pricing, and view customer activation histories.
- **DDK** (*DDK Positioning / DDK Monitoring Service*) [Domain Jargon]: A specialized third-party satellite positioning and communications technology provider.
  - *Project Grounding:* External satellite vendor API system integrated alongside Hemisphere/Atlas and Iridium for provisioning service licenses.
- **Idempotent Execution** (*Idempotence*) [Software Architecture Term]: A software design principle ensuring that performing an operation multiple times produces the exact same outcome as running it once.
  - *Project Grounding:* Guarantees that network retries for activation or billing transactions do not duplicate invoices or issue duplicate licenses.
- **Azure Entra ID** (*Microsoft Azure Entra ID (formerly Azure Active Directory)*) [Software Architecture Term]: A cloud identity and access management service providing secure user authentication.
  - *Project Grounding:* Provides corporate Single Sign-On (SSO) and authentication token validation for users accessing MyCNAV.

## 8. Grounded Assumptions for Human Sign-Off

1. PeopleSoft REST/SOAP APIs or staging tables are available in the test environment to support Customer background and AR checks before Oracle Fusion cutover.
2. The DDK monitoring system API documentation, endpoint specifications, and sandbox test accounts will be delivered prior to Phase 1 SIT.
3. Legacy database migration of 2 GB across 40+ tables contains valid vessel IMO numbers and receiver IMEIs matching current business records.
