# v1 baseline: Lighthouse, 9 December 2026

Measured on the live site, https://sabbirhossainc.github.io/ (commit `0d5d452`, tag `v1-legacy`).
Lighthouse 12, headless Chrome, one run each. Full reports are in this folder (`.report.html` opens in a browser).

| Category       | Mobile | Desktop | v2 target |
| -------------- | -----: | ------: | --------: |
| Performance    |     70 |      84 |       95+ |
| Accessibility  |     86 |      87 |       100 |
| Best practices |    100 |     100 |       100 |
| SEO            |     91 |      91 |       100 |

| Metric                | Mobile | Desktop | v2 target |
| --------------------- | -----: | ------: | --------: |
| LCP                   |  6.9 s |   1.7 s |   < 2.0 s |
| FCP                   |  3.0 s |   1.0 s |           |
| CLS                   |  0.009 |   0.178 |    < 0.05 |
| TBT                   | 110 ms |    0 ms |           |
| Page weight, requests | 6,934 KiB, 40 | same |      |

## What fails (mobile)

- **Performance:** render-blocking resources (about 1.9 s), images not resized or in a modern format (about 4.7 MB to save), no preconnect, LCP image not preloaded.
- **Accessibility:** buttons and links with no accessible name (icon-only social links, the theme toggle), and low colour contrast.
- **SEO:** no meta description.

The plan's audit guessed lower scores (performance 3/10, accessibility 3/10, SEO 2/10). The measured numbers replace those guesses. The problems it listed are the ones Lighthouse flags.
