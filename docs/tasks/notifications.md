# Notifications
Status: Implemented; authenticated list endpoint returned HTTP 200 against Atlas on 2026-12-07.

User-scoped pagination, unread counts, read/unread/read-all/delete operations, and due-task checks are implemented. Persistent local hosting can deliver through authenticated Socket.IO rooms; Vercel uses authenticated polling every 30 seconds. A Vercel Cron endpoint calls the due-task checker once daily on the Hobby plan and scans a 48-hour window. Final isolated acceptance verified persisted list/read/unread/delete behavior, live Socket.IO room isolation and revocation, and the notification index in `marketpulse_crud_test`. Notification creation remains internal to application workflows.
