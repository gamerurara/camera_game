1. 项目基础规格与核心架构
运行平台：现代桌面浏览器（Chrome / Edge 推荐，连接电视或投影仪后按 F11 全屏游玩）
推荐技术栈：
脚手架与 UI：Vite + React 18 + TypeScript + Tailwind CSS（用于大厅、教学弹窗、HUD、颁奖台、大合影）
游戏渲染层：HTML5 Canvas 2D（或 PixiJS 8），60 FPS 渲染洗盘子、切水果物理掉落、刀光拖尾、粒子特效与烟花
视觉姿态引擎：@tensorflow/tfjs-core + @tensorflow/tfjs-backend-webgl + @tensorflow-models/pose-detection（选用 MoveNet MultiPose Lightning，原生支持同时识别最多 6 人、17 个 COCO 关键点）
状态管理：Zustand（轻量解耦视觉推理帧循环与 React UI 渲染）
画面规范：1920 x 1080 (16:9 响应式全屏容器，保持比例居中缩放)
安全环境要求：因浏览器 navigator.mediaDevices.getUserMedia 限制，需在 http://localhost 或 https:// 下运行。
1.1 核心空间与摄像头规则（AI 编码必须严格遵守）
四赛道空间硬锁定（4-Lane System）：
不依赖容易在多人交叉时串号的全局 Tracking ID，将屏幕横向归一化坐标 [0.0, 1.0] 划分为 4 个固定竖直赛道：
P1 (Lane 0): X ∈ [0.00, 0.25)
P2 (Lane 1): X ∈ [0.25, 0.50)
P3 (Lane 2): X ∈ [0.50, 0.75)
P4 (Lane 3): X ∈ [0.75, 1.00]
对 MoveNet 输出的每个人，计算其双肩中点 centerX = (lShoulder.x + rShoulder.x) / 2，落入哪个区间即映射为该赛道玩家（若同一赛道检测到多人，取面积/置信度最大者）。
镜像翻转铁律（Mirroring Rule）：
调用 detector.estimatePoses(videoEl, { flipHorizontal: false }) 时必须关闭模型内部水平翻转，以确保模型输出的 right_wrist 始终对应玩家的物理右手。
读取关键点后，在坐标归一化阶段执行水平镜像：
normX = 1.0 - (kp.x / videoEl.videoWidth)
normY = kp.y / videoEl.videoHeight
显示在页面上的 <video> 元素使用 CSS transform: scaleX(-1) 实现照镜子效果。
动态身高自适应（Height Calibration）：
玩家站在赛道中确认角色时，锁定记录其身体基准参数：
shoulderY = (lShoulder.y + rShoulder.y) / 2
shoulderWidth = Math.abs(lShoulder.x - rShoulder.x)
torsoLen = Math.abs(hipY - shoulderY)（躯干长度）
hipBaseY（站立胯部基准高度）
所有互动热点（盘子、餐桌、烟花高度）和距离判定阈值均基于 torsoLen 与 shoulderWidth 动态缩放，确保 1 米小孩和 1.8 米大人同屏都能顺畅玩。
坐标平滑去抖：
必须内置轻量级 One Euro Filter（一欧元滤波器） 类，对所有手腕坐标（lWrist, rWrist）与鼻子坐标（nose）做实时平滑，既消除静止抖动又不增加快速挥手延迟。
2. MoveNet 数据协议与七大体感动作算法
2.1 MoveNet 初始化配置参考
Ts
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import * as poseDetection from '@tensorflow-models/pose-detection';

await tf.setBackend('webgl');
await tf.ready();

const detector = await poseDetection.createDetector(
  poseDetection.SupportedModels.MoveNet,
  {
    modelType: poseDetection.movenet.modelType.MULTIPOSE_LIGHTNING,
    enableTracking: true,
    trackerType: poseDetection.TrackerType.BoundingBox,
    minPoseScore: 0.25,
  }
);
2.2 标准化赛道姿态结构 (LanePoseFrame)
Ts
export interface Keypoint2D {
  x: number; // 已镜像归一化 [0, 1]
  y: number; // 归一化 [0, 1]，顶部为 0，底部为 1
  score: number;
}

