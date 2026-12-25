'use client';

import { Fragment, useEffect, useState } from 'react';
import { fetchHome, type HomeData } from './home';
import fallback from './home-fallback.json';
import { Portrait } from './Portrait';
import { Motion } from './Motion';
import { ProjectButton } from './ProjectButton';

function Contact() {
  return (
    <a className="contact-btn" href="#contact">
      联系我
    </a>
  );
}
function Hero({ profile }: Pick<HomeData, 'profile'>) {
  return (
    <header id="home">
      <nav aria-label="主导航">
        <a href="#about">关于我</a>
        <a href="#skills">专业技能</a>
        <a href="#projects">精选项目</a>
        <a href="#contact">联系我</a>
      </nav>
      <h1 className="steel">{profile.headline}</h1>
      <Portrait name={profile.name} src={profile.portrait_url} />
      <div className="hero-bottom">
        <p>
          {profile.intro_lines.map((line, i) => (
            <Fragment key={i}>
              {i > 0 && <br />}
              {line}
            </Fragment>
          ))}
        </p>
        <Contact />
      </div>
    </header>
  );
}

function Gallery({ gallery }: Pick<HomeData, 'gallery'>) {
  return (
    <div className="gallery" aria-hidden="true">
      {gallery.map((track, row) => {
        const count = track.length;
        if (!count) return null;
        // 轨道两端补图，为双向滚动预留空间。
        return (
          <div className="track" key={row}>
            {Array.from({ length: count + 3 }, (_, i) => {
              const item = track[(i + 2 * count - 2) % count];
              return (
                <img
                  key={i}
                  loading="lazy"
                  decoding="async"
                  alt=""
                  src={item.image_url}
                  data-still={item.image_url}
                  data-motion={item.motion_url ?? undefined}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function About({ story }: { story: string[] }) {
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
        {story.map((s, index) => (
          <p key={index} aria-label={s}>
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
function Skills({ skills }: Pick<HomeData, 'skills'>) {
  return (
    <section id="skills">
      <h2 className="reveal">专业技能</h2>
      <ol>
        {skills.map(({ name, description }, i) => (
          <li key={name} className="reveal">
            <strong aria-hidden="true">{String(i + 1).padStart(2, '0')}</strong>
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
function Projects({ projects }: Pick<HomeData, 'projects'>) {
  return (
    <section id="projects">
      <h2 className="steel reveal">精选项目</h2>
      <div className="stack">
        {projects.map((project, i) => (
          <article
            className="card"
            key={project.slug}
            style={{ top: `calc(var(--stick) + ${i * 28}px)` }}
          >
            <div className="card-heading">
              <strong>{String(i + 1).padStart(2, '0')}</strong>
              <div>
                <small>{project.category}</small>
                <h3>{project.name}</h3>
              </div>
              <ProjectButton project={project} />
            </div>
            <div className="grid">
              {project.images.map((src, j) => (
                <img
                  key={j}
                  alt=""
                  src={src}
                  loading="lazy"
                  decoding="async"
                />
              ))}
              <p>
                <b>{project.metric}</b>
                {project.caption}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
export default function Home() {
  const [data, setData] = useState<HomeData>(fallback);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let active = true;
    fetchHome(controller.signal)
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);

  const { profile, gallery, skills, projects } = data;
  const source = data === fallback ? 'static' : 'api';
  return (
    <main data-source={source}>
      {failed && (
        <aside role="status" className="api-notice">
          暂时无法更新，正在显示静态版本。
          <button
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            重试
          </button>
        </aside>
      )}
      <Hero profile={profile} />
      <Gallery gallery={gallery} />
      <About story={profile.story} />
      <Skills skills={skills} />
      <Projects projects={projects} />
      <footer id="contact">
        <h2 className="steel reveal">联系我</h2>
        <a className="email" href={`mailto:${profile.email}`}>
          {profile.email}
        </a>
        <div>
          <span>{profile.name} / {profile.english_name}</span>
          <a href="#home">回到顶部 ↑</a>
        </div>
      </footer>
      <Motion key={source} />
    </main>
  );
}
