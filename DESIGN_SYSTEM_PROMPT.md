# 🌿 Emerald EdTech UI/UX Design System & Master Prompt Spec

> **Use this document as a master prompt for any AI coding assistant (Cursor, Claude, Gemini, ChatGPT, v0, Bolt.new) or human frontend engineer to replicate the exact UI, design language, color palette, animations, and aesthetic system of this platform.**

---

## 📋 Table of Contents
1. [Master System Prompt (Copy & Paste for New Projects)](#1-master-system-prompt-copy--paste-for-new-projects)
2. [Design Philosophy & Aesthetic DNA](#2-design-philosophy--aesthetic-dna)
3. [Color Tokens & Theme Palettes](#3-color-tokens--theme-palettes)
4. [Typography & Micro-Copy Standards](#4-typography--micro-copy-standards)
5. [Elevation, Borders, Radii & Shadows](#5-elevation-borders-radii--shadows)
6. [Motion, Keyframes & Glow Effects](#6-motion-keyframes--glow-effects)
7. [Signature Component Blueprints & Exact Code](#7-signature-component-blueprints--exact-code)
   - [7.1. Glassmorphic Sticky Top Navigation](#71-glassmorphic-sticky-top-navigation)
   - [7.2. Mobile Bottom App Bar](#72-mobile-bottom-app-bar)
   - [7.3. Duolingo-Style Animated Streak Flame & Track](#73-duolingo-style-animated-streak-flame--track)
   - [7.4. Gamified Coin Badge & Celebration Overlay](#74-gamified-coin-badge--celebration-overlay)
   - [7.5. Modern Dashboard Learning Cards](#75-modern-dashboard-learning-cards)
   - [7.6. Button System (Gradient, Pill, Ghost)](#76-button-system-gradient-pill-ghost)
   - [7.7. Mobile Profile Sheet / Offcanvas Grid](#77-mobile-profile-sheet--offcanvas-grid)
   - [7.8. 3D Isometric Cube Page Preloader](#78-3d-isometric-cube-page-preloader)
8. [Setup & Configurations (Tailwind & CSS Variables)](#8-setup--configurations-tailwind--css-variables)
9. [Dark/Light Mode Synchronized Engine](#9-darklight-mode-synchronized-engine)

---

## 1. Master System Prompt (Copy & Paste for New Projects)

```markdown
You are an elite Principal Frontend Engineer and Senior UI/UX Designer specializing in high-craft modern web applications. 
Your task is to build every user interface, page, and component strictly adhering to the "Emerald EdTech" Design System specified below.

### Core Visual Directives:
1. Aesthetic DNA: Modern Scandinavian minimalism combined with Apple iOS smoothness and Duolingo gamification polish. Never use generic corporate blue or flat grey themes.
2. Color Scheme:
   - Primary Deep Forest Green: `#006830`
   - Primary Dark Pine (Text/High-contrast): `#004d24`
   - Primary Vibrant Emerald Accent: `#3CB84C`
   - Light Mode Canvas: `#FFFFFF` with borders `#E5EDE7` and text `#004d24`
   - Dark Mode Canvas: Obsidian Forest `#0A1F14` with deep green cards `#0F2D1E`, borders `#1E4530`, and mint text `#F0FDF4` / `#86EFAC`
3. Typography:
   - Headings & Body: 'Inter', system-ui, sans-serif
   - Badges, Numbers, Metric Cards, Code: 'JetBrains Mono', monospace
4. Component Structure:
   - Cards: `rounded-2xl` (16px), 1px subtle border, soft hover translateY(-2px to -4px) and subtle emerald glow.
   - Buttons: Pill or soft rounded (`rounded-xl` to `rounded-2xl`), bold typography, gradient primary `linear-gradient(135deg, #006830, #004d24)` or `linear-gradient(135deg, #3CB84C, #006830)`.
   - Badges: Rounded capsules (`rounded-full`), soft emerald tint `bg-[#3CB84C]/15 text-[#006830] dark:text-emerald-400 border border-[#3CB84C]/30`.
   - Gamification: Gold-amber gradient coin badges (`#F59E0B` / `#FCD34D`), animated green SVG flame streaks with floating sparks.
5. Navigation:
   - Desktop: Sticky top glassmorphic navbar with animated flowing gradient border line at bottom.
   - Mobile: Fixed bottom bar (`h-14` + iOS safe area) with rounded squircle active pills and subtle indicator dots.
6. Fidelity: Every interactive element must have deliberate transition states (hover, active, focus-visible) with smooth `cubic-bezier(.4, 0, .2, 1)` easing.
```

---

## 2. Design Philosophy & Aesthetic DNA

* **Clean Professionalism Meets Rewarding Gamification:** The UI avoids childishness while integrating high-dopamine gamification cues (streaks, burning flame micro-animations, coin economies, level progress bars).
* **Emerald Forest Theming (Not Dull Monochrome):** Rather than standard cold grey/slate dark mode, dark mode uses a rich **Forest Obsidian** tone (`#0a1f14` canvas, `#0f2d1e` card surfaces). In light mode, text is deep pine green (`#004d24`) instead of pure black `#000`, creating warm organic depth.
* **Tactile Glassmorphism:** Subtle translucent surfaces (`background: rgba(..., 0.95)` with `backdrop-filter: blur(16px)`), giving a sense of layered physical glass cards with refined 1px border strokes.
* **Micro-Interactions Over Plain Static Layouts:** Buttons elevate on hover with emerald ambient shadows; cards smoothly rise; progress bars glide with cubic-bezier transitions; active tabs feature subtle luminous pills.

---

## 3. Color Tokens & Theme Palettes

### 3.1. Primary Brand Palette
| Token Name | HEX | Usage |
|---|---|---|
| `--primary` / `brand.DEFAULT` | `#006830` | Core brand color, primary headers, active icons, solid buttons |
| `--primary-dark` / `brand.dark` | `#004d24` | Primary high-contrast text in light mode, button gradient end, deep accents |
| `--primary-light` / `brand.light` | `#3CB84C` | Vibrant emerald highlight, progress bars, active glow borders, badge backgrounds |
| `--border` / `brand.border` | `#E5EDE7` | Card borders, dividing rules, navbar bottom borders in light mode |

### 3.2. Light Mode Palette (`[data-bs-theme="light"]`)
| Element | CSS Variable / Tailwind | Hex Value | Description |
|---|---|---|---|
| Page Background | `--bg` | `#FFFFFF` | Crisp pure white canvas |
| Surface Alt / Sub-canvas | `--code-bg` / `bg-emerald-50/50` | `#F2F7F3` | Very soft tinted mint background for sidebars/code |
| Card Background | `--card` / `bg-white` | `#FFFFFF` | Solid white cards |
| Card Border | `--border` | `#E5EDE7` | Soft pine-tinted border stroke |
| Primary Text | `--text` | `#004d24` | Deep pine green with exceptional contrast |
| Muted Text | `--text-muted` | `#5E7A66` | Medium sage green for subtitles and metadata |
| Navbar Surface | `--nav-bg` | `rgba(255, 255, 255, 0.95)` | Translucent glass with 16px blur |
| Card Hover Shadow | `--card-hover-shadow` | `rgba(0, 104, 48, 0.08)` | Soft emerald ambient shadow |

### 3.3. Dark Mode Palette (`[data-bs-theme="dark"]` / `.dark`)
| Element | CSS Variable / Tailwind | Hex Value | Description |
|---|---|---|---|
| Page Background | `--bg` | `#0A1F14` | Deep obsidian forest green canvas |
| Card Background | `--card` | `#0F2D1E` | Rich pine card surface |
| Sub-card / Input Surface | `--code-bg` | `#0C2418` | Slightly deeper elevated surface |
| Card Border | `--border` | `#1E4530` | Forest green border stroke |
| Primary Text | `--text` | `#F0FDF4` | Bright mint white (maximum readability) |
| Muted Text | `--text-muted` | `#86EFAC` | Light luminous emerald for secondary copy |
| Navbar Surface | `--nav-bg` | `rgba(10, 31, 20, 0.88)` | Translucent dark glass with 16px blur |
| Card Hover Shadow | `--card-hover-shadow` | `rgba(60, 184, 76, 0.18)` | Radiant emerald ambient glow |

### 3.4. Accent & Functional Gamification Colors
| Context | Hex / Gradient | Tailwind Equivalent | Purpose |
|---|---|---|---|
| **Coin Gold** | `linear-gradient(135deg, #FCD34D, #F59E0B, #D97706)` | `from-amber-300 via-amber-500 to-amber-600` | Coins, rewards, leaderboard medals |
| **Streak Flame** | `#22C55E` to `#3CB84C` + Core `#FFFFFF` | `from-green-500 to-emerald-500` | Duolingo flame streak, daily continuity |
| **Success / Done** | `#3CB84C` / `#10B981` | `text-emerald-500 bg-emerald-500/10` | Completed lessons, verified checkmarks |
| **Warning** | `#F59E0B` | `text-amber-500 bg-amber-500/10` | Pending homework, upcoming deadlines |
| **Danger / Block** | `#EF4444` / `#DC2626` | `text-red-500 bg-red-500/10` | Overdue assignments, error badges, logout |
| **Telegram / Link**| `linear-gradient(135deg, #0088CC, #00BFFF)` | `from-[#0088CC] to-[#00BFFF]` | Telegram sync button & alerts |

---

## 4. Typography & Micro-Copy Standards

### 4.1. Font Families
* **Primary Interface Font:** `'Inter', system-ui, -apple-system, sans-serif`
  * Applied to: Body text, buttons, modal titles, menu links, navigation.
  * Weights: `400` (Regular), `500` (Medium), `600` (SemiBold), `700` (Bold), `800` (ExtraBold).
* **Monospace / Metric Font:** `'JetBrains Mono', 'Fira Code', monospace`
  * Applied to: Streak numbers, coin counters, dates, test scores, code snippets, progress percentages.
  * Weights: `500`, `700`, `900`.

### 4.2. Hierarchy & Scale
| Level | Font Size | Weight | Tracking | Letter Style |
|---|---|---|---|---|
| **Display H1** | `2rem` – `2.5rem` (`32px`–`40px`) | `800` / `900` | `-0.03em` | Tight, confident, emerald-tinted |
| **Page H2** | `1.25rem` – `1.5rem` (`20px`–`24px`) | `700` / `800` | `-0.02em` | Section headers with leading squircle icon |
| **Card Title** | `0.95rem` – `1.1rem` (`15px`–`17px`) | `700` | `-0.01em` | Bold, concise |
| **Body Standard** | `0.875rem` (`14px`) | `400` / `500` | Normal | `line-height: 1.65` |
| **Micro Labels** | `0.68rem` – `0.75rem` (`11px`–`12px`) | `700` / `800` | `+0.04em` | Uppercase for streak labels, badge tags, table headers |

---

## 5. Elevation, Borders, Radii & Shadows

### 5.1. Border Radii
* **Pill:** `rounded-full` (`9999px`) — Coin badges, tags, active streak dots.
* **Large Containers / Cards:** `rounded-2xl` (`16px` – `18px`) — Course cards, streak widget, auth cards.
* **Medium Elements:** `rounded-xl` (`12px` – `14px`) — Buttons, input fields, avatar containers.
* **Small Elements:** `rounded-lg` (`8px` – `10px`) — Inner icons, tooltips, nested status tags.

### 5.2. Shadows & Ambient Glows
```css
/* Standard Soft Card Shadow */
--shadow-card: 0 4px 20px rgba(0, 104, 48, 0.05);

/* Active Hover Shadow */
--shadow-hover: 0 12px 28px rgba(0, 104, 48, 0.08), 0 4px 8px rgba(0, 0, 0, 0.04);

/* Emerald Luminous Glow (Primary CTA & Streaks) */
--glow-primary: 0 0 18px rgba(60, 184, 76, 0.35);

/* Gold Coin Luminous Glow */
--glow-coin: 0 2px 12px rgba(245, 158, 11, 0.3);
```

---

## 6. Motion, Keyframes & Glow Effects

### 6.1. Navbar Animated Flowing Gradient Line
A signature 2px border line under the top navigation with smooth infinite linear translation:
```css
.navbar::after {
    content: '';
    position: absolute;
    bottom: 0; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg,
        transparent 0%,
        var(--primary) 15%,
        var(--primary-light) 35%,
        #86efac 50%,
        var(--primary-light) 65%,
        var(--primary) 85%,
        transparent 100%
    );
    background-size: 200% 100%;
    animation: navGradientFlow 4s linear infinite;
    opacity: 0.6;
}

@keyframes navGradientFlow {
    0% { background-position: 100% 0; }
    100% { background-position: -100% 0; }
}
```

### 6.2. Duolingo Flame & Spark Micro-Animations
```css
/* Breathing Aura behind flame */
@keyframes duoAuraGlow {
    0%, 100% { transform: scale(0.92); opacity: 0.6; }
    50% { transform: scale(1.22); opacity: 1; }
}

/* Organic burning flame oscillation */
@keyframes duoFlameBurn {
    0%, 100% { transform: scale(1) rotate(0deg); }
    25% { transform: scale(1.04, 0.96) rotate(-2deg); }
    50% { transform: scale(0.97, 1.05) rotate(1.5deg); }
    75% { transform: scale(1.03, 0.98) rotate(-1deg); }
}

/* Inner white core floating */
@keyframes duoInnerFloat {
    0%, 100% { transform: translateY(0) scale(1); opacity: 0.95; }
    50% { transform: translateY(-2.5px) scale(1.08, 1.12); opacity: 1; }
}

/* Rising spark particles */
@keyframes flameSparkFloat {
    0% { transform: translate(0, 0) scale(0.6); opacity: 0; }
    30% { opacity: 1; }
    100% { transform: translate(var(--dx, 5px), -20px) scale(0); opacity: 0; }
}
```

---

## 7. Signature Component Blueprints & Exact Code

### 7.1. Glassmorphic Sticky Top Navigation
```html
<nav class="fixed top-0 left-0 right-0 z-[10000] w-full h-16 bg-white/95 dark:bg-[#0A1F14]/95 backdrop-blur-md border-b border-[#E5EDE7] dark:border-[#1E4530] transition-all">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <!-- Left: Brand -->
        <a href="/" class="flex items-center gap-2.5 text-decoration-none group">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-[#006830] to-[#3CB84C] flex items-center justify-center text-white font-black text-lg shadow-xs transition-transform group-hover:scale-95">
                E
            </div>
            <span class="font-mono font-extrabold text-base sm:text-lg text-[#006830] dark:text-[#86efac] tracking-tight group-hover:text-[#3CB84C] transition-colors">
                EduSelf LMS
            </span>
        </a>

        <!-- Middle: Nav Links (Desktop) -->
        <div class="hidden md:flex items-center gap-1.5">
            <a href="/" class="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold text-[#006830] dark:text-emerald-400 bg-[#3CB84C]/15 border border-[#3CB84C]/30 shadow-xs no-underline">
                Dashboard
            </a>
            <a href="/courses" class="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-400 hover:text-[#006830] dark:hover:text-emerald-300 hover:bg-[#3CB84C]/10 transition-all no-underline">
                Kurslar
            </a>
            <a href="/leaderboard" class="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-400 hover:text-[#006830] dark:hover:text-emerald-300 hover:bg-[#3CB84C]/10 transition-all no-underline">
                Reyting
            </a>
        </div>

        <!-- Right: Gamification Badges & Profile -->
        <div class="flex items-center gap-2 sm:gap-3">
            <!-- Coin Badge -->
            <a href="/coins" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-amber-950 font-mono font-bold text-xs sm:text-sm shadow-xs hover:scale-105 transition-transform no-underline">
                <span>🪙</span>
                <span>240</span>
            </a>

            <!-- Streak Pill -->
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[#006830] dark:text-emerald-400 font-mono font-bold text-xs">
                <i class="fa-solid fa-fire text-amber-400 animate-pulse"></i>
                <span>7 kun</span>
            </div>

            <!-- Avatar -->
            <div class="w-8 h-8 rounded-full ring-2 ring-[#3CB84C]/40 overflow-hidden cursor-pointer">
                <img src="/avatar.jpg" alt="User" class="w-full h-full object-cover">
            </div>
        </div>
    </div>
</nav>
```

---

### 7.2. Mobile Bottom App Bar
```html
<nav class="md:hidden fixed bottom-0 left-0 right-0 z-[10020] bg-white/95 dark:bg-[#0A1F14]/95 backdrop-blur-md border-t border-[#E5EDE7] dark:border-[#1E4530] shadow-[0_-4px_24px_rgba(0,0,0,0.06)]" style="padding-bottom: env(safe-area-inset-bottom, 0px);">
    <div class="flex items-center justify-around h-14 max-w-md mx-auto px-4">
        <!-- Active Tab -->
        <a href="/" class="relative flex items-center justify-center w-11 h-11 rounded-2xl text-[#006830] dark:text-emerald-400 bg-[#3CB84C]/15 dark:bg-[#3CB84C]/25 shadow-xs scale-105 no-underline">
            <i class="fa-solid fa-house text-lg"></i>
            <span class="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-[#006830] dark:bg-emerald-400"></span>
        </a>

        <!-- Inactive Tabs -->
        <a href="/courses" class="relative flex items-center justify-center w-11 h-11 rounded-2xl text-zinc-400 dark:text-zinc-500 hover:text-[#006830] dark:hover:text-emerald-400 transition-all no-underline">
            <i class="fa-solid fa-graduation-cap text-lg"></i>
        </a>
        <a href="/tasks" class="relative flex items-center justify-center w-11 h-11 rounded-2xl text-zinc-400 dark:text-zinc-500 hover:text-[#006830] dark:hover:text-emerald-400 transition-all no-underline">
            <i class="fa-solid fa-list-check text-lg"></i>
        </a>
        <a href="/profile" class="relative flex items-center justify-center w-11 h-11 rounded-2xl text-zinc-400 dark:text-zinc-500 hover:text-[#006830] dark:hover:text-emerald-400 transition-all no-underline">
            <i class="fa-solid fa-user text-lg"></i>
        </a>
    </div>
</nav>
```

---

### 7.3. Duolingo-Style Animated Streak Flame & Track
```html
<div class="duo-streak-card bg-white dark:bg-[#0F2D1E] rounded-2xl p-4 border border-[#E5EDE7] dark:border-[#1E4530] text-center shadow-sm">
    <!-- 1. Flame with Aura and Sparks -->
    <div class="relative w-16 h-18 mx-auto flex items-center justify-center mb-1">
        <div class="duo-flame-aura"></div>
        <svg class="duo-flame-svg w-12 h-14" viewBox="0 0 100 120">
            <defs>
                <linearGradient id="greenFlameMain" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#86efac" />
                    <stop offset="50%" stop-color="#22c55e" />
                    <stop offset="100%" stop-color="#15803d" />
                </linearGradient>
            </defs>
            <path class="duo-flame-main" d="M50 5 C65 30 85 45 85 75 C85 100 68 115 50 115 C32 115 15 100 15 75 C15 45 35 30 50 5 Z" fill="url(#greenFlameMain)"></path>
            <path class="duo-flame-core" d="M50 55 C56 68 64 76 64 88 C64 98 57 104 50 104 C43 104 36 98 36 88 C36 76 44 68 50 55 Z" fill="#FFFFFF"></path>
        </svg>
    </div>

    <!-- 2. Big JetBrains Mono Number -->
    <div class="text-4xl font-black font-mono tracking-tight bg-gradient-to-b from-[#22c55e] to-[#15803d] dark:from-[#bbf7d0] dark:to-[#22c55e] bg-clip-text text-transparent">
        12
    </div>
    <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#166534] dark:text-[#86efac] mt-1 mb-3">
        KUNLIK STREAK
    </div>

    <!-- 3. Week Days Grid -->
    <div class="grid grid-cols-7 gap-1 text-[11px] font-bold text-zinc-400 mb-1.5">
        <div>D</div>
        <div>S</div>
        <div class="text-[#16a34a] font-extrabold">Ch</div>
        <div class="text-[#16a34a] font-extrabold">P</div>
        <div class="text-[#22c55e] font-black">J</div>
        <div>Sh</div>
        <div>Y</div>
    </div>

    <!-- 4. Glowing Horizontal Track & Knob -->
    <div class="relative w-full h-2.5 bg-emerald-500/15 rounded-full overflow-hidden">
        <div class="absolute left-0 top-0 h-full bg-gradient-to-r from-[#22c55e] via-[#3cb84c] to-[#86efac] rounded-full shadow-[0_0_12px_rgba(34,197,94,0.7)]" style="width: 71%;"></div>
    </div>
</div>
```

---

### 7.4. Gamified Coin Badge & Celebration Overlay
```html
<!-- Celebration Modal Triggered on Lesson/Test Completion -->
<div class="fixed inset-0 z-[1200] bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
    <div class="bg-white dark:bg-[#0F2D1E] rounded-3xl p-8 max-w-sm w-full text-center border border-[#E5EDE7] dark:border-[#1E4530] shadow-2xl">
        <div class="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-tr from-amber-300 via-amber-400 to-amber-600 flex items-center justify-center text-4xl shadow-[0_0_24px_rgba(245,158,11,0.5)] animate-bounce">
            🪙
        </div>
        <h3 class="text-2xl font-black text-[#004d24] dark:text-emerald-100 tracking-tight">
            Tabriklaymiz!
        </h3>
        <p class="text-sm text-[#5E7A66] dark:text-emerald-300/80 mt-1 mb-6">
            Darsni a'lo darajada bajarganingiz uchun <strong class="text-[#006830] dark:text-emerald-300 font-bold">+5 Coin</strong> berildi!
        </p>
        <button class="w-full py-3 rounded-2xl bg-gradient-to-r from-[#006830] to-[#3CB84C] text-white font-bold text-sm shadow-md hover:scale-102 active:scale-98 transition-all">
            Davom etish
        </button>
    </div>
</div>
```

---

### 7.5. Modern Dashboard Learning Cards
```html
<div class="bg-white dark:bg-[#0F2D1E] rounded-2xl p-4 sm:p-5 border border-[#E5EDE7] dark:border-[#1E4530] shadow-xs hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-700 transition-all duration-200">
    <div class="flex items-start justify-between gap-3 pb-3 border-b border-[#E5EDE7] dark:border-[#1E4530]">
        <div>
            <span class="inline-block px-2.5 py-0.5 rounded-md bg-[#3CB84C]/15 text-[#006830] dark:text-emerald-400 text-[11px] font-mono font-bold uppercase mb-1">
                Backend Guruhi
            </span>
            <h3 class="text-base font-bold text-[#004d24] dark:text-emerald-100 tracking-tight">
                Python & Django Rest Framework
            </h3>
        </div>
        <span class="text-xs font-semibold text-[#5E7A66] dark:text-emerald-400">
            Ustoz: Anvar Aliyev
        </span>
    </div>

    <!-- Progress indicator -->
    <div class="mt-4">
        <div class="flex items-center justify-between text-xs font-mono font-bold text-[#004d24] dark:text-emerald-200 mb-1.5">
            <span>Progress: 14 / 20 bo'lim</span>
            <span class="text-[#006830] dark:text-[#86efac]">70%</span>
        </div>
        <div class="w-full h-2 rounded-full bg-emerald-500/15 overflow-hidden">
            <div class="h-full bg-gradient-to-r from-[#006830] to-[#3CB84C] rounded-full transition-all duration-500" style="width: 70%;"></div>
        </div>
    </div>

    <!-- Action Bar -->
    <div class="mt-4 pt-3 flex items-center justify-between">
        <span class="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
            <i class="fa-solid fa-clock text-[10px] me-1"></i> Keyingi dars: Ertaga 18:00
        </span>
        <a href="/course/12" class="px-4 py-2 rounded-xl bg-[#006830] hover:bg-[#004d24] text-white text-xs font-bold transition-all shadow-xs no-underline">
            Darsga kirish <i class="fa-solid fa-arrow-right ms-1"></i>
        </a>
    </div>
</div>
```

---

### 7.6. Button System (Gradient, Pill, Ghost)

```html
<!-- 1. Primary Emerald Brand CTA -->
<button class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#006830] to-[#3CB84C] hover:from-[#3CB84C] hover:to-[#006830] shadow-[0_4px_14px_rgba(60,184,76,0.3)] hover:scale-102 active:scale-98 transition-all">
    <i class="fa-solid fa-check"></i>
    <span>Vazifani topshirish</span>
</button>

<!-- 2. Soft Emerald Secondary Button -->
<button class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs text-[#006830] dark:text-emerald-300 bg-[#3CB84C]/10 dark:bg-[#3CB84C]/20 border border-[#3CB84C]/30 hover:bg-[#3CB84C]/25 transition-all">
    <i class="fa-solid fa-book-open"></i>
    <span>Konspektni o'qish</span>
</button>

<!-- 3. Outline Neutral Button -->
<button class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs text-zinc-700 dark:text-zinc-200 border border-[#E5EDE7] dark:border-[#1E4530] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all">
    <span>Bekor qilish</span>
</button>

<!-- 4. Destructive / Red Pill Button -->
<button class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-bold text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all">
    <i class="fa-solid fa-trash-can"></i>
    <span>O'chirish</span>
</button>
```

---

### 7.7. Mobile Profile Sheet / Offcanvas Grid
```html
<div class="fixed inset-x-0 bottom-0 z-50 bg-white dark:bg-[#0F2D1E] rounded-t-3xl p-6 border-t border-[#E5EDE7] dark:border-[#1E4530] shadow-2xl">
    <div class="w-12 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-6"></div>
    <div class="grid grid-cols-3 gap-3">
        <a href="/profile" class="flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#f0fdf4] text-xs font-bold no-underline hover:scale-95 transition-transform">
            <div class="w-11 h-11 rounded-xl bg-[#3CB84C]/15 text-[#006830] dark:text-emerald-400 flex items-center justify-center text-lg">
                <i class="fa-solid fa-user"></i>
            </div>
            <span>Profil</span>
        </a>
        <a href="/devices" class="flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#f0fdf4] text-xs font-bold no-underline hover:scale-95 transition-transform">
            <div class="w-11 h-11 rounded-xl bg-[#3CB84C]/15 text-[#006830] dark:text-emerald-400 flex items-center justify-center text-lg">
                <i class="fa-solid fa-shield-halved"></i>
            </div>
            <span>Qurilmalar</span>
        </a>
        <a href="/settings" class="flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-[#F2F7F3] dark:bg-[#0C2418] text-[#004d24] dark:text-[#f0fdf4] text-xs font-bold no-underline hover:scale-95 transition-transform">
            <div class="w-11 h-11 rounded-xl bg-[#3CB84C]/15 text-[#006830] dark:text-emerald-400 flex items-center justify-center text-lg">
                <i class="fa-solid fa-gear"></i>
            </div>
            <span>Sozlamalar</span>
        </a>
    </div>
    <a href="/logout" class="mt-4 flex items-center justify-center p-3.5 rounded-2xl bg-red-500/10 text-red-600 font-bold text-sm no-underline hover:bg-red-500/15 transition-colors">
        <i class="fa-solid fa-arrow-right-from-bracket me-2"></i> Chiqish
    </a>
</div>
```

---

### 7.8. 3D Isometric Cube Page Preloader
When loading a page or heavy asynchronous state, this unique 3D cube isometric animation with rotating floor is used:
```html
<div id="pageLoader" class="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-white dark:bg-[#0A1F14] transition-opacity duration-300">
    <div class="loader">
        <div class="ground">
            <div></div>
        </div>
        <div class="box box0"><div></div></div>
        <div class="box box1"><div></div></div>
        <div class="box box2"><div></div></div>
        <div class="box box3"><div></div></div>
        <div class="box box4"><div></div></div>
        <div class="box box5"><div></div></div>
        <div class="box box6"><div></div></div>
        <div class="box box7"><div></div></div>
    </div>
</div>
```

---

## 8. Setup & Configurations (Tailwind & CSS Variables)

### 8.1. Tailwind Config Integration
If using Tailwind CSS (via CDN or build tool):
```javascript
tailwind.config = {
  darkMode: 'class',
  corePlugins: {
    preflight: false, // Ensures harmony when paired with Bootstrap or existing reset
  },
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#006830',
          dark: '#004d24',
          light: '#3CB84C',
          surface: '#FFFFFF',
          border: '#E5EDE7',
          darkBg: '#0A1F14',
          darkCard: '#0F2D1E',
          darkBorder: '#1E4530'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      }
    }
  }
}
```

### 8.2. Root CSS Variables
```css
:root {
    --primary: #006830;
    --primary-dark: #004d24;
    --primary-light: #3CB84C;
    --accent-cyan: #3CB84C;
    --accent-green: #3CB84C;
    --accent-violet: #006830;
    --success: #3CB84C;
    --warning: #f59e0b;
    --danger: #ef4444;
    --muted: #5e7a66;
    --glass: rgba(255, 255, 255, 0.95);
    --font-mono: 'JetBrains Mono', 'Fira Code', monospace;
    --glow-primary: rgba(60, 184, 76, 0.35);
    --glow-cyan: rgba(0, 104, 48, 0.25);
}

[data-bs-theme="light"] {
    --bg: #ffffff;
    --card: #ffffff;
    --text: #004d24;
    --text-muted: #5e7a66;
    --border: #e5ede7;
    --nav-bg: rgba(255, 255, 255, 0.95);
    --card-hover-shadow: rgba(0, 104, 48, 0.08);
    --code-bg: #f2f7f3;
}

[data-bs-theme="dark"] {
    --bg: #0a1f14;
    --card: #0f2d1e;
    --text: #f0fdf4;
    --text-muted: #86efac;
    --border: #1e4530;
    --nav-bg: rgba(10, 31, 20, 0.88);
    --card-hover-shadow: rgba(60, 184, 76, 0.18);
    --code-bg: #06150d;
}
```

---

## 9. Dark/Light Mode Synchronized Engine

Ensure themes toggle seamlessly across both Bootstrap 5 attributes (`data-bs-theme`) and Tailwind dark mode classes (`.dark`):

```javascript
function applyTheme(theme) {
    const html = document.documentElement;
    html.setAttribute('data-bs-theme', theme);
    html.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
}

// Initialize on page load
const initialTheme = localStorage.getItem('theme') || 'light';
applyTheme(initialTheme);
```

---

## 10. Summary Checklist for Any New Page

When crafting a new page or view, verify that:
- [ ] Primary buttons use either green gradient (`from-[#006830] to-[#3CB84C]`) or soft tint capsules.
- [ ] Cards have `rounded-2xl`, 1px border (`#E5EDE7` light, `#1E4530` dark), and hover lift.
- [ ] Numbers, statistics, codes, and streaks strictly use `font-mono` (`JetBrains Mono`).
- [ ] Dark mode maintains the **Forest Emerald Obsidian** background (`#0A1F14`) rather than standard grey or pitch black.
- [ ] Mobile navigation utilizes the fixed bottom app bar with active indicator dots.
- [ ] Micro-labels have uppercase styling with tight font weights (`font-extrabold text-[11px]`).
- [ ] All interactive elements feature smooth cubic-bezier transitions (`transition-all duration-200`).
