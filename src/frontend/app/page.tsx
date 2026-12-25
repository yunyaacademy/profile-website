import { Portrait } from './Portrait';
import { Motion } from './Motion';
import { ProjectButton } from './ProjectButton';
import { projects } from './projects';

const skills = [
  [
    '用户研究',
    '围绕大学生如何用 AI 学习，设计问卷和访谈提纲，回收约 400 份有效问卷，再用访谈还原具体的学习场景。',
  ],
  [
    '产品设计',
    '把校招求职拆成自我梳理、岗位筛选、简历定制、投递跟踪和面试复盘五步。每一步都留给用户做最后的决定。',
  ],
  [
    '提示词与上下文管理',
    '用结构化提示词写清任务、边界和验收标准，通过项目文档保存背景与偏好，减少每次协作时的重复说明。',
  ],
  [
    '智能体与工具接入',
    '用 Claude Code 和 Codex 编写 Skill，通过 MCP 检索小红书笔记，用飞书 CLI 整理日程和待办。',
  ],
  [
    '内容与交互原型',
    '把调研结果写成 Markdown 文档，用 HTML 做可填写的交互页面，再用网页幻灯片演示产品流程。',
  ],
];
const story = [
  '我在苏州大学读信息管理与信息系统，想做 AI 产品经理。我做过 8 个 AI 应用，从帮同学筛选岗位，到帮宠物店主回答顾客的问题。',
  '在校期间，我和社团伙伴办了 8 场 AI 工具分享会，也访谈过 12 位同学，了解他们怎样用 AI 学习。',
];
function Contact() {
  return (
    <a className="contact-btn" href="#contact">
      联系我
    </a>
  );
}
function Hero() {
  return (
    <header id="home">
      <nav aria-label="主导航">
        <a href="#about">关于我</a>
        <a href="#skills">专业技能</a>
        <a href="#projects">精选项目</a>
        <a href="#contact">联系我</a>
      </nav>
      <h1 className="steel">HI, I'M JIAHE</h1>
      <Portrait />
      <div className="hero-bottom">
        <p>
          我是许嘉禾，苏州大学
          <br />
          2027 届本科生。我用 AI
          <br />
          帮同学筛选岗位，也帮店主
          <br />
          回答顾客的日常问题。
        </p>
        <Contact />
      </div>
    </header>
  );
}

function Gallery() {
  return (
    <div className="gallery" aria-hidden="true">
      {[11, 10].map((count, row) => (
        <div className="track" key={row}>
          {Array.from({ length: count + 3 }, (_, i) => {
            const index = ((i + count - 2) % count) + (row ? 11 : 0);
            return (
              <img
                key={i}
                loading="lazy"
                decoding="async"
                alt=""
                src={`/gallery/${index}.webp`}
                data-motion={
                  index === 8 ? undefined : `/gallery/${index}-motion.webp`
                }
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function About() {
  return (
    <section id="about">
      {[0, 1, 2, 3].map((i) => (
        <img
          key={i}
          className={`decor d${i}`}
          src={`/decor/deco${i}.png`}
          loading="lazy"
          alt=""
        />
      ))}
      <h2 className="steel reveal">关于我</h2>
      <div className="story">
        {story.map((s) => (
          <p key={s} aria-label={s}>
            {Array.from(s, (c, i) => (
              <span aria-hidden="true" key={i}>
                {c}
              </span>
            ))}
          </p>
        ))}
      </div>
      <Contact />
    </section>
  );
}
function Skills() {
  return (
    <section id="skills">
      <h2 className="reveal">专业技能</h2>
      <ol>
        {skills.map(([name, description], i) => (
          <li key={name} className="reveal">
            <strong aria-hidden="true">0{i + 1}</strong>
            <div>
              <h3>{name}</h3>
              <p>{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
function Projects() {
  return (
    <section id="projects">
      <h2 className="steel reveal">精选项目</h2>
      <div className="stack">
        {projects.map(({ name, category, metric, caption }, i) => (
          <article
            className="card"
            key={name}
            style={{ top: `calc(var(--stick) + ${i * 28}px)` }}
          >
            <div className="card-heading">
              <strong>0{i + 1}</strong>
              <div>
                <small>{category}</small>
                <h3>{name}</h3>
              </div>
              <ProjectButton index={i} />
            </div>
            <div className="grid">
              {[0, 1, 2].map((j) => (
                <img
                  key={j}
                  alt=""
                  src={`/projects/project${i * 3 + j}.webp`}
                  loading="lazy"
                  decoding="async"
                />
              ))}
              <p>
                <b>{metric}</b>
                {caption}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
export default function Home() {
  return (
    <main>
      <Hero />
      <Gallery />
      <About />
      <Skills />
      <Projects />
      <footer id="contact">
        <h2 className="steel reveal">联系我</h2>
        <a className="email" href="mailto:xujiahe@example.com">
          xujiahe@example.com
        </a>
        <div>
          <span>许嘉禾 / JIAHE XU</span>
          <a href="#home">回到顶部 ↑</a>
        </div>
      </footer>
      <Motion />
    </main>
  );
}
