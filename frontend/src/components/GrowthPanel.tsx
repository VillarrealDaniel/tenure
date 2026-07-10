import { CATEGORIES, CATEGORY_META, CAPABILITY_SENTENCES } from '../types/domain';
import type { GrowthStats } from '../hooks/useGrowthStats';

interface GrowthPanelProps {
  stats: GrowthStats;
}

// A count only appears once it's noteworthy — the identity sentence is the
// point of this panel, numbers are supporting evidence, never the headline.
// (Deliberate product decision: there is no overall session counter here.)
const NOTEWORTHY_COUNT = 5;

export function GrowthPanel({ stats }: GrowthPanelProps) {
  // Unlocked categories render first, same ordering behavior as the prototype.
  const ordered = [...CATEGORIES].sort((a, b) => {
    const aUnlocked = stats.categoryCounts[a] > 0;
    const bUnlocked = stats.categoryCounts[b] > 0;
    return aUnlocked === bUnlocked ? 0 : aUnlocked ? -1 : 1;
  });

  return (
    <div className="growth-inline">
      <div className="growth-inline-tiles">
        {ordered.map((category) => {
          const count = stats.categoryCounts[category];
          const meta = CATEGORY_META[category];
          return (
            <div key={category} className={`capability-tile${count > 0 ? ' unlocked' : ' locked'}`}>
              {count > 0 ? (
                <>
                  <div className="tile-category">
                    {meta.label}
                    {count >= NOTEWORTHY_COUNT && <span className="tile-count">×{count}</span>}
                  </div>
                  <p className="tile-sentence">{CAPABILITY_SENTENCES[category]}</p>
                </>
              ) : (
                <>
                  <div className="tile-category tile-category--locked">{meta.label}</div>
                  <p className="tile-sentence tile-sentence--locked">Not yet explored</p>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
