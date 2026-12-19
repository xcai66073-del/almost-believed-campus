# 课程活动匿名统计

目标项目为 yvzfylomqofdwktqdpcl。原 GitHub Pages 网站继续使用原网址和二维码。首次接入时从新活动编号开始统计，旧演示记录仍在原浏览器，不导入正式活动。

## 配置两步

1. 在 [本项目 SQL Editor](https://supabase.com/dashboard/project/yvzfylomqofdwktqdpcl/sql/new) 新建查询，复制 supabase/schema.sql 全文并运行。脚本使用事务，可重复运行。它在 campus_ad 内建表、创建管理员视图，并在 public 内建立仅服务端可调用的写入函数。保持 campus_ad 为非公开 schema。
2. 在 [本项目 Edge Functions](https://supabase.com/dashboard/project/yvzfylomqofdwktqdpcl/functions) 选择通过编辑器部署，函数名填 record，将 supabase/functions/record/index.ts 全文作为 index.ts 部署。在 record 的设置中关闭 Verify JWT（部分界面写作 Verify JWT with legacy secret），保存。函数使用平台注入的服务端环境变量。无需填写自定义 Secrets。也可以在已登录 Supabase CLI 的项目目录运行下列命令。

```sh
supabase functions deploy record --project-ref yvzfylomqofdwktqdpcl --no-verify-jwt
```

完成后只需要告知“SQL 已执行，record 已部署”。不要分享密钥、数据库密码或浏览器会话令牌。正式发布前可用独立的测试编号向函数写入，确认回执和管理端测试记录，再向原仓库 main 提交本次修改。发布后用测试入口复测。普通网址对应 course-live-v1，带 ?mode=test 的网址对应 course-test-v1，两者也分别保存本地进度。打开时请保留测试参数。原 Sites 站点继续使用原有配置。

## 会话和写入

点击开始生成随机 UUID 和单独的 256 位随机写入令牌。首次入库后，数据库只保留令牌摘要。每次更新同时验证令牌、会话和活动。函数只接受本站来源的 JSON POST，验证字段、类型、步骤和 4096 字节上限。数据库串行处理同一会话的更新，限制全活动合计每分钟 600 次有效请求、每会话每分钟 100 次写入。公开入口可能产生自动化虚构会话；课程汇报应使用会话数。CORS 只检查来源，不作为会话凭证。

开始、进入剧情、明确确认决定、到达公益页、答题和评分均发起同步。单纯浏览和返回不计为决定。首次选择与最终风险在确认时锁定。重做产生新会话。离线时保留每轮待发送快照，联网、刷新或点击状态栏时重试。清除浏览器数据会丢失尚未同步的记录。服务器确认该次写入的编号和版本后才提示同步成功。

## CSV 与指标

在 SQL Editor 选中 supabase/statistics.sql 的第一条查询运行，查看汇总。选中第二条查询运行，使用结果区的导出 CSV。默认筛选 course-live-v1；验收改用 course-test-v1。管理员明细包含匿名编号、开始和接收时间、两篇的进入状态、首次路径、最终风险、完成状态、结尾、理解题及星级。

- 开始数为数据库实际收到的会话数。到达结尾数按进入公益提醒与评价页计算。完成率的分母为开始数。
- 反馈数为至少回答理解题或给出星级的会话数，同时填写两项只算一次。
- 两篇风险比例分别以各篇已确认最终决定的会话为分母。未决定保留为空。模拟风险选择率不能推断真实受害率。
- 理解题正确率按实际答题数计算，B 为正确答案。满意度按实际评分数计算。无样本的比例和均值为空。
- 导出视图排除令牌及其摘要。analytics 表不提供玩家端读取接口。

## 配置后验收

在两个独立浏览器存储环境（例如手机和电脑）打开 https://xcai66073-del.github.io/almost-believed-campus/?mode=test 。以查询前后的增量为准。

1. A 开始后浏览票务再返回，保持未确认。B 完成两篇，进入公益结束页并答 B、评 4 星。两端均等待云端确认。
2. 管理员执行测试活动的两条查询。应新增两行不同匿名编号，开始 +2，结尾 +1，反馈 +1；A 的票务最终风险应为空。正式活动计数应不受影响。
3. A 断网确认一项决定，刷新后恢复连接，点击同步重试。数据库应更新 A 的同一行，首次决定保持不变。B 重做应产生新编号。
4. 验收后分享不带测试参数的原网址。更换设备会创建独立会话，同一人重做也会增加会话数。
