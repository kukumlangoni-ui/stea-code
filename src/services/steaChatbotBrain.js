/* ======================================================================
 * steacode Chatbot Brain — the assistant's single source of knowledge.
 *
 * Trained on the REAL live app structure (steacode.com):
 *   - Tabs: Components / Templates / Kits / Library / Icons / Blog
 *     (URLs: /?tab=components | layouts | kits | library | icons | blog)
 *   - Categories per tab (Buttons, Cards, Hero Sections, Ebooks, Games…)
 *   - Hero search, views/likes/bookmarks, product detail with Get Code
 *   - Email sign-in gate; everything is free — copy full source after login
 *   - My Purchases library (/?view=purchases or /library)
 *   - Pages: /about /contact /licensing /terms /privacy /cookies /blog
 *   - Languages: English / 中文 / Kiswahili; PWA installable
 *
 * Answer = { text, chips?, actions? }
 *   text    — markdown-lite string (**bold**, `code`) rendered by the widget
 *   chips   — suggested follow-up questions
 *   actions — executable buttons handled by the widget:
 *             { type:"tab", tab, category?, sub?, label }
 *             { type:"url", url, label }
 *             { type:"search", query, label }
 *
 * Bilingual: en + zhCN (sw falls back to en, matching the app's own behavior).
 * =================================================================== */

/* ------------------------- tab facts (real taxonomy) ---------------- */

const TABS = [
  {
    id: "components",
    urlTab: "components",
    label: "Components",
    kw: ["component", "components", "button", "buttons", "input", "form", "forms", "toggle", "switch", "loader", "spinner", "toast", "text effect", "card", "cards", "navbar", "navigation", "modal", "drawer", "tooltip", "overlay", "background", "particle", "animation", "gradient", "组件", "按钮", "表单", "卡片", "弹窗", "动画", "背景", "导航"],
    what: "Copy-paste UI pieces: buttons, inputs, forms, toggle switches, loaders & toasts, animated text, cards, navbars, modals, tooltips and animated backgrounds.",
    answer: {
      en: "**Components** is the copy-paste library: buttons, inputs, forms, toggle switches, feedback (loaders, spinners, toasts), animated text, cards, navigation, modals/drawers and animated backgrounds — all ready to drop into your project.\n\nWhich type do you need?",
      zhCN: "**Components（组件）**是复制即用的组件库：按钮、输入框、表单、开关、反馈（加载器、旋转器、Toast）、文字动效、卡片、导航、弹窗/抽屉和动画背景——全部可以直接放进项目里。\n\n你需要哪一类？",
    },
    chips: { en: ["Show me buttons", "Show me cards", "Show me modals"], zhCN: ["看看按钮", "看看卡片", "看看弹窗"] },
  },
  {
    id: "templates",
    urlTab: "layouts",
    label: "Templates",
    kw: ["template", "templates", "layout", "layouts", "hero", "hero section", "pricing table", "feature grid", "testimonial", "faq block", "footer", "dashboard", "landing page", "landing", "e-commerce", "shop", "portfolio", "onboarding", "illustration", "mobile app", "模板", "布局", "着陆页", "定价表", "仪表盘", "作品集", "页脚"],
    what: "Full-page sections: hero sections, pricing tables, feature grids, testimonials, FAQ blocks, footers, dashboards, landing pages, e-commerce, portfolios and more.",
    answer: {
      en: "**Templates** has full-page sections: hero sections, pricing tables, feature grids, testimonials, FAQ blocks, footers, dashboards, landing pages, e-commerce layouts, portfolios and onboarding flows — production-grade and ready to customize.\n\nWant me to open it?",
      zhCN: "**Templates（模板）**提供整页区块：Hero 区、定价表、特性网格、客户评价、FAQ 区块、页脚、仪表盘、着陆页、电商布局、作品集和引导流程——生产级品质，可直接定制。\n\n要我帮你打开吗？",
    },
    chips: { en: ["Show me hero sections", "Show me landing pages"], zhCN: ["看看 Hero 区", "看看着陆页"] },
  },
  {
    id: "kits",
    urlTab: "kits",
    label: "Kits",
    kw: ["kit", "kits", "full app", "starter", "website kit", "game", "games", "app kit", "组合包", "套件", "游戏", "完整应用"],
    what: "Full working products: complete apps (mobile & desktop), websites (dashboards, landing pages, portfolios, e-commerce, auth flows) and games (arcade, puzzle, interactive).",
    answer: {
      en: "**Kits** are full working products you can ship as-is or remix: complete apps (mobile & desktop), websites (dashboards, landing pages, portfolios, e-commerce, auth flows) and games (arcade, puzzle, interactive).\n\nShall I open the Kits tab?",
      zhCN: "**Kits（组合包）**是完整可运行的产品，可以直接上线或自由改造：完整应用（移动 & 桌面）、网站（仪表盘、着陆页、作品集、电商、登录流程）和游戏（街机、解谜、互动）。\n\n要我打开 Kits 页吗？",
    },
    chips: { en: ["Show me games", "Show me app kits"], zhCN: ["看看游戏", "看看应用套件"] },
  },
  {
    id: "library",
    urlTab: "library",
    label: "Library",
    kw: ["library", "ebook", "ebooks", "book", "books", "course", "courses", "cheat sheet", "cheatsheet", "notes", "learning", "study", "masterclass", "学习", "电子书", "课程", "速查表", "笔记"],
    what: "eBooks & learning: free eBooks and masterclasses, guided courses and quick-reference cheat sheets & notes.",
    answer: {
      en: "**Library** is the learning section: free eBooks & masterclasses, guided courses and quick-reference cheat sheets & notes.\n\nWant to browse it?",
      zhCN: "**Library（资源库）**是学习板块：免费电子书和大师课、系统课程、以及快速参考的速查表和笔记。\n\n要我帮你打开吗？",
    },
    chips: { en: ["Show me ebooks", "Show me cheat sheets"], zhCN: ["看看电子书", "看看速查表"] },
  },
  {
    id: "icons",
    urlTab: "icons",
    label: "Icons",
    kw: ["icon", "icons", "svg", "icon set", "图标", "svg 图标"],
    what: "A free SVG icon gallery — browse and grab icons for any project.",
    answer: {
      en: "**Icons** is a free SVG icon gallery — browse by style and grab any icon for your project, right from the Icons tab.",
      zhCN: "**Icons（图标）**是免费 SVG 图标库——在 Icons 页按风格浏览，随手取用任何图标。",
    },
  },
  {
    id: "blog",
    urlTab: "blog",
    label: "Blog",
    kw: ["blog", "article", "articles", "post", "guide article", "read", "博客", "文章", "博文"],
    what: "Guides & articles from the steacode blog feed.",
    answer: {
      en: "**Blog** has guides and articles — deep dives and practical reads for developers. You can open it in the Blog tab, or on the standalone blog page.",
      zhCN: "**Blog（博客）**收录指南和文章——为开发者准备的深度内容。可以在 Blog 页打开，也可以访问独立博客页面。",
    },
    actions: [{ label: { en: "Open Blog tab", zhCN: "打开博客页" }, type: "tab", tab: "blog" }],
  },
];

/* ------------------------- FAQ (real flows) ------------------------- */

