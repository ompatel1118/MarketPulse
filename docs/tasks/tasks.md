# Tasks
Status: Implemented; live authenticated read endpoint verified 2026-12-07; write/persistence integration tests use mocked models and remain pending against an isolated test database.

Task CRUD, assignment, completion timestamps, overdue calculation, search/filter/sort/pagination, role scoping, related-record validation, task history, and assignment/completion notifications are implemented. Backend task creation/update/list behavior and frontend due/status/form rules are covered by automated tests. Do not use Atlas for destructive acceptance tests.
