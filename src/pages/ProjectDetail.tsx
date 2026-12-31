import { Link, useParams } from 'react-router-dom';
import { getProjectBySlug } from '../data/projects';
import { EZBiblePage } from '../components/projects/EZBiblePage';
import { AmericanTablePage } from '../components/projects/AmericanTablePage';
import { OvertimeToolsPage } from '../components/projects/OvertimeToolsPage';
import { WachitaPage } from '../components/projects/WachitaPage';
import { AspenPage } from '../components/projects/AspenPage';

export function ProjectDetail() {
  const { slug } = useParams<{ slug: string }>();
  const project = getProjectBySlug(slug);

  if (!project) {
    return (
      <section className="mx-auto max-w-[1100px] px-5 py-28 text-center sm:px-8">
        <p className="font-mono text-xs text-mv-cyan">404 &middot; NODE NOT FOUND</p>
        <h1 className="mt-4 font-display text-4xl font-extrabold text-white sm:text-5xl">
          That project isn’t in this sector.
        </h1>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            to="/projects"
            className="inline-flex h-11 items-center bg-white px-6 font-display text-xs font-bold tracking-[0.08em] uppercase text-void hover:bg-mv-cyan chamfer-sm"
          >
            All Projects
          </Link>
          <Link
            to="/universe"
            className="inline-flex h-11 items-center border border-line-hi px-6 font-display text-xs font-bold tracking-[0.08em] uppercase text-white hover:border-mv-cyan"
          >
            3D Universe
          </Link>
        </div>
      </section>
    );
  }

  switch (project.slug) {
    case 'ezbible':
      return <EZBiblePage project={project} />;
    case 'american-table':
      return <AmericanTablePage project={project} />;
    case 'overtime-tools':
      return <OvertimeToolsPage project={project} />;
    case 'project-wachita':
      return <WachitaPage project={project} />;
    case 'aspen':
      return <AspenPage project={project} />;
  }
}
