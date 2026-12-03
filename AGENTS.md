# AGENTS.md — Winki Landing Page

Winki 的小而美产品营销站点。基于 **AstroWind** 模板演化而来，使用 **Astro 5 + Tailwind CSS 3** 构建的静态展示站。

---

## 项目定位

- 产品：Winki（Chronicle、MeowTalkie、Photo Swipe Cleaner、Aesthetic Calculator、Focus One、Flip Timer 等）
- 站点用途：品牌落地页、产品二级页、博客、Privacy / Terms / Contact 等辅助页面
- 部署目标：`winki.win`，`output: 'static'`

---

## 技术栈

| 层级     | 主要依赖                                         |
| -------- | ------------------------------------------------ |
| 框架     | Astro 5.x                                        |
| 样式     | Tailwind CSS 3.4、@tailwindcss/typography        |
| 内容     | Markdown / MDX、Astro Content Collections        |
| 图标     | astro-icon（Iconify: tabler / flat-color-icons） |
| SEO      | @astrolib/seo                                    |
| 分析     | GA4 标准异步加载（收数需后台核验）               |
| 字体     | @fontsource-variable/inter                       |
| 构建增强 | astro-compress、sitemap                          |

---

## 常用命令

```bash
npm install          # 安装依赖
npm run dev          # http://localhost:4321
npm run build        # 构建到 ./dist
npm run preview      # 预览生产构建
npm run check        # astro check + eslint + prettier
npm run fix          # eslint --fix + prettier -w
```

## 部署流程

1. 本地修改代码，`git push` 到 GitHub（main 分支）
2. Cloudflare Pages 自动检测到推送，拉取代码
3. Cloudflare 自动执行 `npm run build`，产出 `./dist/`
4. 构建产物自动部署到 `https://winki.win`

---

## 项目结构

```
/
├── public/                     # 静态资源（favicon、robots.txt 等）
├── src/
│   ├── assets/                 # 图片、样式（tailwind.css）
│   ├── components/
│   │   ├── widgets/            # 页面级区块组件（Hero/Features/Content/FAQs...）
│   │   ├── common/             # 通用组件（Header/Footer/Image/Metadata...）
│   │   └── blog/               # 博客组件
│   ├── content/config.ts       # Content collection schema
│   ├── data/post/              # 博客文章（.md / .mdx）
│   ├── layouts/                # PageLayout / Layout / MarkdownLayout
│   ├── pages/                  # Astro 路由
│   │   ├── index.astro         # 首页
│   │   ├── homes/*.astro       # 各产品落地页
│   │   ├── [...blog]/          # 博客列表/分类/标签/分页
│   │   ├── contact.astro
│   │   ├── travel-china.astro
│   │   ├── terms.md / privacy.md
│   │   └── 404.astro
│   ├── utils/                  # 工具函数
│   ├── config.yaml             # 站点全局配置
│   └── navigation.ts           # 顶部导航 & 页脚配置
├── vendor/integration/         # Astrowind 自定义集成，不要把这里的逻辑当普通业务代码修改
├── astro.config.ts
├── tailwind.config.js
├── eslint.config.js
└── .prettierrc.cjs
```

---

## 关键约定

### 1. 路径别名

项目使用 `~/*` 映射到 `src/*`：

```astro
import Layout from '~/layouts/PageLayout.astro'; import {getPermalink} from '~/utils/permalinks';
```

不要改动 `tsconfig.json` 中的 `paths`，也不要新增与 `~/` 冲突的别名。

### 2. 配置驱动

全局配置集中在 `src/config.yaml`，并通过 `vendor/integration` 在构建时注入为虚拟模块 `astrowind:config`：

```ts
import { SITE, APP_BLOG, I18N, METADATA, UI, ANALYTICS } from 'astrowind:config';
```

修改站点名称、SEO 默认值、博客路径、主题模式等，优先改 `src/config.yaml`，而不是到处硬编码。

### 3. 路由与链接

- 页面级组件在 `src/pages/` 中按文件路径生成路由。
- 内部链接使用 `~/utils/permalinks`：
  - `getPermalink('/homes/chronicle')` → 页面
  - `getBlogPermalink()` → 博客首页
  - `getAsset('/rss.xml')` → 资源链接
- `src/navigation.ts` 中的 `headerData` / `footerData` 会自动处理链接生成。

### 4. 页面编写

典型页面结构：

```astro
---
import Layout from '~/layouts/PageLayout.astro';
import Hero2 from '~/components/widgets/Hero2.astro';
import Features3 from '~/components/widgets/Features3.astro';

const metadata = {
  title: 'Page Title',
  description: 'Page description for SEO.',
};
---

<Layout metadata={metadata}>
  <Hero2 ... />
  <Features3 ... />
</Layout>
```

- `PageLayout` 会自动注入 `Header` 和 `Footer`；如需自定义 `Header`，使用 `<Fragment slot="header">` 覆盖。
- 各 widget 组件接受 `items`、`title`、`subtitle`、`tagline` 等 props，优先用数据驱动，不要在里面写死业务文案。

### 5. 博客

- 博客目录：`src/data/post/`
- Schema：`src/content/config.ts`
- Frontmatter 字段：`title`、`excerpt`、`image`、`category`、`tags`、`author`、`publishDate`、`updateDate`、`draft`、`metadata`
- 构建时会自动计算 readingTime。
- 博客路由相关逻辑放在 `src/utils/blog.ts` / `src/pages/[...blog]/` 中。

