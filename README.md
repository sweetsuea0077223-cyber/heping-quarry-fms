# 花蓮和平礦場 FMS 互動小世界 · Heping Quarry v3.7.0

B2 平時滿載車走主道，空車走回程旁道，可同時會車。主道改道時，旁道改為雙向交替通行。救援車穿越時兩線管制。

鏟土機可按「退回待命位」收斗並降臂，保留斗內載料。按「交還 AI・返回全景」、右上「退出第一人稱」或 Esc 交回控制。

僅供學術研究與教育用途 · 試驗前概念展示（非商業用途）

For Educational & Research Purposes Only · Concept Sim Demo (Pre-Experiment, Non-Commercial)

**CONCEPT SIM DEMO (PRE-EXPERIMENT)**

國立臺北科技大學 車輛工程系碩士在職專班（吳逢庭）研究構想概念展示。場景、道路、車速、載重、感測與連線數值均為示意。AXL-01 [REAL] 代表預定實車席位，本網站沒有接入實車。請勿據此進行現場調度或安全決策。

[開啟礦場 / Launch](https://sweetsuea0077223-cyber.github.io/heping-quarry-fms/?v=3.7.0)

## 操作

- 拖曳環視、滾輪或雙指縮放。手機點「調度面板」，底部運鏡列可橫滑。繁中 / EN 會記住語言。
- 南北兩線共 8 輛 AXL、4 台 VR 鏟土機，另有 AXL-09 保養席、4 台 R560、維修車、拖吊車及築路挖土機。R560 再進場會換塗裝。
- 南線選動力全失、感測失聯、泥漿受困、VR 接管、慢車讓行或過熱送修。等待指定車抵達事發點，鏡頭會跟拍。北線可派修液壓及冷卻異常。一次受理一件出勤。
- VR 鏟土可用 WASD、上下鍵與 Q/E，或按對準土堆、降臂、鏟入、對準車斗、舉臂、倒料。按住動作鍵，滿兩斗會自動放車。
- 點「技師救車」跟拍異常車，等候通報後接單出勤。放置三角錐、走近、指揮倒車對位、插入固定銷，再確認淨空並上車。拖吊後可看進廠和重新上線。其他故障依提示操作。空白鍵執行目前動作，Esc 交回自動調度。可切換車外跟拍、關提示音或選擇連續 3 倍速，抵達互動階段恢復原速。FMS 席能注入訊號異常、切換中繼、停讓、繞行或派車。拖曳可轉頭，Esc 或退出按鈕交還自動操作。
- 產能維持率以近 120 秒內兩線實際模擬卸料趟次折算每分鐘，相對於示例目標 4.8 趟／分。起始未滿 60 秒不顯示，比率可超過 100%。均速取 8 台 AXL 的模擬速度絕對值平均，含停車，不計拖行速度。

## 返廠維修

技師模式下，動力全失的 AXL 拖回廠後會停在工位等待操作。按「開始診斷」，查看供電、訊號與驅動的狀態，點選異常模組或按 1、2、3 選擇。選到正常模組可重新判讀。按「斷電並更換模組」執行模擬維修，再按「開始複測」。三項通過後才可簽核放行。退出第一人稱會交還自動模式。這是模擬工單，沒有使用原廠故障碼或實車維修資料。

## Controls

Drag to look around, scroll or pinch to zoom. Open Dispatch on phones. Select a recovery scenario or enter a role. Use WASD, arrows and Q/E for the loader, or hold the touch controls. Place cones, approach, repair or rig, then withdraw as the technician. After a tow, run the workshop scan, select the failed module, confirm replacement, retest, then sign off. Use the dispatcher screens for relay, hold, bypass and assistance. Press Esc or Exit POV to resume automation.

All data are synthetic. The REAL label reserves a future physical vehicle slot. No live equipment is connected. The rolling throughput target is an illustrative 4.8 unloads per minute. This simulation does not establish operational safety.

## 啟動與驗收

公開網站需支援 WebGL 2。原始工作目錄可使用啟動批次檔或開啟獨立離線 HTML。主頁請經 HTTP 載入。Windows 驗收工具使用 Chrome、Playwright Core 與 ANGLE D3D11。

## RQ 實驗 · B2

點選 RQ 實驗會暫停原礦場。兩組共用故障時間與網路抽樣，按 A、B 切換視角。改設定會從頭重跑。按「算至終點」可查看整圈結果，先匯出 CSV 再按「回看最小間距」會保留完整紀錄。回看會重跑至該時刻並暫停。

- RQ1 用沿路里程增量模型。在模擬時間第 1 至 5.5 秒，打滑時輪速多報 9%，粉塵時掃描少報 3.5%。A 以 55% 輪速與 45% 掃描估計，B 依已知注入條件平滑調整，雙故障時加入帶 0.4% 偏差的慣性增量。估計里程走完一圈就停，所以估計閉合接近零，真值為模擬車此時距起點的空間距離。這是示意模型，尚未驗證真實故障偵測或 EKF。
- RQ2 使用 10 ms 步長，每 100 ms 送一次狀態，丟包取固定種子 8 的相同序列。告警延遲包含等待成功發包與單程傳輸。兩組接收相同信心告警，A 只記錄，B 依告警決策。無事件欄位留空。
- RQ3 以 B2 中心為零，02 由 −12 m 進場，依可用煞停距離開始制動。01 通過 +6 m 後放行。最小間距以兩車矩形外框估算。準時率為 12 s 內越過 +10 m 的台數除以 2，不代表整體礦場產能。02 越過 +14 m 即離開觀察區，之後只追蹤 01 完成繞行。比較同時改變感測與調度策略，無法將整體差異單獨歸因於其中一項。
- CSV 採模擬時間。前綴 true、estimate、remote 代表模擬真值、車載估計與遠端接收的沿路里程。每 100 ms 及終點各記錄一筆。情境數字僅供教學，未接入實車或 ROS 2。