const FAQ = [
  {
    id: "what-is",
    kw: ["what is this", "about this app", "about this site", "what does this app do", "steacode 是什么", "这是什么", "这是哪个网站", "关于"],
    answer: {
      en: "**SteaCode** is a marketplace for **387+ premium React and Tailwind UI components**, all free to use.\n\nIt's organised into **Components** (copy-paste buttons, cards, modals…), **Templates** (heroes, landing pages, dashboards), **Kits** (full apps, websites, games), **Library** (ebooks, courses, cheat sheets), **Icons** (free SVG gallery) and a **Blog** — and everything is **100% free**.\n\nWhat would you like to explore first?",
      zhCN: "**SteaCode** 是一个提供 **387+ 个高质量 React 与 Tailwind UI 组件**的市场，全部免费使用。\n\n分为 **组件**（复制即用的按钮、卡片、弹窗……）、**模板**（Hero 区、着陆页、仪表盘）、**套件**（完整应用、网站、游戏）、**资源库**（电子书、课程、速查表）、**图标**（免费 SVG 库）和**博客**——而且一切都 **100% 免费**。\n\n想先看看什么？",
    },
    chips: { en: ["What are the tabs?", "How do I get code?", "Show me components"], zhCN: ["有哪些板块？", "怎么获取代码？", "看看组件"] },
  },
  {
    id: "get-code",
    kw: ["get code", "get the code", "how do i get", "how to get code", "copy code", "copy the source", "download code", "unlock full code", "获取代码", "复制代码", "下载代码", "解锁"],
    answer: {
      en: "Getting code takes under a minute:\n\n1. Open any product (click its card to see the live preview, What's Included and How to Use)\n2. Hit **Get Code** — free products copy instantly\n3. If you're not signed in yet, a quick **email sign-in** pops up — that's the key to the full source\n4. Copy the source and ship it 🚀\n\nEverything on steacode is **free**, so no payment steps — just sign in and copy.",
      zhCN: "获取代码一分钟内搞定：\n\n1. 打开任意产品（点卡片可看实时预览、包含内容和用法说明）\n2. 点击 **获取代码（Get Code）**——免费产品立即复制\n3. 如果还没登录，会弹出快速的**邮箱登录**——这是获取完整源码的钥匙\n4. 复制源码，直接开写 🚀\n\nsteacode 上的一切都**免费**，没有支付环节——登录后直接复制。",
    },
    chips: { en: ["Is everything free?", "How do likes work?", "Show me components"], zhCN: ["真的免费吗？", "点赞怎么用？", "看看组件"] },
    actions: [{ label: { en: "Browse Components", zhCN: "浏览组件" }, type: "tab", tab: "components" }],
  },
  {
    id: "site-map",
    kw: ["what buttons", "which buttons", "buttons are there", "buttons does", "what links", "where is the", "where do i find", "where can i find", "map of the site", "everything on the site", "show me around", "what can i click", "有哪些按钮", "有哪些链接", "按钮在哪", "链接在哪", "网站地图", "功能入口"],
    answer: {
      en: "Here's the full map of steacode's buttons & links:\n\n• **Tab bar** — Components · Templates · Kits · Library · Icons · Blog\n• **Get Code / Copy Source Code** — inside every product modal\n• **Heart ❤ / Bookmark 🔖 / Eye 👁** — like, save and view counters on each card\n• **Hero search** — top of the homepage, filters the grid live\n• **Language selector** — English / 中文 / Kiswahili\n• **Sign in** — quick email gate when you copy the full source\n• **Newsletter subscribe** — in the footer\n• **Contact · Book a Call · About · Licensing · Terms · Privacy** — footer links\n\nTell me which one you need and I'll take you straight there!",
      zhCN: "这是 steacode 所有按钮和链接的完整地图：\n\n• **顶部板块栏** — 组件 · 模板 · 套件 · 资源库 · 图标 · 博客\n• **Get Code / Copy Source Code** — 每个产品弹窗内\n• **红心 ❤ / 书签 🔖 / 眼睛 👁** — 每张卡片上的点赞、收藏和浏览数\n• **搜索框** — 首页顶部，输入即时过滤\n• **语言选择器** — English / 中文 / Kiswahili\n• **登录** — 复制完整源码时的邮箱快捷登录\n• **订阅邮件** — 页脚\n• **联系 · 预约通话 · 关于 · 许可 · 条款 · 隐私** — 页脚链接\n\n告诉我你要哪个，我马上带你过去！",
    },
    chips: { en: ["Open Components", "How do I sign in?", "Go to Contact"], zhCN: ["打开组件", "怎么登录？", "打开联系页"] },
  },
  {
    id: "free",
    kw: ["free products", "anything free", "cost", "price", "pricing", "pay", "payment", "buy", "purchase", "checkout", "order", "免费的", "价格", "付费", "购买", "付款", "结账"],
    answer: {
      en: "Yes! Every component, template, and e-book on SteaCode is 100% free. No paywalls, no forced sign-ups.\n\nYou only add your email when you copy the full source — that's the whole flow.",
      zhCN: "是的！SteaCode 上的每个组件、模板和电子书都 **100% 免费**——没有付费墙，也不强制注册。\n\n只有在复制完整源码时填一次邮箱，流程就这么简单。",
    },
    chips: { en: ["How do I get code?", "Is everything free?"], zhCN: ["怎么获取代码？", "真的免费吗？"] },
  },
  {
    id: "purchases",
    kw: ["my purchases", "my purchase", "purchases", "order history", "saved items", "library of mine", "我的购买", "订单", "买过的", "我的库"],
    answer: {
      en: "Good news — **everything on steacode is 100% free**, so there's no purchase history at all! Nothing to buy, no cart, no checkout.\n\nThe products you copy and unlock live in the **Library** tab. Want me to open it for you?",
      zhCN: "好消息——**steacode 上的一切都 100% 免费**，所以根本没有购买记录！不用买、没有购物车、没有结账。\n\n你复制和解锁过的产品都在 **Library（资源库）** 板块里。要我帮你打开吗？",
    },
    actions: [{ label: { en: "Open Library", zhCN: "打开资源库" }, type: "tab", tab: "library" }],
  },
  {
    id: "like",
    kw: ["like", "heart", "like a product", "like twice", "unlike", "点赞", "喜欢", "红心", "爱心"],
    answer: {
      en: "Every product card and preview has a **heart ❤** next to the eye (views) and bookmark (save) icons.\n\n• Tap the heart to **like** a product — the count updates instantly\n• You can like each product **once** (the heart locks, so double-liking isn't possible)\n• Counts persist after refresh\n\nWant to head back to the homepage to try it?",
      zhCN: "每个产品卡片和预览里都有**红心 ❤**（旁边是浏览数 👁 和收藏 🔖 图标）。\n\n• 点红心即可**点赞**——数字会立刻更新\n• 每个产品只能点赞**一次**（红心会锁定，不能重复点赞）\n• 刷新后数字也不会丢失\n\n要回首页试试吗？",
    },
    actions: [{ label: { en: "Go to homepage", zhCN: "回首页" }, type: "url", url: "/" }],
  },
  {
    id: "bookmark",
    kw: ["bookmark", "save", "favorite", "collect", "收藏", "保存", "书签"],
    answer: {
      en: "The **bookmark icon 🔖** on each card saves that product for quick access later — it lives next to the views (eye) and likes (heart) counters.\n\nTip: use the hero search to find any product by name in seconds.",
      zhCN: "每个卡片上的**书签图标 🔖**会把产品保存起来方便以后快速找到——它就在浏览数（👁）和点赞（❤）旁边。\n\n小提示：用首页搜索框几秒钟就能按名字找到任何产品。",
    },
  },
  {
    id: "views",
    kw: ["view count", "views", "how many people", "popularity", "trending", "浏览", "观看数", "访问量", "人气", "热门"],
    answer: {
      en: "The **eye icon 👁** shows how many people viewed a product. Views and likes update in real time — you'll see the numbers climb as people explore, and they stay accurate after refresh. The **Trending this week** section on the homepage highlights popular resources.",
      zhCN: "**眼睛图标 👁**显示产品的浏览人数。浏览数和点赞数会实时更新——随着大家浏览数字会上涨，刷新后也保持准确。首页的**本周趋势**板块会展示热门资源。",
    },
  },
  {
    id: "search",
    kw: ["search", "search box", "where is the search", "find a product", "find me", "look for", "how do i find", "cmd+k", "ctrl+k", "shortcut", "搜索", "查找", "搜索框", "快捷键"],
    answer: {
      en: "The **search box** sits right in the hero on the homepage — type a name, category or keyword and the grid filters live as you type.\n\nYou can also just tell me what you're looking for — I'll take you to the right tab or run the search for you!",
      zhCN: "**搜索框**就在首页 Hero 区域——输入名字、分类或关键词，网格会随着输入实时过滤。\n\n你也可以直接告诉我你在找什么——我帮你跳到对应板块，或者直接帮你搜！",
    },
    actions: [{ label: { en: "Try the search box", zhCN: "试试搜索框" }, type: "search", query: "" }],
  },
  {
    id: "login",
    kw: ["login", "log in", "sign in", "signin", "sign up", "account", "register", "email", "password", "登录", "注册", "账号", "账户", "邮箱"],
    answer: {
      en: "steacode uses a lightweight **email sign-in gate**: when you try to copy the full source, a login window appears — enter your email and you're in. No long forms.\n\nAnything you were doing (like copying a product) is automatically resumed right after you sign in.",
      zhCN: "steacode 使用轻量的**邮箱登录**：当你复制完整源码时，会出现登录窗口——输入邮箱即可。不用填长表单。\n\n你之前的操作（比如复制产品）会在登录后**自动继续**。",
    },
  },
  {
    id: "license",
    kw: ["license", "licensing", "commercial use", "attribution", "can i use", "can i use in my project", "can i use them", "usage rights", "copyright", "许可", "商用", "版权", "授权", "可以用在"],
    answer: {
      en: "Licensing details for every product type (personal vs commercial use, attribution, redistribution) live on the **Licensing** page. In short: get it free → use it in your projects; don't resell the files themselves. Check the page for your specific product type.",
      zhCN: "每种产品类型的许可详情（个人 vs 商用、署名、再分发）都在**许可（Licensing）**页面。简单说：免费获取后可在你的项目中使用；但不要转售文件本身。具体请查看对应产品类型的许可页面。",
    },
    actions: [{ label: { en: "Open Licensing", zhCN: "打开许可页" }, type: "url", url: "/licensing" }],
  },
  {
    id: "terms",
    kw: ["terms", "privacy", "cookies", "cookie policy", "refund", "policy", "条款", "隐私", "退款", "政策", "cookie"],
    answer: {
      en: "Legal pages: **Terms**, **Privacy**, **Cookies** — and the **Licensing** page covers usage rights. If anything went wrong, contact support and they'll sort it out with you.",
      zhCN: "法律页面：**条款**、**隐私**、**Cookies**——**许可**页面覆盖使用权利。如有任何问题，联系客服，他们会帮你解决。",
    },
    actions: [{ label: { en: "Open Terms", zhCN: "打开条款" }, type: "url", url: "/terms" }],
  },
  {
    id: "support",
    kw: ["support", "help me", "contact", "bug", "error", "broken", "not working", "issue", "report", "book a call", "hire", "客服", "联系", "报错", "坏了", "问题", "反馈"],
    answer: {
      en: "For anything I can't solve, the **Contact** page is the direct line to the team — bug reports, questions, feedback and partnership ideas. There's also **Book a Call** for 1:1 sessions.\n\nMeanwhile, try a **refresh** — most hiccups (like a stuck count) fix themselves. 🙂",
      zhCN: "如果我解决不了的问题，**联系（Contact）**页面是直达团队的通道——bug 报告、咨询、反馈和合作都可以发。还有 **Book a Call** 可以预约一对一交流。\n\n同时可以先试试**刷新页面**——多数小问题刷新就好了。🙂",
    },
    actions: [{ label: { en: "Go to Contact", zhCN: "打开联系页" }, type: "url", url: "/contact" }],
  },
  {
    id: "language",
    kw: ["language", "中文", "chinese", "swahili", "translate", "change language", "语言", "切换语言", "翻译"],
    answer: {
      en: "steacode speaks **English**, **中文 (Chinese)** and **Kiswahili** — switch from the language selector in the app. And I can chat in any of them; just write to me in your language!",
      zhCN: "steacode 支持**英文**、**中文**和**斯瓦希里语**——在应用里的语言选择器切换。我也可以用这些语言和你聊天，直接用你的语言写给我就行！",
    },
  },
  {
    id: "newsletter",
    kw: ["newsletter", "subscribe", "email updates", "notifications", "订阅", "邮件", "通知"],
    answer: {
      en: "You can **subscribe to the newsletter** to get new products, guides and resources in your inbox — look for the subscribe box in the app.",
      zhCN: "你可以**订阅邮件通知**，第一时间收到新产品和新资源——应用里有订阅框。",
    },
  },
  {
    id: "about",
    kw: ["about", "team", "story", "mission", "关于我们", "团队", "使命"],
    answer: {
      en: "steacode was built to give every developer — anywhere in the world — one place with free, production-grade code, templates, kits and learning resources. Read the full story on the **About** page.",
      zhCN: "steacode 的目标是让全球每个开发者都能在一个地方免费获得生产级代码、模板、套件和学习资源。完整的故事在**关于**页面。",
    },
    actions: [{ label: { en: "Open About", zhCN: "打开关于页" }, type: "url", url: "/about" }],
  },
  {
    id: "mobile",
    kw: ["mobile", "phone", "app store", "install", "pwa", "手机", "安装", "手机版"],
    answer: {
      en: "steacode works great on phones — fully responsive and installable as an **app (PWA)**: on iPhone use Safari → Share → *Add to Home Screen*; on Android use Chrome → *Install app*. It then behaves like a native app.",
      zhCN: "steacode 在手机上体验很好——完全响应式，还可以**安装成应用（PWA）**：iPhone 用 Safari → 分享 → *添加到主屏幕*；Android 用 Chrome → *安装应用*。之后就像原生 App 一样使用。",
    },
  },
  {
    id: "greet",
    kw: ["hello", "hi", "hey", "good morning", "good evening", "yo", "你好", "您好", "嗨", "哈喽", "在吗"],
    answer: {
      en: "Hey there! 👋 I'm **Stea**, your steacode assistant. I know every corner of this app — components, templates, kits, the library, icons, search, you name it.\n\nWhat are you building today?",
      zhCN: "嗨！👋 我是 **Stea**，你的 steacode 助手。这个应用的每个角落我都了解——组件、模板、套件、资源库、图标、搜索，什么都知道。\n\n今天想做什么？",
    },
    chips: { en: ["What is steacode?", "How do I get code?", "Find me a card component"], zhCN: ["steacode 是什么？", "怎么获取代码？", "帮我找卡片组件"] },
  },
  {
    id: "thanks",
    kw: ["thank", "thanks", "great", "awesome", "nice bot", "谢谢", "感谢", "太棒了", "不错"],
    answer: {
      en: "Anytime! 😊 If you need anything else — finding code, copying a product, or just exploring — I'm right here.",
      zhCN: "不客气！😊 如果还需要什么——找代码、复制产品、或者随便逛逛——我都在。",
    },
  },
  {
    id: "bye",
    kw: ["bye", "goodbye", "see you", "晚安", "再见", "拜拜"],
    answer: {
      en: "See you around! 👋 Just tap my bubble anytime you need a hand.",
      zhCN: "回头见！👋 需要帮忙随时点我这个气泡。",
    },
  },
  {
    id: "who-are-you",
    kw: ["who are you", "are you ai", "are you a bot", "your name", "你是谁", "你是机器人吗", "你叫什么"],
    answer: {
      en: "I'm **Stea** — the steacode assistant. I live right here in the app and I'm trained on *everything* in it: all tabs, every category, the get-code flow, licensing, search… Ask me anything about steacode, or tell me what you want and I'll take you there.",
      zhCN: "我是 **Stea**——steacode 的助手。我就住在这个应用里，并且了解它的*一切*：所有板块、每个分类、获取代码流程、许可、搜索……关于 steacode 的问题都可以问我，或者告诉我你想要什么，我带你去。",
    },
  },
  {
    id: "can-do",
    kw: ["what can you do", "help me with", "how can you help", "what do you know", "你能做什么", "你会什么", "怎么帮我"],
    answer: {
      en: "Here's what I can do:\n\n• **Explain** any part of steacode — tabs, products, likes, get-code, licensing\n• **Take you anywhere** — \"show me cards\", \"open kits\", \"go to my purchases\"\n• **Run a search** for you in the hero search box\n• **Answer** how-to questions (copying, signing in, downloads, support)\n\nTry: *\"find me a hero section\"* or *\"how do likes work?\"*",
      zhCN: "我能做的事：\n\n• **讲解** steacode 的任何部分——板块、产品、点赞、获取代码、许可\n• **带你去任何地方**——“看看卡片”、“打开套件”、“去我的购买”\n• **帮你搜索**——直接在首页搜索框执行\n• **回答**各种使用问题（复制、登录、下载、支持）\n\n试试：*“帮我找 hero 区”* 或 *“点赞怎么用？”*",
    },
    chips: { en: ["What is steacode?", "How do I get code?", "How do I search for products?"], zhCN: ["steacode 是什么？", "怎么获取代码？", "怎么搜索产品？"] },
  },
  {
    id: "tabs-overview",
    kw: ["tabs", "sections", "categories", "what does the app have", "what do i get", "what do i get here", "features", "what can i find", "获得什么", "板块", "分类", "有什么", "功能"],
    answer: {
      en: "steacode is organized into **6 tabs**:\n\n1. **Components** — copy-paste buttons, cards, modals, forms…\n2. **Templates** — heroes, landing pages, dashboards, e-commerce\n3. **Kits** — full apps, websites and games\n4. **Library** — ebooks, courses, cheat sheets\n5. **Icons** — free SVG icon gallery\n6. **Blog** — guides & articles\n\nYou get all of it **free** — copy the source of anything and use it in your projects. Which one shall I open?",
      zhCN: "steacode 分为 **6 个板块**：\n\n1. **Components（组件）** — 复制即用的按钮、卡片、弹窗、表单……\n2. **Templates（模板）** — Hero 区、着陆页、仪表盘、电商\n3. **Kits（组合包）** — 完整应用、网站和游戏\n4. **Library（资源库）** — 电子书、课程、速查表\n5. **Icons（图标）** — 免费 SVG 图标库\n6. **Blog（博客）** — 指南与文章\n\n这一切都**免费**——复制任何源码，用到你的项目里。要我打开哪一个？",
    },
    chips: { en: ["Open Components", "Open Templates", "Open Kits"], zhCN: ["打开组件", "打开模板", "打开套件"] },
  },
  {
    id: "kits-info",
    kw: ["what are kits", "what is a kit", "what is kits", "kits", "套件", "什么是套件"],
    answer: {
      en: "**Kits** are complete, ready-to-run products — full **Apps**, **Websites** and **Games** you can copy and run instantly, not just single UI pieces.\n\nIf you need a whole working project instead of one button or card, Kits is where to look. Everything there is free too!",
      zhCN: "**套件（Kits）**是完整的、开箱即用的产品——完整的**应用**、**网站**和**游戏**，可以直接复制运行，而不只是单个 UI 组件。\n\n如果你需要的是整个能跑的项目，而不是一个按钮或卡片，就来 Kits 板块。这里的一切也都免费！",
    },
    actions: [{ label: { en: "Open Kits", zhCN: "打开套件" }, type: "tab", tab: "kits" }],
  },
];

