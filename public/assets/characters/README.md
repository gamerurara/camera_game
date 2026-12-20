# 本地角色图片一键替换说明 (`public/assets/characters/`)

将透明背景的 PNG 或 WebP 角色图片直接放入本目录，刷新页面即可自动替换内置矢量角色（无需修改任何代码）：

## 角色立绘 / 头像（支持 `char_<id>.png`、`char_<id>_idle.png` 或 `.webp`）
- `char_peppa.png`（或 `char_peppa_idle.png`）— 佩奇
- `char_george.png`（或 `char_george_idle.png`）— 乔治
- `char_mummy.png`（或 `char_mummy_idle.png`）— 猪妈妈
- `char_daddy.png`（或 `char_daddy_idle.png`）— 猪爸爸
- `char_suzy.png`（或 `char_suzy_idle.png`）— 小羊苏西
- `char_pedro.png`（或 `char_pedro_idle.png`）— 小马佩德罗
- `char_rebecca.png`（或 `char_rebecca_idle.png`）— 小兔瑞贝卡
- `char_danny.png`（或 `char_danny_idle.png`）— 小狗丹尼
- `char_candy.png`（或 `char_candy_idle.png`）— 小猫坎迪
- `char_emily.png`（或 `char_emily_idle.png`）— 小象艾米丽
- `char_zoe.png`（或 `char_zoe_idle.png`）— 斑马佐伊
- `char_grandpa.png`（或 `char_grandpa_idle.png`）— 猪爷爷
- `char_ai_teddy.png` — AI 补位：泰迪小熊
- `char_ai_dino.png` — AI 补位：恐龙先生

## 变脸 & 大合影 AR 贴脸面具（透明背景 PNG / WebP）
- `char_peppa_mask.png` / `char_george_mask.png` / `char_mummy_mask.png` / `char_daddy_mask.png`
- `char_suzy_mask.png` / `char_pedro_mask.png` / `char_rebecca_mask.png` / `char_danny_mask.png`
- `char_candy_mask.png` / `char_emily_mask.png` / `char_zoe_mask.png` / `char_grandpa_mask.png`
- `char_ai_teddy_mask.png` / `char_ai_dino_mask.png`（可选）

> 若仅放入 `char_<id>.png` 而未放入 `_mask.png`，游戏也会自动在立绘/选角卡片/模拟模式/颁奖台使用您的自定义图片，并在实时摄像头 AR 贴脸时自动回退或优先匹配 `_mask.png`。
