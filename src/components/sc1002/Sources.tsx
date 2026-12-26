import { SOURCES, type SourceId } from "@/lib/sc1002/sources";

export function SourceLinks({ ids }: { ids: readonly SourceId[] }) {
  return (
    <p className="small muted sources">
      Sources:{" "}
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && " · "}
          <a href={SOURCES[id].url} target="_blank" rel="noreferrer">
            {SOURCES[id].title}
          </a>
        </span>
      ))}
    </p>
  );
}
