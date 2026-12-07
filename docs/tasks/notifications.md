# Notifications
Status: Implemented; authenticated list endpoint returned HTTP 200 against Atlas on 2026-12-07.

User-scoped pagination, unread counts, read/unread/read-all/delete operations, Socket.IO user rooms, and due-task checks are implemented. Automated controller tests cover notification state actions and task events; live mutation acceptance is reserved for an isolated test database.
