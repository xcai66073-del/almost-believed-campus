# GitHub Pages 部署

本项目使用原生 JavaScript 模块，构建时将 index.html 和 src 复制到 dist。入口和模块使用相对路径，适用于仓库子路径。剧情进度由浏览器本地状态管理。

1. 在 GitHub 创建空的公开仓库，默认分支使用 main。将解压后的项目文件提交到 main，确保 index.html、src、package.json 和 .github/workflows/pages.yml 位于正确层级。使用 Git 上传可包含隐藏目录 .github。
2. 在仓库 Settings → Pages → Build and deployment → Source 选择 GitHub Actions。
3. 在 Actions → Publish campus website → Run workflow 选择 main 并运行。之后推送到 main 会自动测试、构建并发布。
4. 从成功的 deploy 任务打开 github-pages 环境链接，刷新首页并进入任一情景验证。该次运行的 Artifacts 下可下载 github-pages-qr，解压后即为新网址对应的 PNG。
5. deliverables 中已有的网址和二维码属于之前的 Sites 发布。正式版通过 Supabase 保存匿名结果。发布前按 SUPABASE.md 配置并验收；本地打开仍使用演示模式。

本地运行使用 npm run dev，测试使用 npm test，构建使用 npm run build。仅 dist 作为 Pages 网站内容发布。
