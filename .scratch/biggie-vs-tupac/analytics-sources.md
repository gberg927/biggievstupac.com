# Cloudflare evidence for issue 11

Cloudflare counts successful HTML responses as page views. A direct entry or a page view referred by another hostname starts a visit. A visit can include multiple views, and one person can generate many visits. [High-level metrics](https://developers.cloudflare.com/web-analytics/data-metrics/high-level-metrics/)

Cloudflare describes collecting usage metrics without cookies, local storage or fingerprinting. These aggregates cannot establish whether someone returned. Leave returning-user rates unreported. [Privacy and Vitals Explorer](https://developers.cloudflare.com/web-analytics/data-metrics/core-web-vitals/)

The [Web Analytics FAQ](https://developers.cloudflare.com/web-analytics/faq/) documents GraphQL access and dynamic sampling via `sampleInterval`. Web Analytics lacks custom events. An interaction that leaves the page unchanged contributes no dedicated action count.

For action conversion, count eligible page loads with at least one successful action divided by eligible loads in the same time window. Emit exposure and first success through the same channel, deduplicating in memory per load. Reloads count again. Delivery loss and sampling can distort the ratio.

A [Worker with an Analytics Engine binding](https://developers.cloudflare.com/analytics/analytics-engine/get-started/) can record allowlisted event names via `writeDataPoint()`. Query aggregates server-side with the [SQL API](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/). Exclude identifiers, IPs, headers, URLs and free text from events. Review request logging separately. This is a proposed design. Live ingestion and account access remain unverified.

For Analytics Engine queries, count events with `sum(_sample_interval)`. For numeric flags use `sum(flag * _sample_interval)`. These weights differ from the Web Analytics GraphQL field. [Sampling and weighted queries](https://developers.cloudflare.com/analytics/analytics-engine/sampling/)

Budget both the Worker requests and the data points. The [Analytics Engine pricing table](https://developers.cloudflare.com/analytics/analytics-engine/pricing/) lists 100,000 writes and 10,000 queries per day on Workers Free. A separate Worker request per action also competes with [the Worker request allowance](https://developers.cloudflare.com/workers/platform/pricing/). Recheck before launch.
