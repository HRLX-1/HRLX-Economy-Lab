# HRLX Economy Lab — مختبر الاقتصاد المستقل
مختبر اختبار مستقل، لا يشمل تطبيق اللعبة أو أصولها أو السورس الأصلي أو الدراسات الخاصة. جميع النتائج التجريبية قابلة للتراجع وغير معتمدة للدمج.

- `lab/b83-baseline.cjs`: محول قراءة وتشغيل قواعد B83 من نسخة محلية يملكها المستخدم؛ لا ينسخ أو يوزع اللعبة. يجب توفير ملف index.html الأصلي محلياً.
- `lab/core.cjs` و`lab/parameters.json`: نواة تجريبية جديدة منفصلة المعاملات عن التنفيذ.
- `tests/core.test.cjs`: اختبارات محاسبة، مناجم، استيلاء، نقل، تجارة، مستويات المباني.
- `results/`: نتائج اختبار خط الأساس والاختبارات التجريبية؛ زمن المحاكاة ليس زمن جهاز iPhone أو iPad.
- `docs/STATUS.md`: المرحلة الحالية وقرار الخطوة التالية.

```sh
node --test tests/core.test.cjs
# Optional, only with an authorized local game file:
node lab/b83-baseline.cjs /local/path/index.html 3600 17,21,34 rush
```

المستوى في B83 معرف داخلياً 0 (قافلة) ثم 1–4 (مقرات). لا يوجد مقر خامس مستقل بعد القلعة في هذه النسخة. لا يُعتمد أي تعديل لقواعد اللعبة قبل موافقة المالك.

### E04 — independent infrastructure and operational progression (rejected)
Run `node lab/flow.cjs 100 17,21,34 E04` and inspect `docs/E04-CAPACITY-AR.md`. Twenty local tests passed; 120 conserved realm checkpoints. Progression remained too fast (median level 5 at 109.5 minutes), and unchecked military recruitment exposed long-run imbalances. This is not a game update or a calibrated model.

### E05 — population, training and wages (rejected)
Run `node lab/flow.cjs 100 17,21,34 E05`. Worker/soldier recruitment converts existing residents and consumes instructor work. Wage transfers and repair consumption are measured. See `docs/E05-POPULATION-AR.md`: progression improved, but remained too rapid; unpaid wages exposed an exploitable missing obligation model.

### E06 — actual payroll liabilities and decision ordering (rejected economy)
Run `node lab/flow.cjs 100 17,21,34 E06a` for the late-settlement comparison, or `E06` for payroll-first scenario policy. No universal force limit or forced player spending policy. See `docs/E06-PAYROLL-AR.md` for measured reduction in debt and army size caused by real payments; progression remains too fast.

### E07 — staffed food service (rejected)
Run `node lab/flow.cjs 100 17,21,34 E07` and inspect `docs/E07-FOOD-SERVICE-AR.md`. The bakery consumes real materials and labor and sells actual food. The scenario discovered a policy error: a cashless realm built 708 idle bakeries. No new global resource or artificial building cap was introduced.

### E08 — investment policy addresses operational bottlenecks (rejected economy)
Run `node lab/flow.cjs 100 17,21,34 E08`. The tested ruler avoids expanding idle facilities and re-evaluates viable paths. The formerly stalled realm progressed; all 30 advanced too quickly, and commercial eligibility's redundant capacity thresholds require redesign. See `docs/E08-INVESTMENT-AR.md`.

### E09 — construction materials and physical work (candidate, not accepted)
Run `node lab/flow.cjs 100 17,21,34 E09`. Same cost as E08; building materials are reserved, prepared, hauled and assembled with real worker time. Median final level moved from 161.5 to 458 minutes. See `docs/E09-CONSTRUCTION-AR.md`.

### E10 — carried trade contracts (candidate, not accepted)
Run `node lab/flow.cjs 100 17,21,34 E10`. Goods and gold are escrowed, actual workers deliver loads, and payment settles per delivery. 950 completed contracts; trade stopped after 24h as the model became self-sufficient. See `docs/E10-TRADE-AR.md`.

### E11 — operating trade eligibility (candidate)
Run `node lab/flow.cjs 100 17,21,34 E11`. A single productive market can qualify if delivered trade throughput and other conditions are met; an idle market count cannot. Seven realms qualified for the commercial route at level 5 (zero in E10). Trade still ceased after 24h. See `docs/E11-READINESS-AR.md`.

