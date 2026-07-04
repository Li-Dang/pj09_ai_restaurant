# 店长AI助手 (Shopkeeper AI Assistant) Pro版 Demo

> 拍张照，点一下，自动生成抖音视频、朋友圈文案和海报。

实体商家AI营销Agent，跨平台Demo版。基于React Native (TypeScript) + FastAPI + LangGraph。

## 技术架构

| 模块 | 技术选型 | 说明 |
|------|---------|------|
| 前端/客户端 | React Native (Expo SDK 57) + TypeScript + Reanimated | 跨平台，一套代码输出Android APK和微信小程序 |
| 后端服务 | Python + FastAPI + LangGraph | Agent工作流编排 |
| 异步任务 | Celery + Redis | 视频合成等耗时操作 |
| 视频合成 | FFmpegKit (客户端本地) | 图片拼接、运镜、字幕、BGM |
| AI文案 | Kimi (Moonshot) | 长文本营销文案生成 |
| AI视觉 | Qwen-VL (阿里云百炼) | 图片内容分析 |
| 图片优化 | 阿里云图像增强API | 自动修复画质 |

## 项目结构

```
pj09/
├── mobile/                    # React Native 前端
│   ├── App.tsx               # 应用入口
│   ├── src/
│   │   ├── screens/          # 页面
│   │   │   └── HomeScreen.tsx
│   │   ├── components/       # 组件
│   │   │   ├── SceneSelector.tsx    # 场景选择器
│   │   │   ├── ImagePickerGrid.tsx  # 图片选择网格
│   │   │   ├── LoadingOverlay.tsx   # 加载动画
│   │   │   ├── ResultCard.tsx       # 结果展示卡片
│   │   │   ├── VideoPreview.tsx     # 视频预览
│   │   │   └── SettingsModal.tsx    # 服务器设置
│   │   ├── services/         # API服务
│   │   ├── utils/            # 工具函数 (FFmpeg, 图片)
│   │   ├── types/            # TypeScript类型
│   │   └── constants/        # 常量配置
│   └── app.json
├── backend/                   # FastAPI 后端
│   ├── main.py               # 服务入口
│   ├── app/
│   │   ├── agent/graph.py    # LangGraph Agent工作流
│   │   ├── api/routes.py     # API路由
│   │   ├── models/schemas.py # Pydantic模型
│   │   ├── services/         # AI服务
│   │   │   ├── vlm.py        # Qwen-VL视觉分析
│   │   │   ├── copywriter.py # Kimi文案生成
│   │   │   └── image_enhance.py # 图片优化
│   │   └── tasks.py          # Celery异步任务
│   ├── Dockerfile
│   └── requirements.txt
└── docker-compose.yml        # Docker部署配置
```

## 快速开始

### 环境要求

- Node.js >= 18
- Python >= 3.11
- Redis (可选，异步任务需要)

### 1. 启动后端

```bash
cd backend

# 安装依赖
pip install -r requirements.txt

# 配置环境变量 (可选，不配置则使用降级模式)
cp .env.example .env
# 编辑 .env 填入API Key

# 启动服务
uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# (可选) 启动Celery Worker
celery -A app.tasks worker --loglevel=info
```

### 2. 启动前端

```bash
cd mobile

# 安装依赖
npm install

# 启动Expo开发服务器
npx expo start

# 扫码或按 'a' (Android) / 'w' (Web) 运行
```

### 3. Docker部署

```bash
cp backend/.env.example backend/.env
# 编辑 backend/.env 填入API Key
docker-compose up -d
```

## 核心工作流

```
[用户拍照/选图] → [选择场景(新品/促销/节日)]
    → [可选语音备注] → [一键生成]
    → [云端LangGraph Agent处理]
        ├── 节点1: Qwen-VL 图片分析
        ├── 节点2: Kimi 文案生成
        ├── 节点3: 阿里云 图片优化
        └── 节点4: 任务分发 (默认返回图片序列)
    → [客户端FFmpegKit本地合成视频]
        ├── 图片拼接 + 转场特效
        ├── 字幕叠加
        └── BGM合成
    → [预览 + 保存到相册]
```

## 容错与降级机制

| 场景 | 降级策略 | 设计说明 |
|------|---------|---------|
| 网络超时 (30s) | 前端自动切换本地备用逻辑 | API不可达时直接走本地模板 |
| VLM API不可用 | 使用本地图片分析模板 | 方案原定"本地OCR"，经评估OCR包体积大(30MB+)且对菜品图识别率低，改为模板降级更务实 |
| Kimi API不可用 | 使用预设行业文案模板 | 三个场景各有独立模板，保证内容下限 |
| 图片优化不可用 | 直接使用原图 | 降级无感知 |
| 视频合成失败 | 提示重试，展示通用结果 | - |

## 视频生成策略

| 模式 | 技术 | 用户 | 成本 | 说明 |
|------|------|------|------|------|
| 伪视频（默认） | 客户端FFmpegKit本地合成 | 100%用户 | 免费 | 图片拼接+转场+字幕+BGM |
| 真·AI视频（彩蛋） | 可灵API云端生成 | VIP/隐藏触发 | 3元/次 | 需配置 KLING_API_KEY + KLING_ENABLED=true |

后端已预留 `app/services/real_video_gen.py` 接口和 `/api/easter-egg/kling-video` 彩蛋入口，验证架构扩展性。商业化时取消 Mock 注释即可接入真实可灵API。

## 合规说明

- Demo阶段：个人主体，内部测试，无需备案
- 商业化阶段：需注册公司、ICP备案、算法备案

## License

MIT