export interface LanePoseFrame {
  laneId: 0 | 1 | 2 | 3;
  isPresent: boolean;
  nose: Keypoint2D;
  faceCenter: { x: number; y: number }; // 抗遮挡脸部中心（手挡脸时由双肩推算兜底）
  lShoulder: Keypoint2D;
  rShoulder: Keypoint2D;
  lWrist: Keypoint2D;
  rWrist: Keypoint2D;
  lHip: Keypoint2D;
  rHip: Keypoint2D;
  shoulderWidth: number;
  torsoLen: number;
}
2.3 七大动作判定逻辑规范（含新增“挥手变脸”）
动作 ID	适用环节	算法判定逻辑与防误触设计
ACT_FACE_SWIPE_SWITCH
(新增：手在脸上晃过变脸)	选角大厅	1. 抗遮挡脸部中心计算：当手在脸前晃过时会遮挡鼻子导致 nose.score 骤降。若 nose.score >= 0.4 取 nose；否则用双肩实时兜底推算：faceX = (lShoulder.x + rShoulder.x) / 2，faceY = shoulderY - torsoLen * 0.35。
2. 脸部触发框：宽度 radiusX = shoulderWidth * 0.65，高度 radiusY = torsoLen * 0.35。
3. 触发条件：玩家未锁定角色时，任意手腕（lWrist 或 rWrist）进入脸部触发框内，且满足以下任一条件：
- 横向挥动速度 Math.abs((currX - prevX) / dt) > 0.55；
- 或连续两帧手腕横穿 faceX 中轴线 (prevX - faceX) * (currX - faceX) <= 0。
4. 冷却与防冲突：触发一次变脸后进入 0.85秒 冷却期（防止一挥切换多个角色），同时清空“举右手确认”的进度条。
ACT_CONFIRM_RIGHT_HAND	选角大厅	物理右手腕高于右肩且不在脸部框内：rWrist.y < rShoulder.y - 0.05 且手腕位于脸部框外侧/上方，持续保持 1.5秒 读条满触发锁定。(若已锁定后想重选，可离开赛道 2 秒自动解锁，或支持点击屏幕解锁按钮)。
ACT_WIPE_FAST	洗餐盘	计算左右手腕瞬时速度 V = hypot(dx, dy) / dt。当 V > 0.6 且手腕海绵光标与脏盘子上的污渍碰撞时，按比例擦除该污渍透明度/血量。
ACT_STIR_AND_FLIP	摊煎饼	搅拌阶段（前15秒）：累计双手腕在碗区内的移动弧长，达到目标值灌满面糊槽；
颠锅阶段（后15秒）：检测到双手腕在 0.25秒 内 Y 坐标向上突跃 ΔY < -0.16，将锅中煎饼抛向空中（速度过大 ΔY < -0.32 触发粘天花板彩蛋！）。
ACT_SLICE_LINE	切水果	当手腕速度 V > 0.8 激活刀刃，用线段与圆/矩形相交算法检测 (prevWrist -> currWrist) 线段是否横切过水果碰撞体（防止挥手过快漏检）。
ACT_EAT_FOOD	干饭大比拼	两段状态机：READY（手腕在餐桌/胸口下方 wrist.y > shoulderY 沾取食物）→ TO_MOUTH（dist(wrist, faceCenter) < torsoLen * 0.45）触发吃掉一口并加分，必须放回下方才重置状态。
ACT_JUMP	跳泥坑	维护最近 2 秒的 hipBaseY 平滑均值；当 currHipY < hipBaseY - torsoLen * 0.18 时判定为起跳，触发溅起泥花与加分（冷却 0.35秒）。
ACT_LIGHT_FIREWORK	放烟花	两段状态机：阶段1 wrist.y < faceCenter.y（手举高，有效窗口 1.0秒）→ 阶段2 向下挥动轨迹穿过底部“烟花引线碰撞盒”，触发点火发射！
3. 游戏全局状态机与流程 (Game Loop)
Text
[STATE_BOOT_CAMERA] (申请摄像头权限 + 加载 MoveNet WebGL 模型进度条)
        │
        ▼
