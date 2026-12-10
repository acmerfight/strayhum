# 播放质量

正式站向同源 `POST /quality` 发送尽力交付的摘要。关闭采集可将 Worker 变量
`QUALITY_ENABLED` 设为 `off` 并发布。自动化浏览器和 GPC 退出采集。
没有用户标识，不记录地址、音频或原始错误。IP 仅用于边缘限流。报告按电台 UUID 索引，
保留三个月。入口开放给浏览器，来源校验和限流不能防止所有伪造，样本仅作复测线索。
不要据此自动下架、换线或跨地区推断。省区、ASN 是上报出口，可能与媒体流不同。

在 Cloudflare Analytics Engine 中查询 `strayhum_quality_v1`，或使用仅限该账户的
[Account Analytics Read](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) 令牌。
不要给前端或发布流水线添加读取密钥。客户端丢包、离线、提前关闭和限流会造成遗漏。
未收到报告不能证明没有故障。区分实际样本数与按采样权重估计的数量。

## 过去一天的起播与同台恢复

```sql
SELECT blob3 AS catalog, blob5 AS country, double1 AS asn,
       blob1 AS entry, blob2 AS outcome, count() AS samples,
       sum(_sample_interval) AS estimated,
       sum(double5 * _sample_interval) AS lines,
       sum(double6 * _sample_interval) AS attempts
FROM strayhum_quality_v1
WHERE timestamp >= NOW() - INTERVAL '1' DAY AND blob1 != 'play'
GROUP BY catalog, country, asn, entry, outcome
ORDER BY estimated DESC LIMIT 100
```

`hedge` 是卡顿时的新连接，`reconnect` 是断流后重连。其他入口每次选台一条，
含自动替补，不能当作点击人数。起播成功率分母排除 cancel、blocked 和 offline。
`early` 表示接通后在揭晓前已断流，后续重连另记。线路竞速输家不记失败。
`ok` 表示进入淡入或完成热切接管，不能证明扬声器有声。连接失败类型是浏览器所见，
并发均失败时参考先发线路的错误，无法据此确定 DNS、CORS 或源站故障。

## 同页手动重选

```sql
SELECT index1 AS station, blob9 AS gap_bucket, blob2 AS outcome,
       count() AS samples, sum(_sample_interval) AS estimated
FROM strayhum_quality_v1
WHERE timestamp >= NOW() - INTERVAL '7' DAY AND blob9 != 'none' AND blob9 != ''
GROUP BY station, gap_bucket, outcome ORDER BY estimated DESC LIMIT 100
```

仅统计失败后在同一页面主动点名或返回该台的选择。时间桶为小于 15、60、180、600 秒。
失败时间仅留在页面内存，最多 50 台，不跨刷新。恢复率只能解释已重试的样本。

## 观测到的播放中断

```sql
SELECT index1 AS station, blob3 AS catalog, blob8 AS line,
       sum(double8 * _sample_interval) / 3600000 AS observed_hours,
       sum(double9 * _sample_interval) / 1000 AS stalled_seconds,
       sum(double10 * _sample_interval) AS stalls
FROM strayhum_quality_v1
WHERE timestamp >= NOW() - INTERVAL '7' DAY AND blob1 = 'play'
GROUP BY station, catalog, line ORDER BY stalls DESC LIMIT 100
```

播放时钟连续停住至少一秒记一次。暂停、跳转和超过一秒的采样间隔不计。
首分钟、之后每十分钟、隐藏页面和结束时上报增量，隐藏页面不算停止。
同台接管会开始新的观测段。短于一分钟不等于失败，stop 包括主动切换和暂停。

## v1 字段顺序

- index1 为全球电台 ID。blob1–11 依次为入口、结果、目录、层级、国家、省区、
  先发线路、接管线路、手动重选间隔、首个媒体错误、前端构建版本。
- double1–7 为 ASN、连接流程至结果耗时、至连接成功耗时、首发线路取址耗时、
  线路数、媒体尝试次数、是否发起续签。时间从播放器接到连接请求起算，单位毫秒，
  未测得的连接或取址耗时为 -1。流程可与落针重叠。
- double8–11 为本段观测毫秒、停顿毫秒、停顿次数、当前线路累计观测毫秒。
  累计值不可跨窗口求和。按版本比较时使用 blob11，按层级查看时使用 blob4。
