import { useEffect, useState } from "react";

export function GlossaryVisualDemo({ termId }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (termId !== "tabular-nums" && termId !== "blur-crossfade") return undefined;
    const id = window.setInterval(() => setTick((t) => (t + 1) % 4), 1400);
    return () => window.clearInterval(id);
  }, [termId]);

  const renderScene = () => {
    switch (termId) {
      case "spring-physics":
        return (
          <div className="gvd-split">
            <div className="gvd-lane">
              <small>Linear</small>
              <div className="gvd-track"><i className="gvd-dot gvd-dot--linear" /></div>
            </div>
            <div className="gvd-lane">
              <small>Spring</small>
              <div className="gvd-track"><i className="gvd-dot gvd-dot--spring" /></div>
            </div>
          </div>
        );

      case "blur-crossfade": {
        const words = ["Language", "日本語", "Türkçe", "中文"];
        return (
          <div className="gvd-center">
            <span key={tick} className="gvd-blurPill">{words[tick]}</span>
          </div>
        );
      }

      case "stagger-reveal":
        return (
          <div className="gvd-stagger">
            <span style={{ "--i": 0 }} />
            <span style={{ "--i": 1 }} />
            <span style={{ "--i": 2 }} />
          </div>
        );

      case "shared-layout-transition":
        return (
          <div className="gvd-center">
            <div className="gvd-segSlide">
              <i className="gvd-segSlide__thumb" />
              <span>Today</span>
              <span>Week</span>
            </div>
          </div>
        );

      case "micro-interaction":
        return (
          <div className="gvd-center">
            <div className="gvd-copyPop">
              <code>#4399</code>
              <span className="gvd-copyPop__badge">Copied ✓</span>
            </div>
          </div>
        );

      case "bento-grid":
        return (
          <div className="gvd-bentoMini">
            <span className="gvd-bentoMini__a" />
            <span className="gvd-bentoMini__b" />
            <span className="gvd-bentoMini__c" />
          </div>
        );

      case "density-whitespace":
        return (
          <div className="gvd-densityPair">
            <div className="gvd-densityBox gvd-densityBox--tight">
              <i /><i /><i /><i />
            </div>
            <div className="gvd-densityBox gvd-densityBox--airy">
              <i /><i />
            </div>
          </div>
        );

      case "visual-hierarchy":
        return (
          <div className="gvd-hierarchy">
            <strong>$73.96</strong>
            <small>Due in January</small>
            <span className="gvd-miniCta">Pay now</span>
          </div>
        );

      case "progressive-disclosure":
        return (
          <div className="gvd-disclosure">
            <span className="gvd-disclosure__bar">Primary ···</span>
            <div className="gvd-disclosure__menu">
              <i /><i />
            </div>
          </div>
        );

      case "master-detail":
        return (
          <div className="gvd-masterDetail">
            <div className="gvd-mdGrid">
              <i /><i className="is-on" /><i /><i />
            </div>
            <div className="gvd-mdList">
              <span className="is-on" />
              <span />
            </div>
          </div>
        );

      case "tactile-skeuomorphism":
        return (
          <div className="gvd-center">
            <div className="gvd-spiralMini">
              <div className="gvd-spiralMini__rings"><i /><i /><i /><i /></div>
              <span>JAN 18</span>
            </div>
          </div>
        );

      case "soft-card-minimalism":
        return (
          <div className="gvd-center">
            <div className="gvd-softCard">
              <i className="gvd-softCard__dot" />
              <div className="gvd-softCard__lines"><span /><span /></div>
            </div>
          </div>
        );

      case "atmospheric-watermark":
        return (
          <div className="gvd-watermarkCard">
            <span>日本語</span>
            <svg viewBox="0 0 80 44" aria-hidden="true">
              <path d="M8 42 C24 38, 34 20, 42 10 L50 10 C58 20, 68 38, 78 42 Z" fill="rgba(100,116,139,0.18)" />
              <circle cx="60" cy="14" r="4" fill="rgba(244,114,182,0.35)" />
            </svg>
          </div>
        );

      case "edge-fade-mask":
        return (
          <div className="gvd-fadeList">
            <div className="gvd-fadeList__track">
              <span /><span /><span /><span /><span />
            </div>
          </div>
        );

      case "translucent-surface":
        return (
          <div className="gvd-translucent">
            <i className="gvd-orb gvd-orb--1" />
            <i className="gvd-orb gvd-orb--2" />
            <span className="gvd-frostedBar">Frosted Layer</span>
          </div>
        );

      case "tabular-nums": {
        const nums = ["$12,111.00", "$12,849.60", "$12,402.85", "$12,990.10"];
        return (
          <div className="gvd-center">
            <strong className="gvd-tabular">{nums[tick]}</strong>
          </div>
        );
      }

      case "type-scale":
        return (
          <div className="gvd-typeScale">
            <strong>28px Bold</strong>
            <span>13px Muted caption</span>
          </div>
        );

      case "semantic-accent-restraint":
        return (
          <div className="gvd-semantic">
            <span className="gvd-semantic__chip"><i>●</i> Healthy</span>
            <span className="gvd-semantic__btn">Action</span>
          </div>
        );

      case "segmented-control":
        return (
          <div className="gvd-center">
            <div className="gvd-segStatic">
              <span className="is-on">Classic</span>
              <span>Clean</span>
            </div>
          </div>
        );

      case "popover-menu":
        return (
          <div className="gvd-popoverMini">
            <span className="gvd-popoverMini__btn">Menu ▾</span>
            <div className="gvd-popoverMini__card">
              <i /><hr /><i />
            </div>
          </div>
        );

      case "drawer-sheet":
        return (
          <div className="gvd-drawerMini">
            <div className="gvd-drawerMini__main"><i /><i /></div>
            <div className="gvd-drawerMini__panel"><i /></div>
          </div>
        );

      case "breadcrumb":
        return (
          <div className="gvd-center">
            <div className="gvd-crumb">
              <span>Home</span><i>/</i><span>Recipes</span><i>/</i><strong>Card</strong>
            </div>
          </div>
        );

      case "empty-state":
        return (
          <div className="gvd-center">
            <div className="gvd-emptyMini">
              <span>No items yet</span>
              <b>+ New</b>
            </div>
          </div>
        );

      case "skeleton-loading":
      default:
        return (
          <div className="gvd-skeletonMini">
            <i className="gvd-skAvatar" />
            <div className="gvd-skLines">
              <span /><span />
            </div>
          </div>
        );
    }
  };

  return (
    <div className="gvd-stage" aria-hidden="true">
      {renderScene()}
    </div>
  );
}
