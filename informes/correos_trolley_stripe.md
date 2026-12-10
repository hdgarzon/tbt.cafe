# Borradores — preguntas por escrito antes de firmar (TBT-5, paso 2)

No enviados. Salen de §7 de `docs/tbt5-paso2-envio-ach.md`.

---

## A Trolley (formulario "Contact sales" o "Book a demo" en trolley.com)

**Subject:** ACH payouts to US bank accounts held by non-US residents — compliance questions

Hello,

We run tbt.cafe, a marketplace for registered artworks operated by 88 Greenwich Ave LLC
(Connecticut, US). We pay sellers and royalty holders. Where Stripe Connect has full accounts, we
use Connect. Everywhere else, we want to pay by ACH to a US bank account in the person's own name.
Many of these people live in Colombia or Argentina and hold their accounts through fintechs such as
ARQ (Lead Bank).

Before we commit, could you confirm in writing:

1. Do you pay, by domestic ACH, a US bank account held by an individual who lives in Colombia or
   Argentina?
2. Do you check `accountHolderName` against the bank's records, or verify account ownership in any
   other way? If so, how, and at what step?
3. Is AML watchlist screening repeated before each payment? Does a `blocked` status stop the
   payment?
4. Is a payment held until a valid W-8BEN or W-9 is on file? Do you file 1042-S as well as 1099?
5. Which event and code tell us that an ACH was returned?
6. Which modules cover points 1 to 4, and what pricing would you offer at around 100 recipients
   paid four times a year, growing?

Thank you,
Henry Garzon
tbt.cafe — 88 Greenwich Ave LLC

---

## A Stripe (ventas: https://stripe.com/contact/sales)

**Subject:** Connect platform — ACH payouts to US bank accounts of non-US residents

Hello,

We're a US Connect platform (88 Greenwich Ave LLC, Connecticut). We pay our sellers and royalty
holders through Connect, using v2 accounts with the recipient configuration. Some of them live in
countries Connect doesn't cover for bank payouts, such as Colombia and Argentina. They hold US
bank accounts in their own names.

Is there any route, even one that isn't self-serve, for us to pay those people by ACH to their US
account while Stripe keeps identity verification, sanctions screening and W-8BEN collection? From
the documentation, Connect requires a bank account in the connected account's own country, and
Global Payouts only pays recipients whose country is the US.

A written answer either way would help. We have to decide which provider to use.

Thank you,
Henry Garzon
tbt.cafe — 88 Greenwich Ave LLC
