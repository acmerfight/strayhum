# Delivering strayhum.com (Cloudflare Worker, no ICP) to mainland-China mobile visitors, and starting overseas audio streams fast

Scope note: research done 2026-12-06 with ~15 search/fetch calls. Primary sources were available for Cloudflare China Network rules and GFW QUIC censorship (peer-reviewed). Most performance numbers for Cloudflare-from-China are from individual Chinese blogs and vendor comparisons, not systematic studies; they are flagged as such. No probes were run.

## 1. How Cloudflare (Free/Pro, Workers + static assets) traffic from mainland China is routed, and how fast it is

### Takeaway
Without the Enterprise-only China Network, mainland visitors are served from Cloudflare PoPs outside the mainland, and which PoP depends on the carrier and even the city-level AS: reports in 2026 put China Mobile mostly on HKG, China Unicom mostly on LAX, and China Telecom home broadband on AMS (Amsterdam). A 2026 Chengdu Mobile measurement, however, landed on SJC (San Jose) with a ~6 s cache-HIT page fetch. Treat a cross-border Cloudflare round trip from a mainland phone as 150–300+ ms with heavy evening loss, and connection setup as sometimes taking more than a second. Nothing suggests Workers static assets get a better path than any other proxied zone on the same plan.

### Cited Findings
- Cloudflare says plainly that "users within China may experience more latency and packet loss when accessing content from data centers outside China." This is the reason it gives for the China Network. — [Cloudflare China Network page](https://www.cloudflare.com/en-us/china-network); [Cloudflare web analytics/China search summary](https://www.cloudflare.com/en-au/network/china/)
- The China Network runs on about 35 data centers in mainland China, operated by JD Cloud. — [Cloudflare China Network](https://www.cloudflare.com/en-us/china-network)
- Cloudflare's FAQ: when an ICP is revoked, "Cloudflare will reroute the traffic for the affected domains to the nearest data centers outside of China". This is the default path for every zone not on the China Network. The FAQ does not name the data centers. It also says Cloudflare Pages is not available in mainland China, and that internal testing found "IPv6 connections in Mainland China are more reliable and offer better latency" (no figures given). Page metadata: modified 2026-12-01. — [Cloudflare China Network FAQ](https://developers.cloudflare.com/china-network/faq/)
- Per-carrier landing PoPs, from real-user `colo` records, published 2026-02-06 (an individual blog: qualitative, no latency numbers or sample sizes):
  - China Mobile mostly lands at HKG, including city-level AS and AS9808, with "only a few cases" reaching the US.
  - China Unicom mostly lands at LAX. City-level AS users "always" go to LAX, while AS4837 backbone/provincial users can reach HKG. Some Beijing users are sometimes blackholed.
  - China Telecom home broadband lands at AMS (itdog multi-node tests showed "100% 去 AMS"). Hand-picked "optimized" IPs land at SIN, and premium CN2/AS4809-class users land at HKG.
  — [heiok.com, 国内三大运营商访问 Cloudflare CDN 的真实路径分析](https://heiok.com/Cloudflare-CDN-Tracing-in-China.html)
- A conflicting data point from July 2026, a Cloudflare Free zone measured from a Chengdu China Mobile home line:
  - One curl of the homepage (`cf-cache-status: HIT`, cf-ray suffix **SJC**): DNS 0.001 s, TCP connect 1.278 s, TLS done 2.268 s, TTFB 3.083 s, total 6.073 s.
  - Five fetches of the same static file through Cloudflare took 1.52–2.72 s each. The same file direct from an Alibaba Cloud ECS took 0.14–0.34 s after the first DNS-cold request.
  - boce.com multi-city averages for the static file: Cloudflare 1.755 s (Telecom 2.297 / Mobile 1.862 / Unicom 1.104) vs ECS 0.478 s (Telecom 0.36 / Mobile 0.675 / Unicom 0.391), so Cloudflare was about 3.6x slower.
  - boce homepage runs swung from 5.245 s average (Mobile 7.286 s, Unicom 7.341 s) to 1.256 s a little later.
  — [shuijingwanwq.com, Cloudflare 免费版适合中国大陆 WordPress 主站吗 (2026-07-05)](https://www.shuijingwanwq.com/2026/07/05/18913/)
- A Cloudflare Community thread reports China Unicom ICMP latency to free-plan IP ranges rising from ~200 ms to >1000 ms between about 22:00 and 01:00. The thread returned 403 to the fetch tool, so this comes from the search summary only. — [Cloudflare Community: Very High Latency Issue from China Unicom to Cloudflare Free Plan IP Range](https://community.cloudflare.com/t/very-high-latency-issue-from-china-unicom-to-cloudflare-free-plan-ip-range/846064)
- A December 2025 blog (updated July 2026) on CloudflareSpeedTest says default-assigned Cloudflare IPs give ~200–300 ms "sometimes with packet loss", that free users are assigned HK/JP/KR/US-West nodes, and that peak hours are 20:00–24:00. It reports first-screen load 5.2 s → 1.1 s after switching to a "preferred" IP. Low-quality source: internally inconsistent figures and illustrative (fake) IPs. — [eastondev.com CloudflareSpeedTest guide](https://eastondev.com/blog/en/posts/dev/20251201-cloudflare-speedtest-guide/)
- Vendor comparisons (commercial bias, methods unclear) disagree widely on mainland latency to Cloudflare: 187–218 ms in one, 400–1200 ms for Free/Pro in another. — [YewSafe no-ICP CDN comparison 2026](https://www.yewsafe.com/guides/best-no-icp-cdn-providers-china-2026); [YewSafe CDNs for mainland China 2026](https://www.yewsafe.com/blog/1786672951819)
- A September 2026 report on a Workers-hosted API used from mainland China: 10–45% of requests failed, and successful responses took 1–11 s. Moving the API to a mainland server stabilized responses at ~1.2 s. It also says requests to a `*.workers.dev` address from a mainland server timed out, and recommends custom domains (no comparison measured). — [yunmao.cloud, Cloudflare 国内访问慢怎么办？Pages 与 Workers 实测](https://yunmao.cloud/speed/cloudflare/)
- One user reports Argo Smart Routing (a paid add-on) bringing a mainland-facing site from "nearly 50 seconds" down to 200+ ms. Single anecdote. — [qiulaidongfeng: Argo Smart Routing in Chinese mainland](https://qiulaidongfeng.github.io/en/my-experience-with-cloudflare-argo-smart-routing---greatly-improving-access-speed-in-chinese-mainland/)
- Chinese-language summaries agree that Unicom detours are reported most often, but disagree on whether Mobile or Telecom is the stable one. Typical quoted ranges are 80–200 ms off-peak and >300 ms at peak. — [smzdm Cloudflare Tunnel 实测](https://post.smzdm.com/p/am97m52k/); [sohu 国内服务器接入 Cloudflare](https://www.sohu.com/a/977642421_122457490)

### Inferences
- The Chengdu Mobile trace (connect 1.28 s, then about 1 s more for TLS) fits an initial SYN being lost and retransmitted (Linux's initial RTO is 1 s), followed by a lossy, slow TLS exchange to SJC. For a mainland mobile user, **each new HTTPS origin can cost 1–3 s before the first byte**, not just 2–3 RTTs. This alone could explain much of the owner's ~10 s to first sound once you add HTML → JS → stations.json → stream origin.
- Routing is decided per carrier/AS and changes over time, so a single colo measurement from the owner's phone will not generalize. Real-user `cf.colo` logging is the only reliable source (the Worker already sees `request.cf.colo` and `request.cf.asn`). Logging country + ASN + colo + RTT (`request.cf.clientTcpRtt`) for CN visitors would give strayhum its own ground truth.
- Upgrading Free → Pro/Business does not get a zone into mainland PoPs (that needs Enterprise + China Network + ICP). Argo Smart Routing helps only the edge↔origin leg, and strayhum has no origin (static assets are served at the edge), so Argo is unlikely to help. This is inference: none of the sources tested Argo with Workers static assets.
- Cloudflare's own claim that IPv6 is "more reliable" in the mainland suggests keeping AAAA records (the Cloudflare default) is worthwhile. It is unverified for non-China-Network zones.

### Gaps
- No systematic 2024–2026 study (academic or RIPE Atlas–style) of Cloudflare Free/Pro performance from mainland carriers was found. Every number above is an individual or vendor measurement.
- No source distinguishes Workers static assets from cached proxied content. Presumably they are identical at the edge, but this is unverified.
- No source covers 5G/4G mobile specifically, as opposed to home broadband. Mobile radio adds its own latency on top of the cross-border path.
- No confirmed 2025–2026 Cloudflare routing policy change for China was found.

## 2. Alternatives: what needs an ICP licence and what doesn't (EdgeOne, Alibaba, HK origins, Vercel/Netlify), plus ICP basics

### Takeaway
Anything that serves from mainland-China nodes requires an ICP filing (备案) for the domain; Cloudflare's China Network also requires Enterprise and JD Cloud content vetting. Without an ICP, the options are all "serve from just outside the border" (HK/SG/JP), and there quality depends on the provider's peering with the three carriers. Tencent EdgeOne's Hong Kong presence is the most-discussed no-ICP option, but its proper "mainland network optimization" is Enterprise/beta. ICP is tied to server location, so a personal site hosted abroad does not need one.

### Cited Findings
- **Cloudflare China Network requirements:**
  - It is a separate add-on for Enterprise customers, and not all products are available.
  - An ICP filing/licence is required for each apex domain, and the ICP number must be shown in the page footer.
  - JD Cloud reviews each domain's content, which needs the ICP number, a content description, and a signed self-attestation.
  - Neither Cloudflare nor JD Cloud obtains ICPs for customers.
  - If the ICP is revoked, JD Cloud may suspend service.
  — [Cloudflare China Network docs](https://developers.cloudflare.com/china-network/); [China Network FAQ](https://developers.cloudflare.com/china-network/faq/); [Cloudflare–JD Cloud partnership blog](https://blog.cloudflare.com/cloudflare-partners-with-jd-cloud/)
- **ICP rule:** the requirement depends on where the server/serving node is, not on the owner's nationality or where visitors are. Overseas servers (HK, Macau, Taiwan, SG, JP, KR, US) need no ICP. A CDN in front of a foreign origin still needs ICP if it serves from mainland nodes. — [Alibaba Cloud ICP FAQ](https://help.aliyun.com/knowledge_detail/102270.html); [SSD Nodes: VPS for China offshore vs mainland](https://www.ssdnodes.com/learn/lang/zh-hans/vps-for-china-offshore-vs-mainland); [Alibaba Cloud ICP access process](https://help.aliyun.com/zh/icp-filing/access-to-the-registration-process)
- Alibaba Cloud CDN documents that choosing "全球（不包含中国内地）" (global excluding mainland) as the acceleration region needs no MIIT filing. — [Alibaba Cloud CDN: change accelerated region](https://help.aliyun.com/zh/cdn/user-guide/change-the-accelerated-region)
- Personal ICP filings are possible (individuals, and foreigners with a fixed residence in China, per Alibaba Cloud), but only on a mainland provider's platform. — [Alibaba Cloud ICP FAQ](https://help.aliyun.com/knowledge_detail/102270.html)
- **Tencent EdgeOne:**
  - It markets its free plan as "全球首个支持中国访问的免费 CDN" (the world's first free CDN that supports access from China).
  - Its global-to-China solution routes international traffic "经香港/新加坡接入点" (through HK/SG access points), physically isolated from regulated mainland traffic, and claims 2,300+ mainland nodes and 400 Tbps.
  — [EdgeOne global-to-china](https://edgeone.ai/zh/solutions/global-to-china)
- EdgeOne's "中国大陆网络优化（国际加速）" (mainland network optimization) accelerates mainland users of the "全球可用区（不含中国大陆）" (global zone excluding mainland) via HK PoPs and Tencent's backbone. As of an August 2024 article, it was Enterprise-plan only, in closed beta, and billed extra. — [Tencent Cloud developer article (2024-08)](https://cloud.tencent.com/developer/article/2447974)
- EdgeOne's rules for an unfiled domain: you can use overseas nodes, but choosing "中国大陆" (mainland China) as the acceleration region with your own domain requires ICP. Reported HK-node latency varies wildly by source: "~50 ms TTFB at evening peak" for Telecom/Unicom in a 2026 HK no-ICP CDN roundup, versus "250 ms+ non-Mobile, <100 ms Mobile" in a personal blog. Pointing an unfiled domain at hand-picked EdgeOne IPs reportedly got one user's domain frozen for "恶意解析" (malicious resolution) within two days. — [vpsguo 2026 香港免备案CDN](https://www.vpsguo.com/post/253.html); [acofork: 关于我折腾了一晚上 EdgeOne](https://www.acofork.com/posts/edgeone/); [naiun EdgeOne review](https://naiun.net/blog/tencent-edgeone-cdn-review/); [CSDN Cloudflare→EdgeOne 对比](https://blog.csdn.net/qq_44742109/article/details/150995799)
- A NodeSeek user found that half of Alibaba ESA's edge IP pool was black-holed from the mainland, and some EdgeOne edge IPs were unreachable on China Unicom. Personal test. — [NodeSeek post](https://www.nodeseek.com/post-976470-1)
- Vercel's knowledge base (quoted by Tencent CloudBase) says Vercel "does not have servers or CDN nodes in mainland China". On a Netlify community thread, staff said "There is no official solution for a nation blocking access." An unmeasured estimate puts Netlify TTFB from China at 200–500 ms. — [Tencent CloudBase blog 2026-04-20](https://cloudbase.cloud.tencent.com/en/blog/2026/04/20/2026-cloudbase-deployment-domestic-choice)
- Community projects periodically re-test Vercel/Netlify/Cloudflare edge IPs from China and rewrite A records to the fastest. This shows the default anycast assignment is often poor. — [xingpingcn/enhanced-FaaS-in-China](https://raw.githubusercontent.com/xingpingcn/enhanced-FaaS-in-China/main/README.md)

### Inferences
- For strayhum, no-ICP options rank roughly like this:
  - (a) Stay on Cloudflare and minimize the number and size of cross-border round trips. This is the cheapest and fully in the owner's control.
  - (b) Serve mainland visitors the critical bytes from a no-ICP HK/SG CDN or host with good CN2/CMI/CUG peering. This needs a separate hostname or DNS geo-steering. Cloudflare's free DNS has no per-carrier/geo answers, so it would mean another DNS provider or a second hostname chosen client-side.
  - (c) Get an ICP (domestic hosting, real-name filing) and put a mainland CDN in front. This is the only path to mainland-edge latency, but it adds compliance obligations and content-review risk.
- An HK edge only helps if the visitor's carrier actually routes to HK. The China Mobile → HKG pattern is the most favourable, which matters because the owner seems to be on mobile.
- Hand-picked "优选 IP" (preferred IP) tricks on a production domain are fragile and can breach provider terms (the EdgeOne freeze report). They are not a recommended path for a public art site.

### Gaps
- Current (late-2026) EdgeOne plan matrix: whether the free/personal plans include any mainland optimization without ICP, and at what price. The 2024 info may be stale, and the pricing page was not fetched.
- No independent measured comparison of Fastly or Akamai (non-China-network) performance from mainland mobile networks was found. Akamai and Fastly China delivery likewise require ICP via local partners (not verified in this pass).
- Deno Deploy behaviour from China: no sources found.

## 3. Protocol behaviour on cross-border links: QUIC/HTTP3, handshakes, origins, DNS, SNI/ECH

### Takeaway
The GFW does block QUIC, but only for domains on a QUIC-specific SNI blocklist (≈58k FQDNs, since 2024-04-07). An unlisted personal domain is not expected to be affected, and the authors did not see general QUIC degradation. No measured evidence of blanket UDP/QUIC throttling by carriers was found, only anecdotes. On a 150–300 ms, lossy path, each new origin (DNS + TCP + TLS) is the dominant cost, so the number of distinct origins on the critical path matters more than anything else. Cloudflare's ECH is not directly blocked by China. China instead blocks the encrypted DNS clients need to get ECH keys.

### Cited Findings
- **GFW QUIC censorship (USENIX Security 2025, Best Paper Honorable Mention):**
  - Since 7 April 2024 the GFW decrypts QUIC client Initial packets and blocks on SNI, "regardless of the server IP address".
  - A match drops client→server packets on the (src IP, dst IP, dst port) 3-tuple for 180 s (one direction only, no RST).
  - 58,207 unique FQDNs were blocked over Oct 2024–Jan 2025, about 55–60% of the size of the DNS blocklist, and 38,451 of them actually support HTTP/3.
  - Blocking is non-deterministic: it peaks in the early morning, is lowest during the day, and is highest in Beijing, then Shanghai, then Guangzhou. The authors attribute this to the cost of decryption.
  - From 13 March 2025, QUIC from outside China no longer triggers blocking.
  - The authors "observed no network degradation during our experiments". Browsers connect over TCP first and try QUIC only when it is advertised.
  — [GFW Report paper page](https://gfw.report/publications/usenixsecurity25/en/); [USENIX presentation page](https://www.usenix.org/conference/usenixsecurity25/presentation/zohaib); [NSF PAR record](https://par.nsf.gov/biblio/10656500-exposing-circumventing-sni-based-quic-censorship-great-firewall-china); [Paderborn SysSec summary](https://upb-syssec.github.io/blog/2025/quic-china/)
- The same paper shows the blocking can be abused to cut UDP between hosts in China and abroad, including access to foreign DNS resolvers. — [GFW Report paper page](https://gfw.report/publications/usenixsecurity25/en/); [The Register 2025-08-04](https://www.theregister.com/2025/08/04/china_great_firewall_quic_security_flaws/)
- Claims that "ISP-level UDP throttling in mainland China is selectively applied" (some ports work, varies over time) are anecdotal. — [udp-locating-tool README](https://github.com/udp-locating-tool)
- **ECH:** a FOCI 2025 study found "Neither China nor Iran directly block ECH ClientHello messages; instead both effectively prevent ECH by censoring encrypted DNS resolvers". In its February 2025 scan, virtually all ECH-handshaking servers were Cloudflare. China has blocked the old ESNI extension (0xffce) since 2020 via reset injection, but that detector does not match ECH codepoints. — [FOCI 2025: ECH in Censorship Circumvention](https://petsymposium.org/foci/2025/foci-2025-0016.php); [Lantern corpus finding](https://corpus.lantern.io/findings/2025-niere-encrypted__china-iran-ech-via-dns-censorship/); [IETF TLS list, ESNI blocking in China](https://mailarchive.ietf.org/arch/msg/tls/pdLJtN4O9rbtZicQD0lW8PUltZo/)
- Measured cost of a new cross-border connection from a mainland mobile line: TCP connect 1.28 s and TLS complete 2.27 s on one Chengdu Mobile → Cloudflare SJC sample. — [shuijingwanwq 2026-07-05](https://www.shuijingwanwq.com/2026/07/05/18913/)
- Firefox enabled SNI-slicing by default in v137 as a mitigation, so QUIC behaviour differs by browser. — [GFW Report paper page](https://gfw.report/publications/usenixsecurity25/en/)

### Inferences
- HTTP/3 should be left on (Cloudflare default). For an unlisted domain it costs nothing: the browser races or falls back to TCP. Where UDP gets through, QUIC saves one RTT on a fresh connection (1-RTT combined transport+TLS vs TCP+TLS 1.3 = 2 RTT before the request) and avoids TCP head-of-line blocking under loss. At 200–300 ms RTT that is 200–300 ms per fresh origin. This arithmetic is standard protocol behaviour, not a China-specific measurement.
- HTTP/3 is usually discovered via Alt-Svc on a prior TCP response, or via HTTPS DNS records. So the very first visit's HTML often goes over TCP anyway, and the benefit is larger for subsequent requests and repeat visits.
- TLS 1.3 0-RTT (Cloudflare can enable it per zone) only helps resumed connections on repeat visits. It does not help first contact.
- Every extra hostname on the critical path (the analytics beacon host, a separate stations host, the radio stream hosts) adds at least DNS + TCP + TLS across the border, which on mainland mobile is plausibly 0.6–3 s each when losses hit the handshake. Keeping HTML, JS, fonts and stations.json on the one strayhum.com connection (HTTP/2 or HTTP/3 multiplexed) is the single most important protocol-level choice. The current design already does this, except for the beacon.
- DNS: strayhum.com uses Cloudflare authoritative nameservers. Visitors use carrier resolvers, which then query Cloudflare's anycast NS. The paper shows foreign resolvers can be collateral damage of QUIC blocking abuse, but no source says Cloudflare's authoritative NS are slow or blocked for unlisted domains. A long TTL on the apex record reduces exposure.

### Gaps
- No measurement found of HTTP/3 success rate or speed-up specifically from mainland mobile networks to Cloudflare in 2025–2026.
- No source on whether Cloudflare's authoritative DNS answers are slow from Chinese carrier resolvers.
- No source on SNI-based TCP interference against unlisted Cloudflare-hosted domains. Absence of evidence, not proof.

## 4. Third-party resources that are slow or blocked in China (fonts, CDNs, Cloudflare Web Analytics beacon)

### Takeaway
No source confirms that `static.cloudflareinsights.com` is blocked in China. It is, however, a separate cross-border origin, and ad-blocker filter lists commonly block it. Since it is loaded with `defer` and does not gate the app, its main cost on a constrained mobile link is competing for bandwidth and connection setup. Self-hosting fonts (already done via @fontsource) avoids the well-known Google Fonts problem.

### Cited Findings
- The Cloudflare Web Analytics beacon POSTs metrics to `cloudflareinsights.com/cdn-cgi/rum` (manual setup). Its FAQ does not discuss China. — [Cloudflare Web Analytics FAQ](https://developers.cloudflare.com/web-analytics/faq/)
- Ad-blockers block Web Analytics via the `||cloudflareinsights.com^` rule. A workaround proxies the script and endpoint through the site's own domain (e.g. a Worker route). — [DEV: 解决 Cloudflare Web Analytics 被 AdBlock 屏蔽问题](https://dev.to/ccbikai/jie-jue-cloudflare-web-analytics-bei-adblock-ping-bi-wen-ti-31ag)
- No search result reported the beacon being GFW-blocked. — (negative result; searches documented above)

### Inferences
- Serving the beacon script and RUM endpoint from strayhum.com through the Worker removes a cross-border origin. As a side benefit, CN analytics would stop under-counting due to ad-blockers. The alternative is to load the beacon only after first sound, or skip it for CN visitors (the Worker already knows `cf.country`).
- Any future third-party script, font or CDN (cdnjs, jsDelivr, unpkg, Google Fonts, YouTube, Google Maps tiles) should be self-hosted. The broader unreliability of Google services in China is general knowledge and was not separately sourced in this pass.

### Gaps
- No primary source on the current reachability of Google Fonts, cdnjs, jsDelivr or cloudflareinsights from mainland China in 2025–2026 (not searched in depth because the budget went to the routing evidence).

## 5. Payload strategy for high-RTT, lossy links

### Takeaway
With 150–300+ ms RTT and frequent handshake losses, the critical path should be as few sequential round trips as possible on one connection, carrying as few bytes as possible before the app can make sound. strayhum's current sequence (HTML → 163 KB JS → fonts → ~900 KB brotli stations.json → stream connect) is likely 4–6 sequential cross-border round-trip chains plus about 1.1 MB of slow-start-limited transfer. The 900 KB catalog is the largest single avoidable item before first sound.

### Cited Findings
- On Cloudflare Free from mainland, static-file fetches averaged 1.1–2.3 s per carrier even on cache HIT, versus 0.36–0.68 s from a mainland ECS. — [shuijingwanwq 2026-07-05](https://www.shuijingwanwq.com/2026/07/05/18913/)
- One blog reports average static-resource latency falling from 800 ms to 150 ms and first-screen load from 5.2 s to 1.1 s after moving to a lower-latency Cloudflare IP (low-quality source). The magnitude shows that per-request RTT dominates on this path. — [eastondev CloudflareSpeedTest guide](https://eastondev.com/blog/en/posts/dev/20251201-cloudflare-speedtest-guide/)
- Reports of 10–45% failures and 1–11 s responses for Workers APIs from China mean any request may need a retry or timeout strategy. — [yunmao.cloud 2026-09-25](https://yunmao.cloud/speed/cloudflare/)

### Inferences (no China-specific primary performance guide with numbers was found; these follow from the measurements above plus standard TCP/QUIC behaviour)
- **Do not block first sound on the full catalog.** Inline (or put in the HTML/JS) a tiny "opening set" (e.g. the 61 picks, or a CN-specific subset) so that playback can start right after the JS executes. Then fetch stations.json in the background, at lower priority, after the stream has started. At initcwnd ≈ 10 segments (≈14 KB) and 200–300 ms RTT, ~900 KB needs several RTTs of slow start even with no loss, and more under loss.
- **Start the stream connection as early as possible, in parallel with the app.** The stream origin is a separate cross-border handshake. Starting it right after the user's tap, before three.js scene setup finishes, overlaps the costs. `<link rel="preconnect">` to the likely first stream host only helps if it is known at HTML time. The Worker could inject a CN-appropriate first-station host into the HTML (it already knows `cf.country`).
- **Collapse origins:** one hostname for HTML/JS/fonts/catalog/analytics. Prefer HTTP/3, and keep HTTP/2 coalescing on the single connection.
- **Avoid render-blocking fonts:** use `font-display: swap` or `optional` and preload only the one face needed for the first screen. Fonts should not gate the ready state.
- **Repeat visits:** long `Cache-Control: immutable` on hashed JS/fonts, plus a service worker (or Cache API) holding stations.json with stale-while-revalidate, make the second visit nearly zero cross-border bytes before sound. Repeat visitors also benefit from TLS session resumption and 0-RTT.
- **103 Early Hints:** Cloudflare supports Early Hints for preload/preconnect Link headers. This saves roughly one server-think-time, but HTML from the edge is already fast to generate, so the gain is small compared with removing round trips. (Cloudflare's Early Hints availability for Workers static assets was not verified in this pass.)
- **Timeouts and retries:** on a link where a SYN can be lost (1 s RTO) and requests fail 10–45% of the time, an app-level retry or race (e.g. retrying stations.json after N seconds) is worthwhile.

### Gaps
- No Alibaba/Tencent/ByteDance engineering article with quantified cross-border first-load numbers was retrieved in this pass.
- No data on what fraction of strayhum's ~10 s is HTML/JS vs catalog vs stream startup. The owner's own RUM (e.g. `performance.getEntriesByType('resource')` plus time-to-`playing`, tagged by cf.country/colo) would settle it.

## 6. Overseas audio streams from mainland China: startup delays, failure modes, choosing opening stations

### Takeaway
Little published material exists on Icecast/SHOUTcast stream behaviour from mainland China. The mechanisms are the same as for web fetches: extra DNS + TCP + TLS handshakes to a new foreign origin, evening loss on carrier international links (community reports of 10–20% UDP loss at peak), and per-carrier routing. strayhum's own probe data is currently the best evidence. The practical lever is to choose CN opening stations whose servers are both fast and close to the carrier's exit (HK/SG/JP/KR/TW, or well-peered CDNs), based on real measurement from mainland vantage points.

### Cited Findings
- Community measurements of evening international-link quality:
  - One NodeSeek user saw a HK VPS on CMIN2 lose about 10%+ of UDP test packets to China Mobile broadband clients at evening peak, while another HK CMIN2 VPS lost only 0–0.14% in the same window, and neither lost anything in the morning.
  - Another user describes evening loss "部分地区能丢到20%" (up to 20% in some regions) on Mobile/Unicom, with Telecom outbound steadier.
  - Southern China Mobile users exit via HK (CMI), and users around Shanghai via Shanghai.
  — [NodeSeek post-968028](https://www.nodeseek.com/post-968028-1); [V2EX t/1180041](https://v2ex.com/t/1180041); [V2EX t/1199341](https://v2ex.com/t/1199341)
- Generic Chinese explanations attribute cross-border live-stream stutter to jitter, packet loss and routing detours. No quantified Icecast data. — [Bilibili 专栏 cv44115152](https://www.bilibili.com/read/cv44115152)
- Project-internal data (from the task brief and project notes, not an external source):
  - A Beijing-run test marked ~12,500 of 15,344 stations as playable from the mainland.
  - A server-side probe (outside China) found ~87% of random stations deliver audio within 8 s.
  - Browser p90 time-to-playing was ~6.6 s.
  - The player's per-attempt timeout is 8 s (the owner decided to keep it).

### Inferences
- A failed first station costs up to the 8 s attempt timeout plus a second cross-border handshake. In the mainland, a first-station miss is probably the biggest single contributor to "~10 s to first sound". **Choosing opening picks for CN visitors by measured mainland time-to-first-audio-byte (median and p90, ideally at evening peak, per carrier) is likely the highest-leverage change**, ahead of shaving the JS bundle.
- Likely-favourable CN opening candidates:
  - stations hosted in HK/TW/JP/KR/SG, which share the short HK/Asia exit that China Mobile uses;
  - stations on large anycast/CDN stream platforms with Asian PoPs;
  - HTTPS streams that start sending audio immediately (low server-side burst/prebuffer latency).
  This is hypothesis only: no source measured StreamTheWorld, Akamai or CloudFront audio streams from China.
- The existing Beijing playability test could be extended to record time-to-first-byte and time-to-N-KB per station (and repeated in the evening, and if possible on a Mobile line) so that CN openings are ranked on data rather than geography.
- An alternative for openings is relaying a few stations through a well-peered HK/SG host. That brings back an origin the owner controls, but costs bandwidth and adds a hop. The relay idea already pending for HTTP-only stations would not help mainland latency if it runs on Cloudflare Workers, which take the same cross-border path.
- Plain-HTTP (non-TLS) streams avoid the TLS handshake but cannot be played from an HTTPS page (mixed content), so they are not an option without a relay.

### Gaps
- No measured data on startup delay or failure rates of specific stream CDNs (StreamTheWorld/Triton, Akamai, CloudFront, Radio.co, Zeno, laut.fm, Icecast hosts) from mainland China.
- No source on whether long-lived audio TCP flows to foreign hosts get throttled or reset after some minutes. That would need strayhum's own RUM (stall/error events tagged with cf.country).
- No data on how the 8 s timeout interacts with mainland evening loss (what share of stations that play in Beijing still need more than 8 s).
