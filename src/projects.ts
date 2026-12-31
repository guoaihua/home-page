export const profile = {
  name: '子明',
  verse: '星垂平野阔，月涌大江流。',
  tagline: 'CREATIVE DEVELOPER',
  description: '这里放着我做的网站、工具和交互实验。',
  about:
    '我是子明。最近在做 Docker Manager，把容器监控、日志和集群管理放进一个桌面应用。',
}

export const projects = [
  {
    title: 'Docker Manager',
    description:
      '在一个桌面应用里管理本地 Docker 和远程 Swarm 集群。查看资源趋势、追踪实时日志，也能调整服务副本或回滚版本。',
    tags: ['Docker Swarm', 'Electron', 'React', 'NestJS'],
    cover: 'covers/docker-manager.png',
    alt: 'Docker Manager 的 Swarm 集群概览，显示节点就绪情况和服务总数',
    url: 'https://github.com/guoaihua/docker-manager',
  },
]
