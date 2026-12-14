

@ui @core @activation
Feature: Automated GNSS Receiver Lifecycle Activation & Deactivation
  As a Customer Operations Manager
  I want to activate or schedule satellite subscriptions for my vessel receivers individually or in bulk
  So that my maritime operations maintain continuous GNSS positioning without back-office delays

  Background:
    Given the user is authenticated via Azure Entra ID with tenant scope "CUST-10492"
    And the user navigates to the "Receiver Activation & Provisioning Flow" screen

  @happy-path @ui
  Scenario: Single receiver immediate activation with valid vendor credentials
    Given the user enters a valid Receiver IMEI "300234063904810" and Vessel IMO "9384728"
    And the user selects "Hemisphere/Atlas" as the satellite service provider
    And the user selects activation type "Immediate (ASAP)"
    When the user submits the activation request
    Then the system triggers synchronous vendor provisioning
    And the activation status transitions to "Active"
    And a billing record is queued with a unique idempotent GUID
    And the user is redirected to the "Receiver Activations & Fleet Overview Dashboard" screen

  @happy-path @bulk @ui
  Scenario: Bulk activation batch processing with partial success
    Given the user selects the bulk upload tab
    When the user uploads a CSV batch containing 3 receiver line items
      | Line | Receiver IMEI     | Vessel IMO | Provider | Start Date  |
      | 1    | 300234063904811   | 9384729    | Iridium  | 2025-06-01  |
      | 2    | 300999999999999   | 9384730    | DDK      | 2025-06-01  |
      | 3    | 300234063904812   | 9384731    | Iridium  | 2025-06-01  |
    And line 2 contains an invalid vendor credential while lines 1 and 3 are valid
    And the user confirms the batch submission
    Then line 1 and line 3 are successfully provisioned to "Active"
    And line 2 displays a discrete error code "VNDR-ERR-4001"
    And the entire batch is not aborted

  @happy-path @ui
  Scenario: Scheduled future-dated receiver activation
    Given the user enters a valid Receiver IMEI "300234063904813" and Vessel IMO "9384732"
    And the user selects activation type "Scheduled Date Range"
    And the user sets start date to "2025-07-01 00:00 UTC" and end date to "2025-12-31 23:59 UTC"
    When the user submits the activation request
    Then the activation record is created with status "Scheduled"
    And a scheduled execution job is registered for "2025-07-01 00:00 UTC"

#------------------------------------------------------------------------

@ui @validation @security
Feature: Blacklist Enforcement & Anti-Collision Range Validation
  As an Oceaneering Operations Specialist
  I want the system to reject blacklisted hardware and prevent overlapping subscription dates
  So that stolen equipment is blocked and customers are not double-billed

  Background:
    Given the user is on the "Receiver Activation & Provisioning Flow" screen

  @validation @ui
  Scenario: Immediate rejection of blacklisted receiver hardware
    Given receiver IMEI "300888888888888" exists in the immutable blacklist registry
    When the user inputs IMEI "300888888888888" and requests validation
    Then the Validation Status Banner displays an alert "Receiver hardware is flagged on Blacklist"
    And the submit activation button is disabled
    And zero downstream provisioning or billing transactions are generated

  @validation @ui
  Scenario: Rejection of overlapping activation date span
    Given receiver IMEI "300234063904810" has an active subscription from "2025-05-01" to "2025-06-30"
    When the user submits an activation request for the same IMEI with date span "2025-06-15" to "2025-08-15"
    Then the system displays an anti-collision validation error "Selected date range overlaps with an existing active period"
    And the request is blocked from submission

  @happy-path @ui
  Scenario: Approval of contiguous future-dated subscription extension
    Given receiver IMEI "300234063904810" has an active subscription expiring at "2025-06-30 23:59 UTC"
    When the user submits an extension request starting exactly at "2025-07-01 00:00 UTC"
    Then the anti-collision validation passes successfully
    And the extension request is accepted as a contiguous renewal

#------------------------------------------------------------------------

@ui @trials @kam
Feature: Free of Cost (FOC) Trial Provisioning & Automated 24h Expiry
  As a Key Account Manager
  I want to provision short-term trial satellite access for prospective vessels with automatic 24-hour expiration
  So that prospective clients can test services without manual deactivation overhead

  Background:
    Given the internal user "Elena Rostova" has the "Oceaneering Key Account Manager" role
    And the user is on the "Receiver Activation & Provisioning Flow" screen

  @happy-path @ui
  Scenario: Provision 24-hour FOC trial with locked expiration
    Given the user selects valid receiver IMEI "300234063904855"
    When the user toggles "Free of Cost (FOC) Trial Activation"
    Then the system automatically fixes the duration to 24 hours from the current UTC timestamp
    And the expiration date input is made read-only
    And the user confirms the trial activation
    Then the subscription is activated with a prominent amber "FOC Trial" tag
    And the trial appears under "FOC Trial Count Metric" on the "Receiver Activations & Fleet Overview Dashboard" screen

  @validation @ui
  Scenario: Standard customer role cannot access FOC trial toggle
    Given the authenticated user is "Captain David Vance" with role "Customer Admin"
    When the user opens the "Receiver Activation & Provisioning Flow" screen
    Then the "Free of Cost (FOC) Trial" toggle is hidden or disabled with access restriction tooltip

  @core @ui
  Scenario: Hourly background deactivation of expired FOC trials
    Given an FOC trial activation has passed its 24-hour UTC window
    When the hourly automated trial deactivation timer runs
    Then the trial state transitions from "Active" to "Expired"
    And downstream deactivation calls are executed for the satellite provider
    And an entry is recorded in the "Audit Trail & Billing Sync History" screen

