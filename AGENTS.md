# Architecture rules
- Use a shared endorsement workspace in Policies and Fleet Management so both views read the same tenant-scoped records.
- Confirm endorsement imports through a parameterized database transaction so document metadata and vehicle changes succeed or roll back together.