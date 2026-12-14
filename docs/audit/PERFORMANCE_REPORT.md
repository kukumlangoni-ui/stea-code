# Performance checkpoint

Vite uncompressed HomeV2 JS measured 1,239.00 kB before and 1,238.82 kB after. Final admin chunk was 362.33 kB and main index 335.89 kB. The difference is too small to establish a user-visible speed improvement.

One offline Chrome run measured homepage DOMContentLoaded end at 41 ms for 1440 px, 45 ms for 768 px and 25 ms for 390 px. Height was 900 px. All 33 samples had no document-level horizontal overflow at observation time. Data was synthetic, third-party requests blocked and route checks sampled after 1.1 seconds. These timings exclude real service latency and do not establish interactive readiness.

Next measure cold and warm LCP, CLS, INP, CPU throttling, memory after repeated modal use, WebGL cleanup, reduced motion, scrolling and iframe counts. Profile the home chunk and embedded seed documents before splitting code. No field or Lighthouse score is claimed.