### E12 — varied natural resource opportunities (candidate)
Run `node lab/flow.cjs 100 17,21,34 E12`. Starting geography has distinct physical work positions and transport distance; resource deliveries, not stock caps, change by location. Real exchange rose 30% compared with E11 yet ceased after 24h. See `docs/E12-TERRAIN-AR.md`.

### E13 — planted crops, tending, harvest and delivery (candidate)
Run `node lab/flow.cjs 100 17,21,34 E13`. One experimental crop growth cycle uses the B83 day length; actual seed, labour and delivery are required. Trade persisted after hour 24 for the first time, but initial food shortages remain. See `docs/E13-CROP-AR.md`.

### E14 — near-term food coverage and actual market need (candidate)
Run `node lab/flow.cjs 100 17,21,34 E14`. A forecast-only subtrial E14a failed the witnessed shortage; the improved market policy buys/sells based on food coverage instead of a fixed per-worker inventory target. Shortages fell from nine realms to two, with no free food. See `docs/E14-FOOD-POLICY-AR.md`.

### E15 — coherent established starting crops (candidate)
Run `node lab/flow.cjs 100 17,21,34 E15`. Existing farms start with staggered planted crops, explicit seed debits, no harvested-food grant. The two remaining food shortages disappeared while all-caravan worlds were exactly unchanged. See `docs/E15-ESTABLISHED-AR.md`.

### E16 — embodied-material and use-based maintenance (candidate)
Run `node lab/flow.cjs 100 17,21,34 E16`. Actual materials and repair worker time support recurring demand. 567 completed trade contracts after hour 24 versus 67 in E15; no resource cap or wealth penalty. See `docs/E16-MAINTENANCE-AR.md`.

### E17 — optional investment after level five (candidate)
Run `node lab/flow.cjs 100 17,21,34 E17`. Actual unfilled trade, occupied housing and service utilisation inform optional investment after the final stage. 159 post-stage projects completed without mandated spending; 331 trade contracts after hour 24. See `docs/E17-POST-STAGE-AR.md`.

### E18 — matched access disruption stress scenario (candidate)
Run `node lab/e18-matrix.cjs E17` for the matched control and `node lab/e18-matrix.cjs E18` for the temporary route disruption. The comparison records 390 realm checkpoints each, including closure and recovery. See `docs/E18-ACCESS-AR.md`.

### E19 — full state snapshot and real restore (candidate)
Use `node lab/e19-save-check.cjs save /tmp/e19-24h.json.gz`, then `resume /tmp/e19-24h.json.gz`, and `control` in separate processes. Both final world-state and checkpoint hashes matched after 100h. Save includes full ledger, active projects, contracts, crops, trainees, debts, and historical state. See `docs/E19-SAVE-AR.md`.

### E20 — physical depot relay, with an exposed policy deadlock (rejected)
Run `node lab/flow.cjs 100 17,21,34 E20`. 714,990 units relayed with real carrier work; relay state survives save/reload. One realm's urgent farm upgrade was paused by an older policy, exposing a severe food deficit. See `docs/E20-DEPOT-AR.md`; this is not the approved candidate.

### E21 — permit necessary farm capacity recovery (candidate)
Run `node lab/flow.cjs 100 17,21,34 E21`. The scenario policy distinguishes an urgent farm upgrade from a discretionary asset upgrade, keeping actual materials and work. E20's food deficit fell 99.6%; remaining scarcity remains a test result. See `docs/E21-CRITICAL-FARM-AR.md`.

### E22 — material throughput rather than arbitrary depot counts (candidate)
Run `node lab/flow.cjs 100 17,21,34 E22`. Industrial qualification no longer requires unused depot slots. Fewer depots and more delivered material, but industry dominates because raw gathering alone is not industrial value added. See `docs/E22-INDUSTRY-AR.md`.

### E23 — neutral research rate layer (no research center activated)
Run `node lab/flow.cjs 100 17,21,34 E23`. Explicit per-realm rate channels separate base economy from future research effects; no-effect economic digest is exactly E22. Save includes effect identities. See `docs/E23-RESEARCH-AR.md`.

### E24 — an actual prepared-material workshop service (candidate rejected)
Run `node lab/flow.cjs 100 17,21,34 E24`. Same materials, actual labour and completed construction use. 343,265 material units fulfilled by the service; three local policies were trapped in excessive farming despite food stocks. See `docs/E24-YARD-AR.md` and the interim `docs/ECONOMY-HANDOFF-DRAFT-AR.md`.

