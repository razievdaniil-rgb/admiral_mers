# mercedes-admiral.com — DNS switch, 29 November 2026

Before switching, Timeweb showed the domain as not bound to a website folder.
The website A records were:

| Host | Type | Value | TTL |
| --- | --- | --- | --- |
| mercedes-admiral.com | A | 176.57.65.186 | 600 |
| www.mercedes-admiral.com | A | 176.57.65.186 | 600 |

Target: GitHub Pages repository `razievdaniil-rgb/admiral_mers`, with the custom
domain configured there before DNS changes. Vite assets are built for `/`.
Use GitHub Pages A records for the apex and `www` CNAME to
`razievdaniil-rgb.github.io` (no repository path).

Preserve all mail records, including MX, SPF, DKIM and other TXT records.
Do not alter nameservers or the old website files.

## DNS rollback

Restore both website A records above (replace the new apex values and the www
CNAME). Keep the old hosting/site subscription and original project intact.
This restores routing only: no verified archive of the old site or its database
has been created because Timeweb file/backup access is currently payment-blocked.
DNS caches may delay either switch. The old endpoint must still be operational
for rollback to restore service.
