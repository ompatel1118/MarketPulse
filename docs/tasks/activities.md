# Activities and Intent Scoring
Status: Implemented; final isolated acceptance verified activity ingestion and related company scoring persistence, then injected a notification-write failure and confirmed the activity and score both rolled back. Created activity records were removed by exact ID. Activity has no update/delete API; automated tests additionally cover scoring caps and deduplication.

Public activity submission, duplicate eventKey protection, backend scoring, company classification, website lead creation, and high-intent notifications are implemented.
