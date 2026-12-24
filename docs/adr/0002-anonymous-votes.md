# Enforce one vote per anonymous identifier

Registration would add friction and IP uniqueness would exclude people on shared networks. PostgreSQL enforces one vote per signed browser identifier. Clearing the cookie or changing browsers can lose access to results and allow another vote.

## Confirmation timing

The Next.js app reads any existing cookie on arrival. It requests a new identifier only on Confirm vote, before the database write, so losing the submission response does not lose the ability to retrieve the vote. Browsers with Web Locks serialize first-time cookie creation across tabs. Without that API, simultaneous first confirmations can receive different identifiers.

The cookie lasts up to 365 days from issuance without renewal on reads. It can remain after a failed attempt. Previously issued cookies retain their original expiry. The historical Worker used 400 days and issued on arrival.

Engagement requests omit credentials and referrers. The aggregate ballot and returning counts reflect the state already displayed. Never send a browser identifier or pick to the event endpoint.
