# Notifications
Status: Implemented; authenticated list endpoint returned HTTP 200 against Atlas on 2026-12-07.

User-scoped pagination, unread counts, read/unread/read-all/delete operations, Socket.IO user rooms, and due-task checks are implemented. Final isolated acceptance verified persisted list/read/unread/delete behavior, live Socket.IO room isolation and revocation, and the notification index in `marketpulse_crud_test`. Notification creation remains internal to application workflows.
