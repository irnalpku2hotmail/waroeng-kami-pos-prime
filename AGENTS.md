# Architecture Rules

- Keep POS sale-unit conversion, base-stock math, and tier-price calculation in a pure helper module, with POS UI and persistence consuming its validated snapshots so inventory logic can be tested independently.
- Protect remote MCP with Supabase OAuth and caller-scoped clients, authorizing staff reports from the verified caller's profile so database permissions remain authoritative.
- Keep loyalty balances server-managed: award from validated POS/order events and redeem atomically, because client-supplied balances are forgeable.
- Enforce product price-variant and Flash Sale write permissions with Supabase row-level policies; frontend role checks are usability only.
- For public asset buckets, block anonymous object listing through storage row-level policies while preserving direct public URLs.
