# Howtimeflow 📝

**Howtimeflow** 是一款极简的日记应用，帮助你记录每日点滴，并回顾往年今日的情绪与要事。

无论是开心的瞬间、平淡的日常，还是值得铭记的思考，这里都是你心灵的栖息地。

## ✨ 主要功能

- **每日回顾 (Daily View)**
  - 记录当天的心情、文字内容、标签。
  - 支持上传图片和视频，留存美好瞬间。
  - 自动展示“往年今日”的历史记录，让你与过去的自己对话。
  - 支持添加评论，对自己或他人的日记进行互动（如部署为多用户版）。

- **多视图支持**
  - 📅 **日历视图 (Calendar)**：概览每月的记录情况，一目了然。
  - 📝 **列表视图 (List)**：按时间顺序查看所有日记，支持搜索和筛选。
  - 🖼️ **图库模式 (Gallery)**：以精美的瀑布流形式展示所有上传的媒体文件。
  - 📊 **数据看板 (Dashboard)**：可视化统计总篇数、字数、心情分布及热门标签。

- **时间穿梭 (Time Shuttle)**
  - 随机回顾一篇过去的日记，重温旧时光的惊喜。

- **数据安全与导出**
  - 支持将所有日记数据导出为 JSON 文件，确保数据掌握在自己手中。
  - 双模式存储设计，适应不同部署环境。

## 🛠️ 技术栈

- **前端框架**：[React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **构建工具**：[Vite](https://vitejs.dev/)
- **样式方案**：[TailwindCSS](https://tailwindcss.com/)
- **动画效果**：[Framer Motion](https://www.framer.com/motion/)
- **图表库**：[Recharts](https://recharts.org/)
- **图标库**：[Lucide React](https://lucide.dev/)
- **后端 (可选)**：Express + Better-sqlite3 (仅在本地全栈模式下使用)

## 🚀 快速开始

### 本地开发 (Local Development)

1. **克隆仓库**
   ```bash
   git clone https://github.com/your-username/howtimeflow.git
   cd howtimeflow
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **启动开发服务器**
   ```bash
   npm run dev
   ```
   访问 `http://localhost:5173` 即可使用。在开发环境下，应用默认尝试连接本地后端 API。

### 部署到 GitHub Pages (Static Deployment)

本项目已针对 GitHub Pages 进行了优化，支持纯前端模式运行。

1. **配置**
   项目已内置 `gh-pages` 部署脚本。

2. **部署**
   ```bash
   npm run deploy
   ```
   该命令会自动构建项目 (`npm run build`) 并将 `dist` 目录推送到远程仓库的 `gh-pages` 分支。

3. **访问**
   部署完成后，在 GitHub 仓库的 **Settings -> Pages** 中查看你的站点地址。

## ⚠️ 数据存储说明

本项目支持两种数据存储模式，自动根据环境切换：

1.  **LocalStorage 模式 (推荐用于 GitHub Pages)**
    -   **适用场景**：静态部署，无需后端服务器。
    -   **数据位置**：浏览器的 LocalStorage。
    -   **注意**：
        -   数据保存在用户浏览器中，清除缓存会导致数据丢失。
        -   图片/视频会转换为 Base64 字符串存储，建议上传较小的文件 (< 2MB) 以免超出浏览器存储限制。
        -   **强烈建议定期使用“导出数据”功能备份您的日记。**

2.  **API 模式 (需要后端支持)**
    -   **适用场景**：本地开发或部署了 Node.js 后端的服务器。
    -   **数据位置**：SQLite 数据库 (`diary.db`) 和 `uploads/` 文件夹。
    -   **优势**：支持大文件上传，数据持久化更稳定。

## 📄 许可证 (License)

Copyright (c) 2026 Jie.W

本项目采用 **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)** 许可证。

这意味着：
- ✅ **您可以**：自由复制、分发、修改和展示本项目的代码。
- ❌ **您不可以**：将本项目或其衍生作品用于任何**商业用途**（包括但不限于销售、作为商业产品的一部分、或通过广告获利）。
- ℹ️ **署名**：在使用或分发时，必须保留原作者署名 (**Jie.W**) 及本许可声明。

如有商业合作需求，请联系作者获得授权。

---

**Developed by Jie.W** | March 2026
Designed with ❤️ for capturing memories.