[STATE_LOBBY_ROLE_SELECT] (选角大厅：4赛道实景镜像 + AR面具贴脸)
   ├─ 站入赛道 → 脸部实时贴上当前角色的卡通头饰/面具
   ├─ 手在脸上晃过 → 播放魔法烟雾特效 + “叮咚”音效，切换下一个角色（川剧变脸体验！）
   ├─ 举右手保持1.5s → 锁定角色 + “哼哼！”欢呼音效
   └─ 4人全部锁定 或 倒计时结束(默认25s，留足变脸玩耍时间) → 空位自动由AI补位
        │
        ▼
[STATE_MINIGAME_LOOP x 6] ──► 每轮包含：
   ├─ SubState 1: TUTORIAL (3秒动态动作教学弹窗 + "3, 2, 1, 开始!")
   ├─ SubState 2: PLAYING (30~40秒 Canvas 互动小游戏，实时计分)
   └─ SubState 3: ROUND_RANKING (5秒单局颁奖台 + 趣味鼓励称号 + 累加总分)
        │
        ▼ (6轮结束)
[STATE_FINALE_PHOTOBOOTH] (全屏实景大合影 + 佩戴已选角色AR贴纸 + 5秒倒计时“茄子”自动生成照片)
        │
        ▼
[STATE_FINAL_VICTORY] (展示合影下载按钮 + 总冠军奖杯 + “再来一局”按钮)
4. UI 界面草图逻辑与线框图 (Wireframes)
4.1 全局渲染层级 (DOM + Canvas 混合架构)
z-0: 全屏镜像 <video> 层（仅在大厅、干饭、大合影时高透明度展示，其他游戏作为可选弱背景 opacity: 0.15 辅助孩子看清自己站位）
z-10: 全屏游戏主 <canvas>（负责 60FPS 物理道具、粒子、海绵/刀光光标、AR贴纸）
z-20: React UI HUD 层（赛道分割线、顶部计分条、倒计时、角色卡片、教学弹窗、颁奖台）
4.2 界面 1：变脸选角大厅 (LobbyRoleSelect.tsx)
Text
+-----------------------------------------------------------------------------+
| [标题] 小猪佩奇的周末大聚餐  |  挥手扫脸“变身”🎭  举右手“确认”✋  [⏱ 25s] |
+------------------+------------------+------------------+--------------------+
|      赛道 P1     |      赛道 P2     |      赛道 P3     |      赛道 P4       |
|  < 佩奇 > (1/6)  |  [已确认: 乔治√] |    无人站立      |  < 猪爸爸 > (4/6)  |
|  [小猪头像缩略]  |   (发光金边框)   |   "站进来玩呀!"  |  [小猪头像缩略]    |
|                  |                  |                  |                    |
|   (举手确认环)   |                  |                  |                    |
|                  |   (真人实景+     |                  |   (真人实景+       |
| [真人实景画面]   |   乔治AR面具     |  [空房间背景]    |   猪爸爸眼镜面具   |
|  脸部贴着佩奇头  |   已锁定微笑)    |                  |   刚挥手变脸✨)    |
|  ✨烟雾变身特效! |                  |                  |                    |
|                  |                  |                  |                    |
| 提示: 扫脸换角色 | 准备就绪！哼哼~  |  倒计时后AI补位  | 提示: 举右手锁定   |
+------------------+------------------+------------------+--------------------+
“变脸”核心体验细节：
可选角色循环池（6个）：[佩奇, 乔治, 猪妈妈, 猪爸爸, 小羊苏西, 小马佩德罗]。
允许重复选角还是唯一选角？ 建议允许重复选角（防止两个小孩为了抢佩奇哭闹！如果两人都选了佩奇，系统自动给第二个佩奇戴个小蝴蝶结或区分 P1/P2 颜色边框即可）。
当玩家站在赛道里时，Canvas 实时在真人 faceCenter 位置绘制当前角色的 Q版面具/小猪耳朵。每次手在脸上晃过，脸部位置炸开一团可爱的卡通星星云雾（vfx_magic_poof），瞬间切换成下一个角色面具，顶部的角色名片同步翻页！
4.3 界面 2：小游戏教学弹窗 (TutorialOverlay.tsx)
Text
+-----------------------------------------------------------------------------+
|                                (半透明模糊遮罩)                              |
|                +-------------------------------------------+                |
|                |         第 1 关：洗餐盘大作战！           |                |
|                |                                           |                |
|                |    [动态示意图：小猪挥动黄色海绵擦盘子]   |                |
|                |                                           |                |
|                |   玩法：双手快速挥动，把脏盘子擦亮叠高高！|                |
|                |                                           |                |
|                |               [ 倒计时: 3 ]               |                |
|                +-------------------------------------------+                |
+-----------------------------------------------------------------------------+
4.4 界面 3：6个小游戏 HUD 与赛道内布局逻辑
通用顶部 HUD：
Text
| P1 佩奇: 120分 | P2 乔治: 95分 | [ ⏱ 35s ] | P3 妈妈: 110分 | P4 爸爸: 80分 |
每个小游戏在单条赛道（屏幕 1/4 宽度）内的 Canvas 布局：
MG1_WashDishes (洗餐盘大作战)
中央动态锚定在玩家 shoulderY 附近：1个特大脏盘子（表面贴 5~8 个污渍精灵）。
右下角：洗净的盘子不断飞过去越叠越高，显示 x12 计数。
光标：左右手腕位置渲染两块黄色泡沫海绵，快速擦拭爆出肥皂泡粒子。
MG2_MakePancake (合力摊煎饼)
前 15 秒：中央大面糊碗 + 搅拌进度条，手画圈越快泡泡越多。
后 15 秒：底部平底锅，向上猛抬双手将煎饼抛起旋转接住得分；用力过猛触发彩蛋：煎饼“啪叽”粘在赛道最顶部的天花板上 2 秒后滑落！
MG3_CutFruit (超级水果切切乐)
中下部：大果盘（被切开的两半水果受重力掉落并在盘中堆积成山）。
底部随机向上抛射水果（苹果、草莓、香蕉、西瓜）与干扰物（臭袜子、泥团）。
光标：手腕拖尾渲染彩虹刀光（Canvas 历史轨迹多边形渐变）。
MG4_EatDinner (干饭小能手)
底部餐桌摆满意大利面和水果蛋糕。
玩家 faceCenter 处叠加可爱的张嘴靶心光圈。手腕光标（叉子）从底部“叉起食物”送到嘴边光圈，播放“啊呜”音效并飘字 +10 真香！。
MG5_JumpMud (快乐跳泥坑)
底部草地刷新普通棕色泥坑（+10）与闪光金色泥坑（+30）。
赛道中央显示玩家所选的小猪全身立绘，垂直位置实时映射玩家起跳位移；每次跳跃落地溅起大片棕色/金色泥花粒子。
MG6_Fireworks (璀璨大烟花)
下方草地立着大烟花筒，底部带闪烁火星的引线触发框；上方有一条从顶部弯向底部的动态箭头引导玩家“高举手往下划”。
点燃后烟花呼啸升空，在夜空炸开彩色礼花或小猪佩奇轮廓超级烟花！
4.5 界面 4：每轮防玻璃心颁奖台 (RoundRanking.tsx)
Text
+-----------------------------------------------------------------------------+
|                        本轮大比拼结束！太棒啦！                             |
|                                                                             |
|         [P1 佩奇]          [P3 猪妈妈]        [P2 乔治]        [P4 猪爸爸]  |
|        (开心欢呼)          (鼓掌跳跃)        (咧嘴大笑)       (快乐哼哼)   |
|       +----------+        +----------+      +----------+      +----------+  |
|       |  第 1 名 |        |  第 2 名 |      |  第 3 名 |      |  第 4 名 |  |
|       |  180 分  |        |  150 分  |      |  120 分  |      |  110 分  |  |
|       +----------+        +----------+      +----------+      +----------+  |
|      [金牌洗碗侠]        [闪亮小帮手]      [泡沫魔术师]     [快乐小猪猪]  |
|                                                                             |
|                       [下一关即将开始: 4s...]                              |
+-----------------------------------------------------------------------------+
所有名次均配有正向欢快称号，无哭泣/失败惩罚画面。
4.6 界面 5：终局大合影 (FinalePhotoBooth.tsx)
全屏显示高清镜像摄像头实景 <video>，Canvas 实时根据 4 人的 faceCenter 和 shoulderWidth 在每个人头顶绘制他们所选角色的 AR 猪耳朵/皇冠/眼镜贴纸，外圈叠加佩奇聚餐相框。
倒计时 5, 4, 3, 2, 1, 茄子！ 后，用离屏 Canvas 合成视频帧 + AR 贴纸 + 相框，执行白屏闪光动效与快门声，生成高清 PNG 照片展示在屏幕上，并提供一键下载保存按钮。
5. 推荐工程目录结构 (Vite + React + TS)
Text
6. 完整美术与音效资源清单 (public/assets/)
AI 生图统一风格提示词 (Style Prompt)：
2D flat children's picture book illustration style, cute pastel pig cartoon aesthetic, simple geometric shapes, thick rounded colored outlines, bright cheerful colors, clean transparent background PNG.
6.1 角色与变脸 AR 面具 (public/assets/characters/)
(注：每个角色除了全身/半身立绘，还需单独提供一张 _mask.png 用于“大厅变脸”与“大合影”贴在真人脸上！)
文件名	内容说明	推荐尺寸
char_peppa_[idle/happy/jump].png & char_peppa_mask.png	佩奇（立绘 + 变脸贴纸/粉耳朵头饰）	512×512
char_george_[idle/happy/jump].png & char_george_mask.png	乔治（立绘 + 变脸面具/恐龙帽）	512×512
char_mummy_[idle/happy/jump].png & char_mummy_mask.png	猪妈妈（立绘 + 变脸面具/蝴蝶结）	512×512
char_daddy_[idle/happy/jump].png & char_daddy_mask.png	猪爸爸（立绘 + 变脸面具/圆框眼镜）	512×512
char_suzy_[idle/happy/jump].png & char_suzy_mask.png	小羊苏西（立绘 + 变脸羊耳朵面具）	512×512
char_pedro_[idle/happy/jump].png & char_pedro_mask.png	小马佩德罗（立绘 + 变脸小马面具）	512×512
char_ai_teddy.png	AI 补位角色（泰迪小熊/恐龙先生）	512×512
6.2 场景背景 (public/assets/backgrounds/, 1920x1080 WebP/PNG)
bg_lobby_house.webp：山坡上的黄色小房子草坪
bg_kitchen_prep.webp：卡通厨房（顶部留有清晰天花板区域供煎饼粘贴）
bg_dining_table.webp：铺着红白格子桌布的家庭餐桌
bg_muddy_yard.webp：雨后绿色草地
bg_night_fireworks.webp：深蓝色星空草地夜景
bg_podium_stage.webp：彩虹草地与彩旗舞台
6.3 道具与交互精灵 (public/assets/props/, 256x256 ~ 512x512 PNG)
洗盘子：plate_clean.png, stain_mud.png, stain_jam.png, cursor_sponge.png
摊煎饼：bowl_batter.png, cursor_whisk.png, frying_pan.png, pancake_round.png, pancake_ceiling_splat.png
切水果：fruit_[apple/strawberry/banana/watermelon]_[whole/half1/half2].png, trash_sock.png, cursor_knife.png
干饭：food_spaghetti.png, food_cake.png, cursor_fork.png, mouth_target_ring.png
跳泥坑：puddle_brown.png, puddle_gold.png
放烟花：firework_tube_[1-4].png, firework_spark.png, cursor_sparkler.png
变脸与合影：vfx_magic_poof.png（变脸烟雾星光图）, photo_frame_overlay.png（1920×1080 透明镂空合影相框）
6.4 音频资源 (public/assets/audio/)
BGM (mp3)：bgm_lobby.mp3, bgm_minigame.mp3, bgm_victory.mp3
SFX (wav)：
sfx_face_change.wav（新增：魔法“叮咚/变身”俏皮音效，挥手变脸时播放）
sfx_oink_confirm.wav（佩奇“哼哼”确认音效）
sfx_bubble_pop.wav, sfx_plate_stack.wav（洗盘子）
sfx_pan_whoosh.wav, sfx_splat_ceiling.wav（摊煎饼与贴天花板）
sfx_slice_fruit.wav, sfx_ew_sock.wav（切水果）
sfx_munch_yummy.wav（干饭）
sfx_mud_squelch.wav（跳泥坑）
sfx_firework_launch.wav, sfx_firework_boom.wav（放烟花）
sfx_countdown_beep.wav, sfx_camera_shutter.wav（倒计时与拍照）