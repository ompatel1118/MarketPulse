# Database Design

## Proposed Collections

| Collection | Purpose |
|---|---|
| `users` | Accounts, roles, activity status, and authentication credentials |
| `companies` | Target accounts and assigned sales ownership |
| `contacts` | People associated with companies |
| `leads` | Sales opportunities associated with companies and users |
| `activities` | Visitor and engagement events used for intent scoring |
| `campaigns` | Campaign configuration and targeting criteria |
| `campaignaccounts` | Join records linking campaigns to target companies |
| `tasks` | Assigned work for users |
| `notifications` | In-app notifications for individual users |

## Fields and Relationships

### users
- `name`: required string
- `email`: required unique lower-case string
- `password`: required hashed string, excluded by default
- `role`: enum `admin`, `sales_manager`, `sales_rep`, `marketing_manager`
- `isActive`: boolean
- timestamps

### companies
- `name`, `website`, `industry`, `location`
- `employeeCount`, `annualRevenue`
- `size`: `Small`, `Medium`, or `Large`
- `status`: `Prospect`, `Customer`, or `Inactive`
- `intentScore`: number from 0 to 100
- `assignedTo`: ObjectId reference to `users`
- `isArchived`: boolean
- timestamps

### contacts
- Company, name, email, phone, title, and optional activity fields.
- `company`: ObjectId reference to `companies`.
- `companyId` relationships must remain consistent across APIs.

### leads
- Company and assigned user references.
- Status, value, priority, notes, and follow-up date.
- timestamps

### activities
- Company reference, event type, event metadata, source, and timestamp information.
- Used only for backend intent-score calculation.

### campaigns
- Name, description, status, owner, target criteria, and campaign dates.

### campaignaccounts
- `campaign` and `company` ObjectId references.
- Status or campaign-account progress fields.

### tasks
- Title, description, assignee, status, priority, and due date.
- ObjectId references to a user and optionally a company or lead.

### notifications
- Recipient user reference, title, message, read state, link, and timestamps.

## Index Recommendations
- Unique index on `users.email`.
- Text index on `companies.name`.
- Indexes on company industry, location, intent score, status, assignment, and archive state.
- Index contact company and lead company/assignee/status fields.
- Index activity company and event timestamp fields.
- Compound index for campaign-account campaign and company lookups.
- Index task assignee/status/due date.
- Index notification recipient/read state/creation time.

## Validation Considerations
- Preserve Mongoose enum values and numeric ranges.
- Trim and normalize email addresses.
- Reject passwords shorter than six characters before hashing.
- Validate ObjectId references before database operations.
- Prevent public registration from accepting a role.
- Use centralized error handling for duplicate keys and validation failures.
- Keep password fields out of Mongoose query results unless explicitly needed for authentication.

## Unresolved Database Decisions
- Whether soft deletion will apply consistently to every domain entity.
- Whether campaign targeting criteria need a reusable search-schema structure.
- Whether activity events require immutable append-only retention.
- Whether notification records should expire automatically after a retention period.
- Whether a separate analytics collection or materialized view is needed at scale.
