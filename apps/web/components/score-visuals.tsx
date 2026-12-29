"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import type { LeaderboardEntry, SolveRecord } from "@securlab/types";

export function ScoreBars({ entries }: { entries: LeaderboardEntry[] }) {
  const maxPoints = Math.max(...entries.map((entry) => entry.points), 1);
  return (
    <div className="score-bars" role="list" aria-label="Points par membre du classement">
      {entries.map((entry) => (
        <div className="score-bar-row" role="listitem" key={entry.username}>
          <span className="score-bar-name">{entry.username}</span>
          <span className="score-bar-track" aria-hidden="true">
            <span className="score-bar-fill" style={{ width: `${Math.max(7, entry.points / maxPoints * 100)}%` }} />
          </span>
          <span className="score-bar-value">{entry.points.toLocaleString("fr-FR")} pts</span>
        </div>
      ))}
    </div>
  );
}

export function LeaderboardLine({ entries }: { entries: LeaderboardEntry[] }) {
  const lineRef = useRef<SVGPathElement>(null);
  const maximum = Math.ceil(Math.max(...entries.map((entry) => entry.points), 1) / 500) * 500;
  const maximumSolved = Math.ceil(Math.max(...entries.map((entry) => entry.solvedLabs), 1) / 10) * 10;
  const pointOf = (index: number, value: number, max: number) => ({
    x: entries.length < 2 ? 420 : 80 + (index / (entries.length - 1)) * 680,
    y: 260 - (value / max) * 190,
  });
  const scorePoints = entries.map((entry, index) => pointOf(index, entry.points, maximum));
  const solvedPoints = entries.map((entry, index) => pointOf(index, entry.solvedLabs, maximumSolved));
  const pathFor = (points: typeof scorePoints) => points.map((point, index) => (index ? "L" : "M") + point.x + " " + point.y).join(" ");
  const scorePath = pathFor(scorePoints);
  const solvedPath = pathFor(solvedPoints);
  const areaPath = scorePath + " L" + (scorePoints.at(-1)?.x ?? 760) + " 260 L" + (scorePoints[0]?.x ?? 80) + " 260 Z";

  useLayoutEffect(() => {
    const line = lineRef.current;
    if (!line || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(line, { opacity: 0.78 }, { opacity: 1, duration: 0.65, ease: "power2.out" });
  }, [entries]);

  return (
    <div className="leaderboard-line" aria-label="Graphique de comparaison des scores et des labs résolus">
      <svg viewBox="0 0 860 350" role="img" aria-label={`Scores et labs résolus pour ${entries.length} membres du classement`}>
        {[70, 133, 196, 260].map((y) => <line className="leaderboard-line-grid" key={y} x1="80" x2="760" y1={y} y2={y} />)}
        <text className="leaderboard-line-axis" x="8" y="74">{maximum.toLocaleString("fr-FR")} pts</text>
        <text className="leaderboard-line-axis" x="29" y="168">{Math.round(maximum / 2).toLocaleString("fr-FR")}</text>
        <text className="leaderboard-line-axis" x="51" y="264">0</text>
        <text className="leaderboard-line-axis leaderboard-line-axis-right" x="770" y="74">{maximumSolved} labs</text>
        <text className="leaderboard-line-axis leaderboard-line-axis-right" x="778" y="168">{Math.round(maximumSolved / 2)}</text>
        <text className="leaderboard-line-axis leaderboard-line-axis-right" x="778" y="264">0</text>
        {entries.length > 0 && <path className="leaderboard-area" d={areaPath} />}
        {entries.length > 0 && <path className="leaderboard-line-path leaderboard-line-score" d={scorePath} ref={lineRef} />}
        {entries.length > 0 && <path className="leaderboard-line-path leaderboard-line-solved" d={solvedPath} />}
        {entries.map((entry, index) => (
          <g key={entry.username}>
            <circle className="leaderboard-point leaderboard-point-score" cx={scorePoints[index].x} cy={scorePoints[index].y} r="6" />
            <circle className="leaderboard-point leaderboard-point-solved" cx={solvedPoints[index].x} cy={solvedPoints[index].y} r="5" />
            <text className="leaderboard-line-label" x={scorePoints[index].x} y="294" textAnchor="middle">{entry.username}</text>
            <text className="leaderboard-point-value" x={scorePoints[index].x} y={scorePoints[index].y + (index === 0 ? 24 : -13)} textAnchor="middle">{entry.points.toLocaleString("fr-FR")}</text>
          </g>
        ))}
      </svg>
      <div className="leaderboard-chart-legend" aria-hidden="true"><span className="legend-score">Points</span><span className="legend-solved">Labs résolus</span></div>
    </div>
  );
}

export function ProgressChart({ history }: { history: SolveRecord[] }) {
  const lineRef = useRef<SVGPathElement>(null);
  const pointRefs = useRef<SVGCircleElement[]>([]);
  const points = useMemo(() => {
    const sorted = [...history].sort((a, b) => a.solvedAt.localeCompare(b.solvedAt));
    const events = sorted.reduce<Array<SolveRecord & { total: number }>>((acc, record) => {
      const total = (acc.at(-1)?.total ?? 0) + record.points;
      return [...acc, { ...record, total }];
    }, []);
    const total = events.at(-1)?.total ?? 0;
    const maximum = Math.max(total, 100);
    const plot = events.map((event, index) => ({
      ...event,
      x: events.length === 1 ? 590 : 54 + (index / (events.length - 1)) * 536,
      y: 190 - (event.total / maximum) * 145,
    }));
    return { events: plot, total, first: sorted[0], last: sorted.at(-1) };
  }, [history]);

  useLayoutEffect(() => {
    const line = lineRef.current;
    if (!line || !points.events.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const length = line.getTotalLength();
    gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
    gsap.to(line, { strokeDashoffset: 0, duration: .9, ease: "power2.out" });
    gsap.fromTo(pointRefs.current, { scale: 0, transformOrigin: "center" }, {
      scale: 1, duration: .32, stagger: .12, delay: .35, ease: "back.out(1.5)",
    });
  }, [points.events.length]);

  const linePath = points.events.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ");
  const areaPath = points.events.length ? `${linePath} L${points.events.at(-1)?.x} 194 L${points.events[0]?.x} 194 Z` : "";
  const dateLabel = (value?: string) => value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
    : "—";

  return (
    <div className="progress-chart-wrap">
      <svg className="progress-chart" viewBox="0 0 640 238" role="img" aria-label={`Progression cumulée de ${points.total} points sur ${points.events.length} résolutions affichées`}>
        <title>Points cumulés selon les labs terminés</title>
        {[45, 95, 145, 195].map((y) => <line className="chart-grid-line" key={y} x1="54" x2="626" y1={y} y2={y} />)}
        <text className="chart-axis-label" x="8" y="49">{points.total.toLocaleString("fr-FR")}</text>
        <text className="chart-axis-label" x="22" y="199">0</text>
        {points.events.length > 0 && <path className="chart-area" d={areaPath} />}
        {points.events.length > 0 && <path className="chart-line" d={linePath} ref={lineRef} />}
        {points.events.map((point, index) => (
          <g key={`${point.labId}-${point.solvedAt}`}>
            <circle
              className="chart-point"
              cx={point.x}
              cy={point.y}
              r="4"
              ref={(node) => { if (node) pointRefs.current[index] = node; }}
            />
            <text className="chart-point-value" x={point.x} y={point.y - 11} textAnchor={index === 0 ? "start" : index === points.events.length - 1 ? "end" : "middle"}>
              {point.total.toLocaleString("fr-FR")}
            </text>
          </g>
        ))}
        <text className="chart-axis-label" x="54" y="223">{dateLabel(points.first?.solvedAt)}</text>
        <text className="chart-axis-label" x="626" y="223" textAnchor="end">{dateLabel(points.last?.solvedAt)}</text>
      </svg>
      {points.events.length === 0 && <p className="chart-empty">Les points apparaîtront après ta première résolution.</p>}
    </div>
  );
}
