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

已有项目源码时，在项目根目录执行以下命令。Docker 构建阶段自动安装依赖和编译，最终镜像内含 Nginx 及页面资源。无需在宿主机创建目录或挂载 dist。

```sh
docker compose up -d --build
docker compose ps
curl -I http://127.0.0.1:8080/
```

源码更新后重复第一条命令。默认对外发布 8080 端口，可在已有 .env 中设置 MI_LAB_PORT=8088，或使用 MI_LAB_PORT=127.0.0.1:8080 仅供本机反向代理使用。

### 本地构建，服务器只加载镜像

先在服务器执行 `uname -m` 确认架构。在开发机项目目录选择一条命令即可。

```sh
# x86_64
npm run pack:deploy
# aarch64 / arm64
TARGET_ARCH=arm64 npm run pack:deploy
```

将生成的 mi-lab-amd64.tar 或 mi-lab-arm64.tar 和 compose.yaml 上传到服务器同一位置。两个架构的镜像都使用 mi-lab:latest 标签，只加载匹配架构的那一份。以下以 x86_64 为例。

```sh
docker load -i mi-lab-amd64.tar
docker compose up -d --no-build
```

更新时重新导入新包，再执行 `docker compose up -d --no-build --force-recreate`。若从旧版挂载 dist 的部署迁移，请同时替换旧 compose.yaml，在原 Compose 项目位置执行。镜像已包含全部静态资源。

## Docker Swarm 部署

使用 stack.yml 和预构建镜像。在 Swarm Manager 上执行部署命令。默认 1 个副本，使用 ingress 发布 8080 端口。可在执行前设置 `export MI_LAB_PORT=8088`。若已运行旧版服务，先确认发布端口没有冲突。

### 单节点离线部署

把与服务器架构对应的镜像 tar 和 stack.yml 放到已有目录。以下适用于 x86_64。ARM64 请改用 mi-lab-arm64.tar。

```sh
docker load -i mi-lab-amd64.tar
docker tag mi-lab:latest mi-lab:v1
MI_LAB_IMAGE=mi-lab:v1 docker stack deploy --resolve-image never -c stack.yml mi-lab
docker stack services mi-lab
docker service ps mi-lab_web --no-trunc
```

显示 1/1 后访问宿主机的 8080 端口。更新时重新加载镜像，使用新的标签（例如 v2），再用对应的 MI_LAB_IMAGE 重复部署，以触发滚动更新并保留旧标签用于回滚。回滚命令为 `docker service rollback mi-lab_web`。

### 多节点部署

推荐使用所有可调度节点均能拉取的镜像仓库。以下地址和版本需按实际情况替换。混合架构集群请发布支持相应架构的多平台镜像。

```sh
export MI_LAB_IMAGE=registry.example.com/team/mi-lab:v1
# 构建机
docker buildx build --platform linux/amd64,linux/arm64 -t "$MI_LAB_IMAGE" --push .
# Manager 端也要设置同一个 MI_LAB_IMAGE，私有仓库需先登录
docker stack deploy --with-registry-auth -c stack.yml mi-lab
docker stack services mi-lab
```

没有仓库时，在每个可调度节点分别加载对应架构的 tar 并打上同一版本标签，只在 Manager 执行一次带 --resolve-image never 的部署命令。