/* ---------------------- exact intent dictionary --------------------- */
/* Hard-coded answers that MUST win before any product search runs.
 * Each entry is matched by regex first (a regex hit is decisive — 10
 * points) and by literal keywords second (3–5 points). Anything at or
 * above CONFIRMED_INTENT_SCORE is answered instantly, offline.
 *
 * This is what stops "Is everything free?" from returning a random
 * product card: the question is answered from this dictionary long
 * before the catalog is ever queried. */

const CONFIRMED_INTENT_SCORE = 8;

const EXACT_INTENTS = [
  {
    id: "free",
    patterns: [
      /\b(is|are|isn'?t|aren'?t|was|were)\b[^.!?]{0,40}\bfree\b/i,
      /\b(everything|all of (it|this|them)|anything|it)\b[^.!?]{0,24}\bfree\b/i,
      /\bfree\s*\?+\s*$/i,
      /\bdo i (have to |need to )?(pay|buy)\b/i,
      /\b(any|is there)( a)? (cost|charge|charges|fee|fees|payment)\b/i,
      /免费吗|都免费|是不是免费|要钱吗|要付费吗|收费吗/,
    ],
    keywords: [
      "is it free", "is everything free", "are they free", "are these free",
      "is this free", "anything free", "no cost", "no paywall", "for free",
      "免费", "免费的吗",
    ],
    answer: {
      en: "Yes! Every component, template, and e-book on SteaCode is 100% free. No paywalls, no forced sign-ups.\n\nYou only add your email when you copy the full source — that's the whole flow.",
      zhCN: "是的！SteaCode 上的每个组件、模板和电子书都 **100% 免费**——没有付费墙，也不强制注册。\n\n只有在复制完整源码时填一次邮箱，流程就这么简单。",
    },
    chips: { en: ["How do I get the code?", "What is SteaCode?", "Show me components"], zhCN: ["怎么获取代码？", "SteaCode 是什么？", "看看组件"] },
  },
  {
    id: "author",
    patterns: [
      /\bwho\s+(made|built|created|developed|designed|owns|runs|founded)\b/i,
      /\bwho('s| is)\s+(behind|the (founder|creator|developer|owner))\b/i,
      /\b(your|the)\s+(founder|creator|developer|owner)\b/i,
      /谁(做|开发|创建|制作)的|创始人|作者是谁/,
    ],
    keywords: [
      "who made steacode", "who built steacode", "who created steacode",
      "who is behind", "the founder", "the creator", "谁做的", "谁开发的",
    ],
    answer: {
      en: "SteaCode was built by **Isaya Hans Masika**, an independent developer.",
      zhCN: "SteaCode 由独立开发者 **Isaya Hans Masika** 打造。",
    },
    chips: { en: ["What is SteaCode?", "How do I get the code?"], zhCN: ["SteaCode 是什么？", "怎么获取代码？"] },
  },
  {
    id: "get-code",
    patterns: [
      /\bhow (do|can|should) i\b[^.!?]{0,45}\b(get|copy|download|grab|use)\b[^.!?]{0,30}\b(code|source|files?|component|template|it)\b/i,
      /\b(where|how)\b[^.!?]{0,30}\b(copy|download|get|grab)\b[^.!?]{0,20}\b(code|source)\b/i,
      /\bcopy (the )?(source|code)\b/i,
      /\bhow (do|can) i (use|download|copy)\b/i,
      /怎么(获取|复制|下载)(代码|源码)|如何(获取|复制|下载)代码/,
    ],
    keywords: [
      "get code", "get the code", "copy code", "copy the code", "copy source",
      "download code", "how do i copy", "how to get code", "获取代码", "复制代码", "下载代码",
    ],
    answer: {
      en: "Click any component, click **Copy Source Code** inside the modal, and paste it into your project.\n\nIf you're not signed in yet, a quick email sign-in appears first — then the full source copies instantly.",
      zhCN: "打开任意组件，在弹窗里点击 **Copy Source Code（复制源码）**，然后粘贴到你的项目里。\n\n如果还没登录，会先弹出邮箱登录——登录后完整源码立刻复制。",
    },
    chips: { en: ["Is everything free?", "How do I sign in?"], zhCN: ["都免费吗？", "怎么登录？"] },
    actions: [{ label: { en: "Browse Components", zhCN: "浏览组件" }, type: "tab", tab: "components" }],
  },
  {
    id: "what-is",
    patterns: [
      /\bwhat (is|'s|are)\b[^.!?]{0,30}\b(stea\s?code|this (site|app|platform|store|website))\b/i,
      /\bwhat does (stea\s?code|this (site|app|platform))\b[^.!?]{0,20}\bdo\b/i,
      /\btell me about (stea\s?code|this (site|app|platform))\b/i,
      /stea\s?code 是什么|这是什么(网站|应用|平台)/,
    ],
    keywords: [
      "what is steacode", "what's steacode", "what is this site", "what is this app",
      "about steacode", "steacode 是什么", "这是什么网站",
    ],
    answer: {
      en: "**SteaCode** is a marketplace for **387+ premium React and Tailwind UI components**, all free to use.\n\nComponents, Templates, Kits, the Library, Icons and a Blog — everything is free.",
      zhCN: "**SteaCode** 是一个提供 **387+ 个高质量 React 与 Tailwind UI 组件**的市场，全部免费使用。\n\n组件、模板、套件、资源库、图标和博客——一切都免费。",
    },
    chips: { en: ["Is everything free?", "How do I get the code?", "What can you do?"], zhCN: ["都免费吗？", "怎么获取代码？", "你能做什么？"] },
  },
];

/* ------------------------- navigation intents ----------------------- */

const NAV_INTENTS = [
  ...TABS.map((tab) => ({
    type: "tab",
    tab: tab.urlTab,
    kw: [
      `open ${tab.label.toLowerCase()}`, `go to ${tab.label.toLowerCase()}`, `show ${tab.label.toLowerCase()}`,
      `take me to ${tab.label.toLowerCase()}`, `show me ${tab.label.toLowerCase()}`,
      `open ${tab.id}`, `go to ${tab.id}`,
      `打开${tab.label}`, `去${tab.label}`, `看看${tab.label}`,
    ],
  })),
  { type: "tab", tab: "components", kw: ["open components", "go to components", "show me components", "打开组件", "去组件", "看看组件"] },
  { type: "tab", tab: "layouts", kw: ["open templates", "go to templates", "show me templates", "where are the templates", "where is the templates tab", "where are templates", "打开模板", "去模板", "看看模板", "模板在哪", "模板在哪里"] },
  { type: "tab", tab: "kits", kw: ["open kits", "go to kits", "show me kits", "打开套件", "去套件", "看看套件"] },
  { type: "tab", tab: "library", kw: ["open library", "go to library", "show me library", "打开资源库", "去资源库"] },
  { type: "tab", tab: "icons", kw: ["open icons", "go to icons", "show me icons", "打开图标", "去图标", "看看图标"] },
  { type: "tab", tab: "blog", kw: ["open blog", "go to blog", "show me blog", "打开博客", "去博客"] },
  { type: "url", url: "/", kw: ["open homepage", "go to homepage", "go home", "take me home", "back to home", "回首页", "打开首页", "去首页"] },
  { type: "url", url: "/?view=purchases", kw: ["open purchases", "go to purchases", "open my purchases", "打开购买记录", "打开我的购买"] },
  { type: "url", url: "/contact", kw: ["open contact", "go to contact", "打开联系", "去联系"] },
  { type: "url", url: "/about", kw: ["open about", "go to about", "打开关于", "去关于"] },
  { type: "url", url: "/licensing", kw: ["open licensing", "go to licensing", "打开许可", "去许可"] },
  { type: "url", url: "/terms", kw: ["open terms", "go to terms", "打开条款", "去条款"] },
  { type: "url", url: "/blog", kw: ["open blog page", "go to blog page", "打开博客页面"] },
  { type: "url", url: "/store", kw: ["open store", "go to store", "ebook store", "打开商店", "去商店"] },
  { type: "url", url: "/book-a-call", kw: ["book a call", "open book a call", "预约通话", "预约咨询"] },
];

/* ------------------------- topic routing ---------------------------- */
/* "find me X" style questions → the right tab. */

const TOPIC_ROUTES = [
  { tab: "components", category: "Cards", kw: ["card", "cards", "profile card", "product card", "hover card", "卡片"] },
  { tab: "components", category: "Buttons", kw: ["button", "buttons", "按钮"] },
  { tab: "components", category: "Forms", kw: ["form", "forms", "login form", "signup form", "subscribe", "表单", "登录表单"] },
  { tab: "components", category: "Overlays", kw: ["animation", "animations", "keyframe", "transition", "entrance", "hover effect", "overlay", "modal", "drawer", "tooltip", "popup", "dialog", "动画", "过渡", "弹窗", "抽屉"] },
  { tab: "components", category: "Navigation", kw: ["navbar", "navigation", "tabs", "breadcrumb", "menu", "导航", "菜单"] },
  { tab: "components", category: "Backgrounds", kw: ["background", "particles", "waves", "animated background", "背景", "粒子"] },
  { tab: "components", category: "Feedback", kw: ["loader", "spinner", "toast", "skeleton", "加载", "加载器"] },
  { tab: "components", category: "Text", kw: ["text effect", "typography", "animated text", "文字", "文字动效"] },
  { tab: "components", category: "Inputs", kw: ["input", "text field", "select", "输入框"] },
  { tab: "components", category: "Toggle Switches", kw: ["toggle", "switch", "开关"] },
  { tab: "layouts", category: "Hero Sections", kw: ["hero", "hero section", "banner", "hero 区", "横幅"] },
  { tab: "layouts", category: "Pricing Tables", kw: ["pricing", "pricing table", "定价", "价格表"] },
  { tab: "layouts", category: "Landing Pages", kw: ["landing page", "landing", "着陆页"] },
  { tab: "layouts", category: "Dashboards", kw: ["dashboard", "admin panel", "仪表盘", "后台"] },
  { tab: "layouts", category: "E-commerce", kw: ["e-commerce", "ecommerce", "shop page", "store layout", "电商"] },
  { tab: "layouts", category: "Portfolios", kw: ["portfolio", "作品集"] },
  { tab: "layouts", kw: ["template", "templates", "模板"] },
  { tab: "layouts", category: "Testimonials", kw: ["testimonial", "review section", "评价"] },
  { tab: "layouts", category: "FAQ Blocks", kw: ["faq", "问题区块"] },
  { tab: "layouts", category: "Footers", kw: ["footer", "页脚"] },
  { tab: "kits", category: "Games", kw: ["game", "games", "arcade", "puzzle", "游戏"] },
  { tab: "kits", category: "Apps", kw: ["app kit", "full app", "starter app", "完整应用"] },
  { tab: "kits", category: "Websites", kw: ["website kit", "full website", "网站套件"] },
  { tab: "library", category: "Ebooks", kw: ["ebook", "ebooks", "book", "masterclass", "电子书"] },
  { tab: "library", category: "Courses", kw: ["course", "courses", "课程"] },
  { tab: "library", category: "Cheat Sheets", kw: ["cheat sheet", "cheatsheet", "notes", "速查表", "笔记"] },
  { tab: "icons", kw: ["icon", "icons", "svg", "图标"] },
];

/* ------------------------- small helpers ---------------------------- */

const norm = (s) => (s || "").toLowerCase().trim();

/* ------------------------- typo autocorrect -------------------------- *
 * People type fast: "navigtion", "templetes", "buton". Before any
 * matching runs, every latin token (≥4 chars) that is NOT in the site
 * vocabulary gets replaced by its nearest vocabulary word (edit distance
 * ≤1 for short words, ≤2 for long ones). Words that already match (or
 * genuinely unknown-but-plausible tokens like product names) are kept.
 * -------------------------------------------------------------------- */

/** Small Levenshtein distance — vocab is small, this is plenty fast. */
function editDistance(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[n];
}

/** Site vocabulary — union of every keyword the brain knows, so a typo can
 * only ever be corrected INTO a word the assistant actually understands. */
const VOCAB = (() => {
  const words = new Set();
  const addPhrase = (p) => {
    norm(p).split(/[^a-z0-9+#]+/).forEach((w) => {
      if (w.length >= 4) words.add(w);
    });
  };
  TABS.forEach((tab) => {
    addPhrase(tab.label);
    addPhrase(tab.id);
    addPhrase(tab.what || "");
    (tab.categories || []).forEach((c) => addPhrase(c.id));
    tab.kw.forEach(addPhrase);
  });
  FAQ.forEach((f) => { f.kw.forEach(addPhrase); addPhrase(f.id); });
  EXACT_INTENTS.forEach((i) => { i.keywords.forEach(addPhrase); addPhrase(i.id); });
  TOPIC_ROUTES.forEach((r) => {
    r.kw.forEach(addPhrase);
    if (r.category) addPhrase(r.category);
  });
  NAV_INTENTS.forEach((n) => n.kw.forEach(addPhrase));
  // The domain words people actually search for (mirrors the Worker's
  // synonym table) — keeps product-name typos on-topic too.
  [
    "button", "navbar", "navigation", "menu", "modal", "dialog", "popup", "drawer",
    "tooltip", "pricing", "plans", "hero", "banner", "landing", "dashboard", "analytics",
    "login", "signup", "subscribe", "newsletter", "portfolio", "ecommerce", "shop",
    "checkout", "loader", "spinner", "skeleton", "toast", "particles", "gradient",
    "typography", "input", "select", "checkbox", "toggle", "switch", "footer", "accordion",
    "testimonial", "review", "game", "arcade", "puzzle", "ebook", "course", "tutorial",
    "cheatsheet", "notes", "icon", "dark", "light", "glassmorphism", "saas", "template",
    "component", "kit", "library", "blog", "steacode", "free", "download", "copy",
    "source", "code", "search", "likes", "views", "bookmark", "license", "support",
    "mobile", "install", "pwa", "language", "chinese", "swahili", "isaya", "masika",
    "templates", "components", "kits", "ebooks", "icons", "contacts", "navigation",
  ].forEach((w) => words.add(w));
  return words;
})();

const autocorrectCache = new Map();

/**
 * Correct obvious typos in a query against the site vocabulary.
 * @param {string} raw
 * @returns {{text: string, fixed: boolean}}
 */
export function autocorrect(raw) {
  const input = String(raw || "").trim();
  if (!input || /[\u4e00-\u9fff]/.test(input)) return { text: input, fixed: false };

  const cached = autocorrectCache.get(input);
  if (cached) return cached;

  const tokens = input.split(/(\s+|[.,!?;:]+)/); // keep separators intact
  let fixed = false;
  const out = tokens.map((tok) => {
    const lower = tok.toLowerCase();
    // Only standalone latin words of 4+ chars get corrected.
    if (!/^[a-z][a-z0-9+#-]{3,}$/.test(lower)) return tok;
    if (VOCAB.has(lower)) return tok;
    const maxDist = lower.length >= 7 ? 2 : 1;
    let best = null;
    let bestDist = maxDist + 1;
    for (const w of VOCAB) {
      if (Math.abs(w.length - lower.length) > maxDist) continue;
      const d = editDistance(lower, w);
      if (d < bestDist) { bestDist = d; best = w; if (d === 0) break; }
      else if (d === bestDist && best && w < best) best = w; // stable tie-break
    }
    if (best && bestDist <= maxDist) {
      fixed = true;
      // Preserve the original capitalisation of the first letter.
      return tok === lower ? best : best.charAt(0).toUpperCase() + best.slice(1);
    }
    return tok;
  }).join("");

  const result = { text: out.replace(/\s+/g, " ").trim() || input, fixed };
  if (autocorrectCache.size > 300) autocorrectCache.clear();
  autocorrectCache.set(input, result);
  return result;
}

function scoreKeywords(text, kws) {
  const t = norm(text);
  let score = 0;
  for (const kw of kws) {
    const k = norm(kw);
    if (!k) continue;
    // CJK keywords carry a full word in 2 characters — weight them like a
    // long latin keyword so "怎么搜索" matches instead of falling through.
    const strong = k.length >= 4 || /[\u4e00-\u9fff]/.test(k);
    if (t === k) score += 6;
    else if (t.includes(k)) score += strong ? 3 : 2;
  }
  return score;
}

function pick(locale) {
  return (value) => {
    if (value == null) return "";
    if (typeof value === "string") return value;
    return value[locale] || value.en || Object.values(value)[0] || "";
  };
}

/* ------------------------- intent matchers --------------------------- */

/** Strongest navigation command, if any. */
function matchNav(raw) {
  let best = null;
  let bestScore = 0;
  for (const nav of NAV_INTENTS) {
    const s = scoreKeywords(raw, nav.kw);
    if (s >= 3 && s > bestScore) {
      best = nav;
      bestScore = s;
    }
  }
  const wantsNav = /open|go to|show|take me|where (is|are)|打开|去|带我去|看看|在哪/.test(norm(raw));
  return best && (wantsNav || bestScore >= 6) ? { nav: best, score: bestScore } : null;
}

/** Best FAQ entry, if any. */
function matchFaq(raw) {
  let best = null;
  let bestScore = 0;
  for (const faq of FAQ) {
    const s = scoreKeywords(raw, faq.kw);
    if (s > bestScore) {
      best = faq;
      bestScore = s;
    }
  }
  return best && bestScore >= 3 ? { faq: best, score: bestScore } : null;
}

/**
 * Exact-intent lookup — the dictionary that must be consulted BEFORE any
 * product search. A regex hit is decisive (10 pts); literal phrases add
 * 3–5. Returns the best entry when it clears CONFIRMED_INTENT_SCORE.
 */
function matchIntent(raw) {
  const t = norm(raw);
  if (!t) return null;

  let best = null;
  let bestScore = 0;

  for (const intent of EXACT_INTENTS) {
    let score = 0;
    for (const re of intent.patterns) {
      if (re.test(t)) score += 10;
    }
    for (const kw of intent.keywords) {
      const k = norm(kw);
      if (k && t.includes(k)) score += k.length >= 8 ? 5 : 3;
    }
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }

  return best && bestScore >= CONFIRMED_INTENT_SCORE ? { intent: best, score: bestScore } : null;
}

/** Product nouns — used to tell "show me buttons" from "is everything free?". */
const PRODUCT_NOUN_RE = /\b(button|buttons|btn|card|cards|navbar|navbars|navigation|menu|hero|heroes|section|sections|pricing|table|tables|modal|modals|popup|drawer|form|forms|input|inputs|footer|footers|dashboard|dashboards|template|templates|component|components|icon|icons|kit|kits|game|games|ebook|ebooks|book|books|course|loader|spinner|toast|toggle|switch|background|backgrounds|animation|animations|portfolio|landing|layout|layouts|block|blocks|skeleton|testimonial|banner)\b|按钮|卡片|组件|模板|弹窗|导航|图标|表单|页脚|背景/;

const REQUEST_VERB_RE = /\b(show|showing|find|need|want|looking|browse|open|give|get me|suggest|recommend|any|do you have|got any|is there|are there)\b|找|看看|打开|需要|要|推荐|有没有/;

/** True when the user is asking for products rather than for an answer. */
function isProductRequest(raw) {
  const t = norm(raw);
  const nouns = t.match(PRODUCT_NOUN_RE);
  if (!nouns || !nouns.length) return false;
  // A question like "is everything free?" has no request verb.
  return REQUEST_VERB_RE.test(t);
}

function intentAnswer(intent, locale) {
  const t = pick(locale);
  const out = { text: t(intent.answer) };
  if (intent.chips) out.chips = (intent.chips[locale] || intent.chips.en).map(t);
  if (intent.actions) out.actions = intent.actions.map((a) => ({ ...a, label: t(a.label) }));
  return withFollowUps(out, intent.id, locale);
}

/** Best "find me X" topic route, if any. */
function matchTopic(raw) {
  let best = null;
  let bestScore = 0;
  for (const route of TOPIC_ROUTES) {
    const s = scoreKeywords(raw, route.kw);
    if (s > bestScore) {
      best = route;
      bestScore = s;
    }
  }
  return best && bestScore >= 3 ? { topic: best, score: bestScore } : null;
}

function navAnswer(nav, locale) {
  const t = pick(locale);
  const tabDef = nav.tab ? TABS.find((w) => w.urlTab === nav.tab) : null;
  const out = {
    text: t(tabDef
      ? {
        en: `Opening **${tabDef.label}** now. ${tabDef.what}\n\nAnything else — just ask!`,
        zhCN: `正在为你打开 **${tabDef.label}**。${tabDef.what}\n\n还有别的需要——尽管问！`,
      }
      : { en: "Opening it for you now — one tap away! 👇", zhCN: "马上为你打开——就在下面！👇" }),
    actions: [{ label: t({ en: "Go", zhCN: "前往" }), type: nav.type, tab: nav.tab, url: nav.url }],
  };
  return withFollowUps(out, nav.tab ? `nav:${nav.tab}` : "fallback", locale);
}

function faqAnswer(faq, locale) {
  const t = pick(locale);
  const out = { text: t(faq.answer) };
  if (faq.chips) out.chips = (faq.chips[locale] || faq.chips.en).map(t);
  if (faq.actions) out.actions = faq.actions.map((a) => ({ ...a, label: t(a.label) }));
  return withFollowUps(out, faq.id, locale);
}

function topicAnswer(topic, locale) {
  const t = pick(locale);
  const tabDef = TABS.find((w) => w.urlTab === topic.tab);
  const catText = topic.category ? ` → **${topic.category}**` : "";
  // Short and action-first: the user asked for a thing, the answer is the
  // button that takes them there — not a paragraph about the tab.
  const out = {
    text: t({
      en: `Found it — that's in **${tabDef.label}**${catText}. Opening it for you now 👇`,
      zhCN: `找到了——就在 **${tabDef.label}**${topic.category ? ` → **${topic.category}**` : ""}。马上为你打开 👇`,
    }),
    actions: [{
      label: t(topic.category
        ? { en: `Open ${tabDef.label} → ${topic.category}`, zhCN: `打开${tabDef.label} → ${topic.category}` }
        : { en: `Open ${tabDef.label}`, zhCN: `打开${tabDef.label}` }),
      type: "tab",
      tab: topic.tab,
      category: topic.category || undefined,
    }],
  };
  return withFollowUps(out, `topic:${topic.tab}`, locale);
}

/** Wrap catalog hits into a chat answer with clickable product cards. */
function productAnswer(products, query, locale) {
  const top = products[0];
  const n = products.length;
  const text = locale === "zhCN"
    ? (n === 1
      ? `我找到了 **${top.title}**${top.category ? `（${top.category}）` : ""}——点开就能看预览和源码：`
      : `为你找到 ${n} 个匹配“${query}”的产品——点任意一个直接打开：`)
    : (n === 1
      ? `I found **${top.title}**${top.category ? ` — ${top.category}` : ""}. Open it for the live preview and full source:`
      : `Here are the ${n} closest matches for “${query}” — tap any one to open it:`);

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))].slice(0, 2);
  const chips = categories.length
    ? categories.map((c) => (locale === "zhCN" ? `更多 ${c}` : `More ${c}`))
    : undefined;

  return withFollowUps({ text, products, chips }, "products", locale);
}

/* ---------------- follow-up suggestions ------------------------------ *
 * After EVERY answer the widget shows 5 more questions a user commonly
 * asks next — beginner-first, and every one of them resolves cleanly
 * through the brain (no dead chips). Answers with their own chips (like
 * "More Buttons" after a product search) are topped up to 5.
 * -------------------------------------------------------------------- */

const FOLLOWUP_POOL = {
  en: [
    "Is it really free?",
    "How do I get the code?",
    "What do I get here?",
    "Where are the templates?",
    "Show me hero sections",
    "What are kits?",
    "How do I search for products?",
    "Can I use them in my projects?",
    "How do likes work?",
    "Who made SteaCode?",
  ],
  zhCN: [
    "真的免费吗？",
    "怎么获取代码？",
    "这里能获得什么？",
    "模板在哪？",
    "帮我找 Hero 区",
    "什么是套件？",
    "怎么搜索产品？",
    "可以用在自己的项目里吗？",
    "点赞怎么用？",
    "SteaCode 是谁做的？",
  ],
};

/* Tailored next questions for the most common answers. */
const FOLLOWUP_BY_KEY = {
  free: {
    en: ["How do I get the code?", "What do I get here?", "Can I use them in my projects?", "Show me buttons", "Who made SteaCode?"],
    zhCN: ["怎么获取代码？", "这里能获得什么？", "可以用在自己的项目里吗？", "看看按钮", "SteaCode 是谁做的？"],
  },
  "get-code": {
    en: ["Is it really free?", "How do I sign in?", "What do I get here?", "Show me buttons", "Where are the templates?"],
    zhCN: ["真的免费吗？", "怎么登录？", "这里能获得什么？", "看看按钮", "模板在哪？"],
  },
  "what-is": {
    en: ["Is it really free?", "What do I get here?", "How do I get the code?", "Show me buttons", "Who made SteaCode?"],
    zhCN: ["真的免费吗？", "这里能获得什么？", "怎么获取代码？", "看看按钮", "SteaCode 是谁做的？"],
  },
  author: {
    en: ["What is SteaCode?", "Is it really free?", "What do I get here?", "Show me components", "How do I get the code?"],
    zhCN: ["SteaCode 是什么？", "真的免费吗？", "这里能获得什么？", "看看组件", "怎么获取代码？"],
  },
  "site-map": {
    en: ["Where is the search box?", "How do I sign in?", "How do likes work?", "How do I install the app on my phone?", "What are kits?"],
    zhCN: ["搜索框在哪？", "怎么登录？", "点赞怎么用？", "手机上怎么安装？", "什么是套件？"],
  },
  "tabs-overview": {
    en: ["What do I get here?", "Show me buttons", "Where are the templates?", "What are kits?", "Is it really free?"],
    zhCN: ["这里能获得什么？", "看看按钮", "模板在哪？", "什么是套件？", "真的免费吗？"],
  },
};

function withFollowUps(answer, key, locale) {
  if (!answer) return answer;
  const base = Array.isArray(answer.chips) ? answer.chips.filter(Boolean) : [];
  if (base.length >= 5) return answer;
  const source = FOLLOWUP_BY_KEY[key] || FOLLOWUP_POOL;
  const t = pick(locale);
  const pool = (source[locale] || source.en).map(t);
  const existing = new Set(base.map((c) => norm(c)));
  const extras = pool.filter((c) => !existing.has(norm(c)));
  return { ...answer, chips: [...base, ...extras].slice(0, 5) };
}

/* ------------------------- public brain API ------------------------- */

const WELCOME = {
  en: "Hi! 👋 I'm **Stea**, your steacode assistant. I know everything in this app — components, templates, kits, ebooks, icons and the get-code flow.\n\nAsk me anything, or start with a question below:",
  zhCN: "嗨！👋 我是 **Stea**，你的 steacode 助手。这个应用里的一切我都知道——组件、模板、套件、电子书、图标、获取代码流程……\n\n随便问我，或从下面的问题开始：",
};

/* 10 beginner starter questions — shown as the first thing people see
 * when they open the assistant. Every one resolves cleanly offline. */
const SUGGESTIONS = {
  en: [
    "What is SteaCode?",
    "What do I get here?",
    "Is it really free?",
    "How do I get the code?",
    "Where are the templates?",
    "Where is the navigation menu?",
    "Show me buttons",
    "What are kits?",
    "Can I use them in my projects?",
    "Who made SteaCode?",
  ],
  zhCN: [
    "SteaCode 是什么？",
    "这里能获得什么？",
    "真的免费吗？",
    "怎么获取代码？",
    "模板在哪？",
    "导航菜单在哪？",
    "看看按钮",
    "什么是套件？",
    "可以用在自己的项目里吗？",
    "SteaCode 是谁做的？",
  ],
};

const FALLBACK = {
  en: {
    text: "Hmm, I'm not sure I caught that — but I know *everything* about steacode, so try rephrasing! For example:\n\n• \"How do I get code?\"\n• \"Find me a card component\"\n• \"Open kits\"\n• \"Is everything free?\"",
    chips: { en: ["What can you do?", "What is steacode?", "How do I get code?"], zhCN: ["你能做什么？", "steacode 是什么？", "怎么获取代码？"] },
  },
  zhCN: {
    text: "嗯，我没太听懂——但我了解 steacode 的*一切*，换个说法试试？比如：\n\n• “怎么获取代码？”\n• “帮我找卡片组件”\n• “打开套件”\n• “都免费吗？”",
    chips: { en: ["What can you do?", "What is steacode?", "How do I get code?"], zhCN: ["你能做什么？", "steacode 是什么？", "怎么获取代码？"] },
  },
};

const QUESTION_RE = /^\s*(what|who|whom|whose|how|where|when|why|which|is|are|was|were|do|does|did|can|could|should|will|would|tell me|explain|is it|are they)\b|什么是|怎么|如何|为什么|是否|能不能|可以|介绍/i;

/** Question-shaped text (interrogative opener or a trailing "?"). */
function isQuestion(raw) {
  const t = norm(raw);
  return t.includes("?") || QUESTION_RE.test(t);
}

/**
 * Synchronous brain — answers site questions, navigation and topic routing
 * without touching the network. Used for instant replies and as the base
 * layer under resolveChat().
 *
 * Order: exact intents → navigation → FAQ → topic → fallback.
 *
 * @param {string} raw user message
 * @param {string} locale "en" | "zhCN" | "sw"
 */
/**
 * Belt-and-braces: an answer's `text` must ALWAYS be a plain string before
 * it reaches the widget. Bilingual {en, zhCN} objects are resolved here so
 * a missed pick() can never render as "[object Object]" in the chat.
 */
function ensureTextAnswer(answer, locale) {
  if (!answer || typeof answer.text === "string") return answer;
  return { ...answer, text: pick(locale)(answer.text) };
}

function answerQueryRaw(raw, locale) {
  const t = pick(locale);
  if (!norm(raw)) return null;

  // Typo tolerance runs first — every matcher below sees corrected text.
  const corrected = autocorrect(raw).text;

  const intent = matchIntent(corrected);
  if (intent) return intentAnswer(intent.intent, locale);

  const nav = matchNav(corrected);
  if (nav) return navAnswer(nav.nav, locale);

  const faq = matchFaq(corrected);
  if (faq) return faqAnswer(faq.faq, locale);

  const topic = matchTopic(corrected);
  if (topic) return topicAnswer(topic.topic, locale);

  const fb = FALLBACK[locale] || FALLBACK.en;
  return withFollowUps({
    text: t(fb.text),
    chips: fb.chips ? (fb.chips[locale] || fb.chips.en).map(t) : undefined,
  }, "fallback", locale);
}

export function answerQuery(raw, locale = "en") {
  return ensureTextAnswer(answerQueryRaw(raw, locale), locale);
}

/**
 * Full assistant pipeline (async). Order matters:
 *
 *   1. exact intent dictionary ("is everything free?")  → instant, offline
 *   2. explicit navigation ("open kits")               → instant, offline
 *   3. confident site FAQ ("how do I copy")            → instant, offline
 *   4. question-shaped FAQ hit                         → instant, offline
 *   5. catalog search (natural language)               → product cards
 *   6. weaker FAQ → topic routing → fallback
 *
 * The catalog is ONLY queried when the user is actually asking for a
 * product. Site questions are answered from the dictionary, which is why
 * "Is everything free?" can never return a random product card.
 *
 * @param {string} raw
 * @param {string} locale
 * @param {{search?: (q: string, opts: {locale: string, limit: number}) => Promise<any[]>}} [deps]
 */
async function resolveChatRaw(raw, locale = "en", deps = {}) {
  const t = pick(locale);
  if (!norm(raw)) return answerQuery(raw, locale);

  // Typo tolerance first — "navigtion" becomes "navigation" before any
  // matching or searching, so a misspelled request still lands.
  const fixed = autocorrect(raw);
  const query = fixed.text;
  const text = norm(query);

  const wantsProducts = isProductRequest(query);

  /* A bare category lookup ("pricing", "hero section", "cards") is a search,
   * not a question — even when an FAQ keyword happens to overlap. */
  const bareProductLookup = !isQuestion(query)
    && !wantsProducts
    && String(query).trim().split(/\s+/).length <= 2
    && PRODUCT_NOUN_RE.test(text);

  /* 1. Exact intent dictionary — consulted BEFORE any database search.
   *    A product request only overrides it when the intent match is weak. */
  const intent = matchIntent(query);
  if (intent && (!wantsProducts || intent.score >= 12) && !bareProductLookup) {
    return intentAnswer(intent.intent, locale);
  }

  /* 2. Navigation commands are unambiguous — never cost a request.
   *    "where are the templates?" style questions count as navigation too. */
  const nav = matchNav(query);
  const asksWhere = /where (is|are)|在哪/.test(text);
  if (nav && (nav.score >= 5 || (nav.score >= 3 && asksWhere))) return navAnswer(nav.nav, locale);

  /* 3. Strong site FAQ hit (several keywords, or combined with nav). */
  const faq = matchFaq(query);
  if (faq && !bareProductLookup && (faq.score >= 5 || nav)) return faqAnswer(faq.faq, locale);

  /* 4. A question that the FAQ can answer better than a catalog lookup
   *    ("how much does it cost?"). Bare nouns like "pricing" fall through
   *    to the search below. */
  if (faq && !bareProductLookup && isQuestion(query) && !wantsProducts) return faqAnswer(faq.faq, locale);

  /* 5. Catalog search over the live product database (search the CORRECTED
   *    query so misspellings still hit the index). */
  const search = deps.search;
  if (search) {
    try {
      const products = await search(query, { locale, limit: 6 });
      if (Array.isArray(products) && products.length) {
        return productAnswer(products, String(query).trim().slice(0, 60), locale);
      }
    } catch { /* fall through to the offline layers */ }
  }

  /* 6. Weaker FAQ hit still beats guessing. */
  if (faq && !bareProductLookup) return faqAnswer(faq.faq, locale);

  /* 7. Topic routing → open the right tab. */
  const topic = matchTopic(query);
  if (topic) return topicAnswer(topic.topic, locale);

  /* 8. Fallback. */
  const fb = FALLBACK[locale] || FALLBACK.en;
  return withFollowUps({
    text: t(fb.text),
    chips: fb.chips ? (fb.chips[locale] || fb.chips.en).map(t) : undefined,
  }, "fallback", locale);
}

export async function resolveChat(raw, locale = "en", deps = {}) {
  return ensureTextAnswer(await resolveChatRaw(raw, locale, deps), locale);
}

export function getWelcome(locale = "en") {
  return pick(locale)(WELCOME);
}

export function getSuggestions(locale = "en") {
  const list = SUGGESTIONS[locale] || SUGGESTIONS.en;
  return list.map(pick(locale));
}
