'use client';

import { useRef } from 'react';
import type { Project } from './home';

export function ProjectButton({ project }: { project: Project }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="outline"
        aria-haspopup="dialog"
        aria-label={`查看项目：${project.name}`}
        onClick={() => ref.current?.showModal()}
      >
        查看项目
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`title-${project.slug}`}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <article>
          <small>{project.category}</small>
          <h3 id={`title-${project.slug}`}>{project.name}</h3>
          {project.details.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
          <form method="dialog">
            <button className="outline">关闭</button>
          </form>
        </article>
      </dialog>
    </>
  );
}
