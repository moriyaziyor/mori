# Mori Security Specification

## Data Invariants
1. **Default Deny**: Any unmatched Firestore path is denied (`allow read, write: if false;`).
2. **Books Visibility & Mutation**: Unauthenticated readers can only read books with `isPublished == true`. Only verified admins (`isAdmin()`) can create, edit, lock/unlock, or delete books, except readers may increment `views` by strictly `+1` (`affectedKeys().hasOnly(['views'])`).
3. **Chapters Integrity**: Chapters belong to an existing parent book (`exists(/databases/$(database)/documents/books/$(bookId))`), enforce `bookId == incoming().bookId`, and unpublished chapters are readable only by `isAdmin()`.
4. **Anonymous Questions**: Readers may submit questions only with `status == 'pending'`, `answer == ''`, bounded length (`2..600`), and server-enforced `createdAt == request.time`. Pending questions are private to `isAdmin()`; only `answered` questions are publicly listable/readable.
5. **No Shadow Fields or Oversized Payloads**: Every write verifies `keys().hasAll(...) && keys().hasOnly(...)`, strict field types, and bounded `.size()`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated `books` create with arbitrary fields.
2. Unauthenticated `books` update attempting to flip `isLocked: false` or `isPublished: true`.
3. Unauthenticated `books` view update with `views: existing().views + 500` or extra ghost field `isFeatured: true`.
4. Unauthenticated `books` delete.
5. Unauthenticated `chapters` create without parent book or mismatched `bookId`.
6. Unauthenticated `questions` create with `status: 'answered'` and pre-filled `answer`.
7. Unauthenticated `questions` create with a 2,000-char spam string or spoofed past `createdAt`.
8. Unauthenticated `questions` update or delete.
9. Non-admin authenticated user attempting to read `status == 'pending'` questions via `list`.
10. Admin email spoof attempt where `email_verified == false`.
11. Document ID poisoning (`bookId` > 128 chars or containing `/` / `$`).
12. `admins/{uid}` self-promotion write by non-admin user.
