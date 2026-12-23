# Architecture rules
- Use a shared endorsement workspace in Policies and Fleet Management so both views read the same tenant-scoped records.
- Confirm endorsement imports through a parameterized database transaction so document metadata and vehicle changes succeed or roll back together.
- Use invoker-scoped endorsement procedures and existing RLS for all participating records; never elevate frontend privileges.
- Parse every PDF page locally and analyze sequential text batches or scanned-page images through a server-only streaming extraction function.
- Use BrandIcon as the Iconly adapter, retaining specialist icons with no licensed equivalent rather than changing their meaning.
- Use VehicleThumbnail and a shared category selector for fleet row illustrations so desktop and mobile display the same vehicle type without per-row image generation.
- Keep endorsement document classification separate from issuance status so document grouping never grants coverage to a proposal or calculation.
- Use IconAction for view/edit/delete row actions and ChoiceBlock for checkbox options in dialogs so icons, labels and selected states stay consistent.
- Draw dashboard charts with theme tokens through the shared tone scale (charts/tones) rather than hard-coded hex colours so light and dark themes match.
