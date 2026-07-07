<p align="center">
  <img src="https://img.shields.io/badge/NEON-SNAKE-00f0ff?style=for-the-badge&labelColor=0a0a1a" alt="Neon Snake">
</p>

<h1 align="center">🐍 霓虹贪吃蛇 · Neon Snake</h1>

<p align="center">
  <strong>赛博朋克风格 | 霓虹光效 | 四种食物 | 连击系统 | 粒子特效 | 移动端适配</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black">
  <img src="https://img.shields.io/badge/Zero_Dependencies-00f0ff?style=flat-square">
  <img src="https://img.shields.io/badge/license-MIT-39ff14?style=flat-square">
</p>

---

<p align="center">
  <img src="https://raw.githubusercontent.com/yangx11111/snakeGame/main/preview.png" alt="preview" width="600" onerror="this.style.display='none'">
</p>

## ✨ 特色亮点 Highlights

<table>
<tr>
<td width="50%">

### 🎨 视觉 Visual
- **霓虹渐变蛇身** — 品红→青色，从头到尾平滑过渡
- **动态光晕呼吸** — 蛇头脉冲发光 + 食物浮动光晕
- **赛博网格地板** — 微光交叉点 + CRT 扫描线叠加
- **粒子爆炸特效** — 吃食物/升级/死亡均有粒子喷射
- **浮动得分文字** — 每次得分飘出霓虹数字

</td>
<td width="50%">

### 🎮 玩法 Gameplay
- **4 种食物类型** 🟢普通 🟡奖励 🔴加速 🔵减速
- **Combo 连击系统** — 2.5 秒内连续吃食物触发 x2~x8 加分
- **等级递增** — 每 80 分升一级，速度上限提升
- **特殊效果** — 加速/减速食物带来节奏变化
- **最高分持久化** — localStorage 自动保存

</td>
</tr>
</table>

## 🕹 操作 Controls

| 按键 | 功能 |
|------|------|
| ↑↓←→ / WASD | 移动方向 |
| Space / Esc | 暂停 / 继续 |
| Enter / R | 开始 / 重新开始 |
| 📱 滑动屏幕 | 移动端手势操控 |
| 📱 D-Pad | 移动端方向按钮 |

## 🏗 架构 Architecture

```
snakeGame/
├── index.html      # HTML 结构 — 画布 + 三层覆盖层 (菜单/暂停/结算)
├── style.css       # CSS 样式 — 霓虹色变量 · 动画 · 响应式 · 扫描线
└── game.js         # 游戏引擎 — 无依赖纯原生 JS
    ├── Constants      配置常量 (网格/速度/食物权重)
    ├── Audio          Web Audio API 合成音效
    ├── Particles      粒子系统 + 浮动文字
    ├── Food System    食物生成/过期/权重随机
    ├── Snake          蛇的移动/碰撞/渲染/眼睛
    ├── Renderer       Canvas 绘制 (网格/蛇身/食物/HUD)
    ├── Input          键盘 + 触摸 + D-Pad
    └── Game Loop      requestAnimationFrame 60fps
```

## 🚀 快速开始 Quick Start

```bash
# 克隆仓库
git clone https://github.com/yangx11111/snakeGame.git

# 用浏览器直接打开 index.html 即可游玩！
# 或者用任意静态服务器:
npx serve snakeGame
# python -m http.server 8080
```

> **零依赖、零构建、零配置** — 打开即玩，无需 npm install。

## 🎯 食物图鉴 Food Types

| 图标 | 类型 | 分值 | 概率 | 效果 |
|:----:|------|:----:|:----:|------|
| 🟢 | 普通 · Normal | +10 | 70% | 基础得分 |
| 🟡 | 奖励 · Bonus | +30 | 15% | 高额加分，8秒后消失 |
| 🔴 | 加速 · Speed Up | +5 | 10% | 速度×1.6，持续5秒 |
| 🔵 | 减速 · Slow Down | +5 | 5% | 速度×0.6，持续6秒 |

> Combo 额外加分 = `min(combo - 1, 8) × 2`，最高单次 +26 分！

## 📱 响应式 Responsive

- 桌面端：键盘操控，600px 画布
- 移动端：自动适配屏幕，显示 D-Pad 触控按钮
- 支持触摸滑动手势

## 🛠 技术栈 Tech Stack

- **Canvas 2D** — 高性能像素渲染
- **Web Audio API** — 合成器音效（无需音频文件）
- **requestAnimationFrame** — 流畅 60fps 游戏循环
- **CSS Custom Properties** — 霓虹色变量体系
- **localStorage** — 最高分持久化

---

<p align="center">
  <sub>Crafted with ❤️ | 纯手工打造 | 欢迎 ⭐ Star & Fork</sub>
</p>
