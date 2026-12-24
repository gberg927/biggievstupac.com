# Delay voter recognition until confirmation
Status: resolved
Type: task
Blocked by: 09

Disclose the 365-day voter cookie at confirmation. Keep browsing and cancellation free of new voter cookies. Preserve recovery and cookie-free event requests. Verify browser storage and document launch checks.

## Answer

The new session endpoint issues the cookie only on confirmation. Local Chromium checks covered no voter cookie or Web Storage during selection, cancellation, recovery after a lost response, and concurrent confirmation from two tabs. Hosted storage and legal review remain launch checks.