### 6. 图标

使用 `astro-icon`，通过 `tabler:*` 或 `flat-color-icons:*`：

```astro
<Icon name="tabler:calendar" class="w-5 h-5" />
```

如需新增图标集，修改 `astro.config.ts` 中 `icon.include`。

### 7. 图片

- 项目内图片：`~/assets/images/...`，通过 `src/components/common/Image.astro` 引入。
- 外部图片：`https://cdn.pixabay.com` 与 `images.unsplash.com` 已放行。
- 使用 `unpic` + `sharp` 处理优化。

### 8. 样式

- Tailwind 配置：`tailwind.config.js`
- 自定义 CSS 变量：`src/components/CustomStyles.astro`
- 主题模式：`ui.theme: 'system'`（默认跟随系统），支持 `dark:` 变体。
- 颜色通过 CSS 变量 `--aw-color-*` 注入，避免在业务代码中直接写死品牌色。

### 9. Sitemap & SEO

- 构建时自动生成 `dist/sitemap-index.xml` 和 `dist/sitemap-0.xml`（通过 `@astrojs/sitemap` 插件）。
- sitemap 配置在 `astro.config.ts` 中，过滤规则也在那里：
  - 排除了 `/tag/*`、`/landing/*` 等薄内容页面
- `public/robots.txt` 中声明了 `Sitemap: https://winki.win/sitemap-0.xml`
- Google Search Console 中提交该 URL 帮助发现页面，不保证收录
- 保留 `trailingSlash: true` 和图片 endpoint `/_image/`；内部链接、canonical、sitemap 指向最终规范 URL。Google 能处理 301/308
- 演示路由规则在 `src/utils/seo-policy.ts`：noindex、排除 sitemap、无占位软件 schema；About 是真实页面

---

## 代码规范

- Prettier：`printWidth: 120`，`singleQuote: true`，`semi: true`，`trailingComma: 'es5'`
- ESLint：@eslint/js + typescript-eslint + eslint-plugin-astro
- 提交前运行 `npm run check`，确认无类型 / lint / 格式问题
- Astro 组件中避免混入非必要客户端 JS；站点以静态内容为主

---

## 注意事项

- `vendor/integration/` 是 Astrowind 的核心集成逻辑（配置加载、虚拟模块、robots.txt 自动化）。如非必要，不要改动。
- 站点 `site` 配置在 `astro.config.ts` 和 `src/config.yaml` 中都有定义；以 `src/config.yaml` 为准（由 integration 最终注入到 Astro 配置中）。
- 博客 permalink 为 `/%slug%`，即文章直接挂在根路径下，修改前请评估对 SEO 的影响。
- GA4 ID 在 `src/config.yaml`，加载与单次初始化在 `Analytics.astro`，页面及转换事件在 `ConversionEvents.astro`。使用标准异步加载，不启用 Partytown；客户端回退测试发现过代理错误。后台需核验增强型衡量的历史记录页面浏览设置，避免与显式 `page_view` 重复。
- **全站埋点表：`docs/analytics_events.md` 是 GA4 事件的唯一登记处**。新增事件/参数必须先登记再实现；实现收口统一在 `ConversionEvents.astro` 的 `track()` helper（自动附 `source_page`）。商店链接点击复用 `download_click` + UTM 参数，不另造事件。
- 当前产品为九款：AiTrans 与 VocalTrans 是开发者确认的独立 App，不得合并或互相重定向。
- 软件与 FAQ schema 已存在；普通 App 站不承诺 FAQ 富结果。评分、价格、功能必须有真实来源；未知价格不默认填 0。
- SEO 状态以 `docs/seo_remediation_todo_2026_10_23.md` 为准；2026-10-23 诊断是历史基线，不重复执行已验收项。

---

## 扩展建议

- 新增产品落地页：在 `src/pages/homes/` 下新建 `.astro`，参考真实 `aitrans.astro`，同步 `src/data/apps.ts`、导航与 SEO 测试的产品清单。不要复制可索引模板。使用 `getCanonical` 处理 SEO URL；`AppDownload` 有 URL 输出 a，有 QR 提供独立按钮，无入口不显示。
- 新增博客文章（内容生产工作流，务必按此链路）：
  1. **看进度**：打开 `docs/CONTENT-TRACKER.md`（进度看板）看哪些素材已给、哪些博文待写。
  2. **收素材**：按 `docs/素材模板/` 里对应类型的模板（用户故事/开发者思考/对比/教程/场景/榜单/版本更新）让开发者填空，收集真实体验、数据、截图——这是 E-E-A-T 的来源，不可用 AI 编造。
  3. **产出**：素材齐后，用 `seo-writing` + `zac-seo` 技能把素材组织成英文博文，内链到对应落地页（Hub-Spoke）。在 `src/data/post/` 新建 `.mdx`/`.md`，填写 frontmatter（含 metadata）。
  4. **发布前的质量门**：对照 `docs/BLOG-CHECKLIST.md` 自查（内容层面）；发布后在 `CONTENT-TRACKER.md` 打勾。
  - 排期参考：`docs/CONTENT-CALENDAR.md`；整体体系见 `docs/seo-growth-architecture.md`。
- 调整站点信息：编辑 `src/config.yaml`，必要时同步 `src/layouts/Layout.astro` 和 SEO metadata。
