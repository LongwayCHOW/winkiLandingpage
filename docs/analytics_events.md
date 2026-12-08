# 全站 GA4 埋点表（唯一登记处）

> 约定：新增任何 GA4 事件/参数，**先在本表登记，再实现**。实现收口统一在 `src/components/common/ConversionEvents.astro` 的 `track()` helper（自动附加 `source_page`）。事件名用 snake_case；跨 Astro 客户端导航已由 `astro:page-load` 处理，页面级事件优先用事件委托或自定义 DOM 事件。
>
> 商店链接点击**不要另造事件**——`download_click` 已全局捕获所有 App Store / Google Play 链接，转化归因靠链接上的 UTM 参数（App Store Connect 营销活动链接 / Play Console 归因报表回收）。

## 已上线事件

| 事件                 | 触发点                       | 关键参数                                                                                       | 实现位置                                         |
| -------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `page_view`          | 每次页面加载（含客户端导航） | `page_location`、`page_title`、`page_referrer`                                                 | ConversionEvents.astro                           |
| `download_click`     | 点击任何商店链接             | `app_id`、`platform`(ios/android)、`placement`(download_card/content_link)、`destination_host` | ConversionEvents.astro（全局点击委托）           |
| `product_page_click` | 点击站内 `/homes/*` 链接     | `app_id`、`placement`(main/navigation)                                                         | ConversionEvents.astro                           |
| `support_click`      | 点击 mailto 链接             | `page_type`(product/other)                                                                     | ConversionEvents.astro                           |
| `qr_reveal`          | 二维码展开                   | `app_id`、`platform`                                                                           | ConversionEvents.astro（监听 `winki:qr-reveal`） |

## Free Tools — Task Starter（计划中，上线后移入上表）

| 事件                  | 触发点                    | 关键参数                                          |
| --------------------- | ------------------------- | ------------------------------------------------- |
| `tool_view`           | 进入 /tools/task-starter/ | `tool`='task-starter'                             |
| `decompose_submit`    | 点击「拆给我看」          | `match_category`(命中类 id / `none`)、`input_len` |
| `email_submit`        | 邮箱提交                  | `ok`(true/false)、`reason`(失败原因)              |
| `share_card_download` | 生成分享图                | `tool`='task-starter'                             |
| `rate_limited`        | 触发本地频控提示          | `tool`='task-starter'                             |

（商店 CTA 复用 `download_click`，UTM：`utm_source=free_tool&utm_medium=web&utm_campaign=task_starter&utm_content=chronicle/focus_one`）

## Free Tools — Pet the Cat（已登记，随页面一起上线）

| 事件                  | 触发点                             | 关键参数                                                           |
| --------------------- | ---------------------------------- | ------------------------------------------------------------------ |
| `tool_view`           | 进入 /tools/pet-the-cat/           | `tool`='pet-the-cat'                                               |
| `cat_pet_session`     | 完成一次抚摸（按下到抬起位移足够） | `cat`(marmalade/mochi/sesame/miso/nimbus/latte)、`seconds`(会话秒) |
| `cat_switch`          | 切换猫                             | `cat`                                                              |
| `purr_toggle`         | 开关呼噜声                         | `on`(true/false)                                                   |
| `email_submit`        | 提交邮箱（把链接发给自己转发）     | `ok`(true/false)、`reason`(失败原因)                               |
| `share_card_download` | 生成分享图                         | `tool`='pet-the-cat'                                               |

（MeowTalkie CTA 复用 `download_click`，UTM：`utm_source=free_tool&utm_medium=web&utm_campaign=pet_the_cat&utm_content=meowtalkie`）

## 修订记录

- 2026-12-02 / 初版 / 收录现有 5 个事件；登记 Task Starter 计划事件
- 2026-12-06 / 登记 Pet the Cat 事件（复用 `tool_view`、`share_card_download`）
