# 子明

用 Vite、TypeScript 和 Three.js 制作的作品集首页。当前展示 Docker Manager，点击卡片打开项目的公开 GitHub 仓库。

## 本地开发

在项目目录使用 Node 22.22.3。已安装 nvm 时可运行 `nvm use` 读取 .nvmrc。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址。生成静态站点并本地预览可运行以下命令。

```sh
npm run build
npm run preview
```

将 dist 中的内容放到静态服务器即可部署。直接双击查看首页时请用另附的 MI-LAB.html。该文件内嵌本次构建的资源，修改源码不会同步更新它。访问外部演示需要联网。

## 替换内容

编辑 `src/projects.ts`。profile 控制品牌、标题、简介和关于内容。projects 数组控制卡片顺序、名称、简介、封面和目标网址。每个作品可设置 tags 标签和 alt 图片说明。图片放在 `public/covers/`，推荐 16∶9。cover 填写相对路径，如 `covers/demo.webp`，url 填写完整 HTTPS 地址。替换作品后也请更新 about 和页面描述。

## 交互

- 右上角波形图标可暂停和恢复背景。开启减少动态效果或设备不支持 WebGL 2 时使用静态背景。
- 触摸时邻近粒子缓慢靠拢，松开或滚动时释放。原生链接支持键盘聚焦和回车打开。
- 修改 `src/network.ts` 中的 reach、join 可调整吸附范围和最大连线距离。吸附系数为 3.75，指针停稳时约 0.8 秒完成 95% 的聚拢位移。
- Three.js 的许可证见 `public/THREE-LICENSE.txt`。

## Docker Compose 部署

开发机安装依赖后运行 `npm run pack:deploy`。上传根目录生成的 `mi-lab-compose.tar.gz`，包内包含 compose.yaml 和 dist/。服务器安装 Docker 和 Compose 即可，无需 Node.js。

在服务器的站点目录中执行以下命令。

```sh
tar -xzf mi-lab-compose.tar.gz
docker compose up -d
docker compose ps
curl -I http://127.0.0.1:8080/
```

默认发布宿主机 8080 端口。可在 compose.yaml 同目录的 .env 文件中设置 `MI_LAB_PORT=8088`，然后运行 `docker compose up -d`。若仅供宿主机反向代理访问，可设为 `MI_LAB_PORT=127.0.0.1:8080`。

更新时在原目录解压新包并再次执行 `docker compose up -d`。容器只读挂载 dist/，原地覆盖静态文件即可生效。停止并删除本站容器使用 `docker compose down`。