- E25: demand-aware sowing policy in simulation; preserves existing crops and full economy, resolves the E24 allocation stall. [Arabic report](docs/E25-ALLOCATION-AR.md). Not accepted for game balance.
- E26: actual completed industrial workshop service instead of raw supply alone. [Arabic report](docs/E26-INDUSTRIAL-SERVICE-AR.md). Improved route diversity; hypothesis not accepted as final.
- E27: active-service-time sensitivity experiment; worsened trade and did not resolve missing demand. [Arabic report](docs/E27-ACTIVE-SERVICE-AR.md). E26 retained as working baseline.
- E28: shoreline fishing pier as independent food workplace with actual worker transport, cost, upkeep and research-ready rate. [Arabic report](docs/E28-FISHING-AR.md).
- E29: actual farm work allocation sensitivity; broad redistribution worsened food deficit and trade. [Arabic report](docs/E29-CROP-WORK-AR.md). E28 retained pending focused fix.
- E30: independent shop and inn with actual inputs, carrier work, civic wages, household cash and paid visits. [Arabic report](docs/E30-CIVIC-SERVICES-AR.md). Retains E28 and records E29a narrow sensitivity.
- E31: actual B83 geometry resource pressure simulation, 4/6 realms ×1,000/2,000 workers, separate natural regeneration, blocked building footprints and observation-based search. [Arabic report](docs/E31-RESOURCE-STRESS-AR.md), [233 measurement snapshots CSV](results/E31-all-checkpoints.csv). Real B83 map is not published; reproduction requires the authorized local source.
- E32: B83 natural node stock vs proposed 30-minute wood and 4-hour stone renewal; finite resource conservation, travel-based discovery, both economic probes. [Arabic report](docs/E32-NATURAL-STOCK-AR.md).
- E33: optional demand-aware raw-material assignment rather than continuous surplus collection; no resource cap. [Arabic report](docs/E33-DEMAND-DISPATCH-AR.md). Trade value and industrial eligibility still require audit.
- E34: nearby mill as an independent constructed and maintained asset; compare harvest speed versus harvest yield without automatic food. [Arabic report](docs/E34-MILL-AR.md). [E33 trade audit](docs/E33-TRADE-AUDIT-AR.md).
- E35: align public market reserve with active material obligations and goods in transit. [Arabic report](docs/E35-MARKET-RESERVE-AR.md). Rejected due food deficit despite increased contracts.
- E36: industrial capability evidence from actually completed workshop service, not current raw collection. [Arabic report](docs/E36-PROVEN-INDUSTRY-AR.md). Rejected after comparative balance test.
- E37: optional employment and army provisioning sensitivity; less idle worker time but worse food and service outcomes, rejected. [Arabic report](docs/E37-LABOUR-DEMAND-AR.md).
- E38a/E38: optional food reserve and planting-policy sensitivity; no inventory cap, existing crops preserved. [Arabic report](docs/E38-FOOD-DEMAND-AR.md).
- E39: independently upgrade funded bakery, shop, inn and barracks capacity after physical work; [Arabic report](docs/E39-SERVICE-TIERS-AR.md). More services and trade, worse military provisioning; not accepted as final balance.
- E40: distinguish traders, swordsmen, archers and guards by physical training costs and capacities. [Arabic report](docs/E40-PROFESSIONS-AR.md). Functional proof; provisioning regression rejected.
- E41: optional ruler decision based on its observed food stock trajectory, including queued training; [Arabic report](docs/E41-OBSERVED-PROVISION-AR.md) and [candidate comparison](results/E41-candidate-review.json). Lower provisioning deficit, not an enforced recruitment cap.
- E42: actual worker pay from treasury for assigned work and paid cargo; household purchasing power, no minted currency. [Arabic report](docs/E42-WORKER-PAYROLL-AR.md); candidate pending held-out maps.
  [E42 held-out assessment](docs/E42-HOLDOUT-AR.md): verifies broader household demand but one military allocation failure still needs investigation.
- E43 and E44: targeted holdout diagnostics, [farm priority](docs/E43-FOOD-PRIORITY-AR.md) and [marginal recovery](docs/E44-MARGINAL-RECOVERY-AR.md). Both rejected; no forced building or training limits, new demobilization ability needs owner decision.
- [Consolidated Arabic candidate decision](docs/ECONOMY-CANDIDATE-DECISION-AR.md): E42 verified functional core, calibration and holdout, explicit design choice and remaining limits; no game integration.
