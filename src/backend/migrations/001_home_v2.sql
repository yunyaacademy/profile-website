-- 单人主页。分行简介、段落和每张卡片的三张配图均按前端展示顺序保存。
CREATE TABLE home_profile (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    name text NOT NULL,
    english_name text NOT NULL,
    headline text NOT NULL,
    intro_lines text[] NOT NULL CHECK (cardinality(intro_lines) > 0),
    portrait_url text NOT NULL,
    story text[] NOT NULL CHECK (cardinality(story) > 0),
    email text NOT NULL
);

CREATE TABLE gallery_items (
    track smallint NOT NULL CHECK (track IN (1, 2)),
    position smallint NOT NULL CHECK (position > 0),
    image_url text NOT NULL,
    motion_url text,
    PRIMARY KEY (track, position)
);

CREATE TABLE skills (
    position smallint PRIMARY KEY CHECK (position > 0),
    name text NOT NULL UNIQUE,
    description text NOT NULL
);

CREATE TABLE projects (
    slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    position smallint NOT NULL UNIQUE CHECK (position > 0),
    name text NOT NULL,
    category text NOT NULL,
    metric text NOT NULL,
    caption text NOT NULL,
    images text[] NOT NULL CHECK (cardinality(images) = 3),
    details text[] NOT NULL CHECK (cardinality(details) > 0)
);

INSERT INTO home_profile (name, english_name, headline, intro_lines, portrait_url, story, email)
VALUES (
    '许嘉禾', 'JIAHE XU', 'HI, I''M JIAHE',
    ARRAY['我是许嘉禾，苏州大学', '2027 届本科生。我用 AI', '帮同学筛选岗位，也帮店主', '回答顾客的日常问题。'],
    '/portrait/closed.webp',
    ARRAY[
        '我在苏州大学读信息管理与信息系统，想做 AI 产品经理。我做过 8 个 AI 应用，从帮同学筛选岗位，到帮宠物店主回答顾客的问题。',
        '在校期间，我和社团伙伴办了 8 场 AI 工具分享会，也访谈过 12 位同学，了解他们怎样用 AI 学习。'
    ],
    'xujiahe@example.com'
);

-- 画廊第 8 号素材只有静态预览。两端循环滚动所需的重复图片由前端补齐。
INSERT INTO gallery_items (track, position, image_url, motion_url)
SELECT CASE WHEN i < 11 THEN 1 ELSE 2 END,
       CASE WHEN i < 11 THEN i + 1 ELSE i - 10 END,
       format('/gallery/%s.webp', i),
       CASE WHEN i <> 8 THEN format('/gallery/%s-motion.webp', i) END
FROM generate_series(0, 20) AS g(i);

INSERT INTO skills (position, name, description) VALUES
    (1, '用户研究', '围绕大学生如何用 AI 学习，设计问卷和访谈提纲，回收约 400 份有效问卷，再用访谈还原具体的学习场景。'),
    (2, '产品设计', '把校招求职拆成自我梳理、岗位筛选、简历定制、投递跟踪和面试复盘五步。每一步都留给用户做最后的决定。'),
    (3, '提示词与上下文管理', '用结构化提示词写清任务、边界和验收标准，通过项目文档保存背景与偏好，减少每次协作时的重复说明。'),
    (4, '智能体与工具接入', '用 Claude Code 和 Codex 编写 Skill，通过 MCP 检索小红书笔记，用飞书 CLI 整理日程和待办。'),
    (5, '内容与交互原型', '把调研结果写成 Markdown 文档，用 HTML 做可填写的交互页面，再用网页幻灯片演示产品流程。');

INSERT INTO projects (slug, position, name, category, metric, caption, images, details) VALUES
    ('ai-job-assistant', 1, 'AI 求职助手', '个人项目   /   Claude Code Skills',
     '800+', '本地职位库收录的真实岗位数',
     ARRAY['/projects/project0.webp', '/projects/project1.webp', '/projects/project2.webp'],
     ARRAY[
         '我把求职拆成自我梳理、岗位筛选、简历定制、投递跟踪和面试复盘五步，每一步都可以独立使用。',
         '推荐只从本地职位库里选。AI 负责起草，是否投递、如何联系招聘方，都由求职者决定。'
     ]),
    ('pet-shop-ai', 2, '宠物店 AI 客服', '社区宠物店   /   OpenClaw',
     '70%', '试运行期间无需人工接手的咨询占比',
     ARRAY['/projects/project3.webp', '/projects/project4.webp', '/projects/project5.webp'],
     ARRAY[
         '我和店主把洗护价格、寄养规则等常见问题整理成约 120 条知识，接入店铺的企业微信。试运行四周，共处理约 300 次咨询。',
         '遇到预约，助手先收集宠物品种、体重和时间，交给店员确认档期。涉及疾病或用药的咨询会转交人工。'
     ]),
    ('ai-entertainment', 3, 'AI 娱乐助手', '个人项目   /   Skills 与 CLI',
     '7', '覆盖平台数 · 每次精选 12 条内容',
     ARRAY['/projects/project6.webp', '/projects/project7.webp', '/projects/project8.webp'],
     ARRAY[
         '我想在短暂休息时找到合适的内容。输入心情和空闲时间，助手就从七个平台检索内容，逐条核对链接和时长。',
         '偏好和反馈保存在本地。连续收到三条一致的反馈后，助手才会建议调整推荐方式。'
     ]);
