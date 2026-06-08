# Security Specification - Hello Beautiful E-Commerce

## 1. Data Invariants
- **Products**: Can only be read by anyone. Can only be written/updated/deleted by authenticated checkout admins. Stock numbers must be non-negative integers.
- **Orders**: Anyone can create an order. To read or search an order, one must either know the unique Order ID (for tracking page and delivery slips) or be the authenticated admin. Only admins can update the status field of an order.
- **Members**: Created or updated automatically upon order completion. Can only be read, queried, or updated by authenticated admins to prevent public PII leak.
- **Chats**: Anyone can write and read chat messages (so users can chat, and admins can respond in the dashboard panel). Messages require valid `userName` and `message` strings.
- **HomeAdvertisements**: Can be read by anybody. Admin can write/update/delete marketing ads.

## 2. The "Dirty Dozen" Payloads (Denial Tests)
1. **Unauthenticated Product Create**: Attempting to create a product without admin authentication.
2. **Admin Spoofing on Product Put**: Attempting to edit a product price by setting email to `tanvir.khc@gmail.com` on client side.
3. **Product Price Value Poisoning**: Injecting floating price `-999` or string price to original product buyingPrice.
4. **Member Database Read (PII Leak)**: Querying the `members` collection (emails/numbers) without admin authentication.
5. **Unauthorized Order Status Shift**: A customer attempting to update their order `status` to "Delivery Done".
6. **Order Path Poisoning**: Attempting to push garbage characters `../` or extremely long ID string (>256 chars) as Order path variable.
7. **Ad hijacking**: Editing promotional discount tags without admin authentication.
8. **Malicious Chat Flood**: Writing a chat message with field `message` of size over 10KB.
9. **Zero Price Checkout Hack**: Modifying order cart arrays or overall pricing calculations to zero or negative amounts with missing required keys.
10. **Admin Privilege Self-elevation**: Writing to `/admins/{uid}` document to bootstrap self as admin.
11. **Immortality Field Bypass**: Attempting to update `createdAt` of an active checkout order record after creation.
12. **Client-Controlled Timestamp Attack**: Pushing a raw custom client string to order `timestamp` instead of `request.time`.

## 3. Real Security Rules Strategy
We will implement Firestore rules validating data types, sizes, mandatory fields, status restrictions, and role checks based on the authenticated admin user `tanvir.khc@gmail.com` or explicit admin collection registration.