#------------------------------------------------------------------------

@ui @erp @billing
Feature: ERP Financial Verification, Idempotent Billing & Offline Tolerance
  As a Finance Admin
  I want activation requests validated against PeopleSoft account standing and queued with idempotent transaction keys
  So that billing is accurate and unbilled activations are prevented even during financial system maintenance

  Background:
    Given the user is on the "Customer Profile & Pricing Management" screen for account "CUST-10492"

  @happy-path @ui
  Scenario: Real-time PeopleSoft credit standing verification
    When the user reviews the "PeopleSoft AR & Credit Standing Badge"
    Then the badge displays "Active - Good Standing"
    And activation requests are immediately authorized without financial holds

  @validation @ui
  Scenario: Activation blocked on delinquent PeopleSoft standing
    Given customer account "CUST-10492" has PeopleSoft credit status "On Hold"
    When the user navigates to the "Receiver Activation & Provisioning Flow" screen
    Then the Validation Status Banner shows "Financial Hold: Account delinquent in PeopleSoft"
    And the submit activation button is disabled

  @resilience @ui
  Scenario: Offline tolerance with valid cached AR standing under 14 days
    Given the PeopleSoft ERP service is unreachable due to maintenance
    And customer "CUST-10492" has cached AR standing refreshed 8 days ago
    When the user navigates to the "Customer Profile & Pricing Management" screen
    Then the badge displays "Tolerated (Cached 8d ago)"
    And activation requests continue to be accepted
    And billing transactions are safely staged with unique GUID keys for replay

  @resilience @validation @ui
  Scenario: Offline tolerance rejection when cached standing exceeds 14 days
    Given the PeopleSoft ERP service is unreachable
    And customer "CUST-10492" has cached AR standing refreshed 16 days ago
    When the user attempts to initiate an activation on the "Receiver Activation & Provisioning Flow" screen
    Then the system blocks the request displaying "Cached financial authorization expired (>14 days). Please contact finance."

#------------------------------------------------------------------------

@ui @admin @rbac
Feature: Customer Master, User Lifecycle & Basic Pricing Administration
  As a KAM
  I want to configure customer profiles, assign base pricing rates, and invite customer administrators
  So that customer organizations can securely access the self-service portal

  Background:
    Given the user is logged in as Key Account Manager "Elena Rostova"
    And is viewing the "Customer Profile & Pricing Management" screen for "Ocean Fleet Marine Ltd"

  @happy-path @ui
  Scenario: Assign pricing catalog tier to customer organization
    When the user selects "Assign Pricing Catalog"
    And selects tier "Tier 2 - Commercial Offshore Commercial 2025"
    And clicks "Save Pricing Configuration"
    Then the Active Pricing Tier displays "Tier 2 - Commercial Offshore Commercial 2025"
    And all subsequent receiver activations recalculate rate schedules accordingly

  @happy-path @ui
  Scenario: Invite new customer fleet administrator
    When the user clicks "Invite Customer User"
    And enters full name "Captain David Vance", email "d.vance@oceanfleet.com", and role "Customer Admin"
    And submits the invitation
    Then an Azure Entra B2B invitation is dispatched
    And the user appears in the User Roster table with status "Pending Invitation Acceptance"

  @security @validation @ui
  Scenario: Multi-tenant tenant boundary isolation
    Given customer user "Captain David Vance" belongs to organization "CUST-10492"
    When the user attempts to load records or URLs associated with tenant "CUST-99999"
    Then the system denies access with an HTTP 403 unauthorized notification
    And zero cross-tenant receiver data is rendered on the "Receiver Activations & Fleet Overview Dashboard" screen

#------------------------------------------------------------------------

@ui @audit @alerts
Feature: Proactive Expiration Alerts & Comprehensive Audit Trail
  As a Fleet Manager
  I want to receive advance notifications before satellite subscriptions expire and view immutable audit records
  So that vessel operations are not left without positioning and administrative compliance is guaranteed

  Background:
    Given the user is on the "Receiver Activations & Fleet Overview Dashboard" screen

  @happy-path @ui
  Scenario: Display expiration alert metrics and filter expiring receivers
    When the user examines the top KPI cards
    Then the "Licenses Expiring in 7 Days Metric" card indicates "4"
    When the user clicks the "Licenses Expiring in 7 Days Metric" card
    Then the receiver table automatically filters down to the 4 expiring vessels
    And provides quick action "Extend" buttons for each row

  @happy-path @ui
  Scenario: Inspect immutable audit event trail
    Given the user navigates to the "Audit Trail & Billing Sync History" screen
    When the user filters logs by Action Type "Activation" and Receiver IMEI "300234063904810"
    Then the audit log displays the UTC timestamp, user email, actor IP address, and payload diff
    And each row exhibits read-only immutable integrity

  @resilience @ui
  Scenario: Manual retry of staged ERP billing queue item
    Given the user is on the "Audit Trail & Billing Sync History" screen
    And an item in the billing staging queue has status "Pending Retry" with GUID "3a5b6c7d-8888-4444-9999-123456789abc"
    When the user clicks "Retry Staged ERP Billing Item"
    Then the system executes an idempotent replay call to PeopleSoft with the identical GUID
    And upon 200 OK receipt, updates the queue status badge to "Synced"
