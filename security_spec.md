# Security Specification for CikguSync

## 1. Data Invariants
-   A **Training Record** must belong to a authenticated user (`userId` matches `auth.uid`).
-   A **Achievement Record** must belong to a authenticated user (`userId` matches `auth.uid`).
-   Users can only read, create, update, or delete their own records.
-   `createdAt` field is immutable and must be a server timestamp.
-   Certain fields have strict type and size constraints.

## 2. The "Dirty Dozen" Payloads

### Payload 1: Spoofer (Identity Spoofing)
Attempt to create a training record for another user.
```json
{
  "userId": "victim_uid",
  "mainCategory": "Kursus/Latihan",
  "title": "Hack Session",
  "startDate": "2024-01-01",
  "createdAt": "server_timestamp"
}
```
**Expected Result**: `PERMISSION_DENIED`

### Payload 2: Ghost Field (Resource Poisoning)
Attempt to inject a "verified" field that doesn't exist in schema.
```json
{
  "userId": "my_uid",
  "mainCategory": "Kursus/Latihan",
  "title": "Legit Training",
  "startDate": "2024-01-01",
  "createdAt": "server_timestamp",
  "isVerifiedByAdmin": true
}
```
**Expected Result**: `PERMISSION_DENIED`

### Payload 3: Mutant (Type Mismatch)
`durationHours` as a string instead of number.
```json
{
  "userId": "my_uid",
  "durationHours": "ten"
}
```
**Expected Result**: `PERMISSION_DENIED`

### Payload 4: Time Traveler (Client Timestamp)
Using a client-side date instead of server timestamp for `createdAt`.
```json
{
  "userId": "my_uid",
  "createdAt": "2020-01-01T00:00:00Z"
}
```
**Expected Result**: `PERMISSION_DENIED`

### Payload 5: Overseer (Illegal Read)
Authenticated user tries to list all trainings (blanket read).
**Query**: `db.collection('trainings').get()` (without where clause)
**Expected Result**: `PERMISSION_DENIED`

### Payload 6: Eraser (Illegal Delete)
User A tries to delete User B's achievement.
**Expected Result**: `PERMISSION_DENIED`

### Payload 7: Oversizer (Data Bloat)
Title field exceeds 200 characters.
```json
{
  "title": "A".repeat(201)
}
```
**Expected Result**: `PERMISSION_DENIED`

### Payload 8: ID Poisoner (Junk ID)
Creating document with a 2KB junk character ID.
**Expected Result**: `PERMISSION_DENIED` (via `isValidId`)

### Payload 9: Immutable Breaker (Update Invariant)
Attempt to change `userId` of an existing record.
**Expected Result**: `PERMISSION_DENIED`

### Payload 10: State Shortcut (Terminal Lock)
*N/A for this app as there is no status field currently, but we'll guard against unauthorized updates.*

### Payload 11: PII Blanket Read
Listing users (if we had a users collection).
**Expected Result**: `PERMISSION_DENIED`

### Payload 12: Orphan Maker
Creating a record without required fields.
**Expected Result**: `PERMISSION_DENIED`

## 3. Test Runner
(This would be implemented in `firestore.rules.test.ts` if used in a local test env, but here we enforce via rules generation logic).
