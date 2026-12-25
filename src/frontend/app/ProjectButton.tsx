'use client';

import { useRef } from 'react';
import { projects } from './projects';

export function ProjectButton({ index }: { index: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const project = projects[index];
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
        aria-labelledby={`title-${index}`}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <article>
          <small>{project.category}</small>
          <h3 id={`title-${index}`}>{project.name}</h3>
          {project.details.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <form method="dialog">
            <button className="outline">关闭</button>
          </form>
        </article>
      </dialog>
    </>
  );
}
