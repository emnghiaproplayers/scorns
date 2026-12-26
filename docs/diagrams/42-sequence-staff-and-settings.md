# Changing a staff account and the store settings

Both are for the admin only. An account change is one transaction under a lock on the admin rows, so the shop can never be left without an admin. The waiting times apply to orders placed afterwards.

Editable file: [drawio/42-sequence-staff-and-settings.drawio](drawio/42-sequence-staff-and-settings.drawio)

```mermaid
sequenceDiagram
    autonumber
    participant U as Admin
    participant W as Website
    participant A as API
    participant D as Database
    Note over U,D: Lock an account or change its role
    U->>W: confirm the change
    W->>A: PATCH /admin/staff/{id}
    A->>D: BEGIN, lock admin rows
    A->>A: refuse: yourself, last admin, shipper on the road
    A->>D: update, hand back deliveries, delete sessions, audit
    A-->>W: the account, or 409
    Note over U,D: Store settings
    U->>W: save hours and waiting times
    W->>A: PUT /admin/settings
    A->>D: branch, store settings and audit line together
    A-->>W: the saved settings
    A->>D: next order: read holdMinutes and grace minutes
```
