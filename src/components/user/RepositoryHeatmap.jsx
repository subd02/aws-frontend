import { useEffect, useRef, useState } from "react";
import HeatMap from "@uiw/react-heat-map";

const month = new Intl.DateTimeFormat("en", { month: "short" });
const fullDate = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const colors = ["#333336", "#2056a5", "#1687dc", "#13bfe9", "#78f5ff"];
const size = 15;
const gap = 5;

function calendar(repositories, year) {
    const counts = new Map();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const years = new Set([today.getFullYear()]);
    for (const { _id } of repositories) {
        // MongoDB ObjectIds start with the creation time in Unix seconds.
        if (!/^[a-f0-9]{24}$/i.test(_id)) continue;
        const date = new Date(parseInt(_id.slice(0, 8), 16) * 1000);
        years.add(date.getFullYear());
        const day = date.toDateString();
        counts.set(day, (counts.get(day) ?? 0) + 1);
    }

    const start = new Date(today);
    start.setDate(start.getDate() - 364);
    if (year) start.setFullYear(Number(year), 0, 1);
    const end = year && Number(year) < today.getFullYear() ? new Date(Number(year), 11, 31) : today;
    const months = [];
    const days = [];
    let total = 0, active = 0, streak = 0, longest = 0;
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        if (!months.length || d.getDate() === 1) months.push([]);
        const count = counts.get(d.toDateString()) ?? 0;
        const day = {
            date: new Date(d), count, position: days.length,
            label: fullDate.format(d) + " · " + count + (count === 1 ? " repository" : " repositories")
        };
        months.at(-1).push(day);
        days.push(day);
        total += count;
        if (count) active++;
        streak = count ? streak + 1 : 0;
        longest = Math.max(longest, streak);
    }
    return { months, days, total, active, longest, years: [...years].sort((a, b) => b - a) };
}

export default function RepositoryHeatmap({ repositories }) {
    const scroll = useRef(null);
    const [selected, setSelected] = useState(null);
    const [year, setYear] = useState("");
    const { months, days, total, active, longest, years } = calendar(repositories, year);

    useEffect(() => {
        const element = scroll.current;
        element.scrollLeft = element.scrollWidth;
        let width = element.clientWidth;
        const observer = new ResizeObserver(() => {
            if (element.scrollLeft + width >= element.scrollWidth - 1) {
                element.scrollLeft = element.scrollWidth;
            }
            width = element.clientWidth;
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [year]);

    function renderDay(props, day) {
        // UIW starts each grid on Sunday. Skip cells belonging to the preceding month.
        if (day.position == null) return <g />;
        return (
            <rect {...props} rx={3} fill={colors[Math.min(day.count, 4)]}
                aria-label={day.label} role="button"
                tabIndex={day.position === (selected ?? days.length - 1) ? 0 : -1}
                onFocus={() => setSelected(day.position)}
                onClick={() => setSelected(day.position)}
                onKeyDown={event => {
                    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key];
                    if (!step) return;
                    event.preventDefault();
                    scroll.current.querySelectorAll("rect")[day.position + step]?.focus();
                }}>
                <title>{day.label}</title>
            </rect>
        );
    }

    return (
        <section className="repo-activity" aria-label="Repository creation history">
            <div className="activity-summary">
                <h2><strong>{total}</strong> {total === 1 ? "repository" : "repositories"} created {year ? "in " + year : "in the past year"}</h2>
                <select aria-label="Activity period" value={year}
                    onChange={event => { setYear(event.target.value); setSelected(null); }}>
                    <option value="">Past year</option>
                    {years.map(y => <option key={y}>{y}</option>)}
                </select>
            </div>
            <div className="activity-stats">
                <span>Active days <b>{active}</b></span>
                <span>Longest streak <b>{longest} {longest === 1 ? "day" : "days"}</b></span>
            </div>
            <div ref={scroll} className="activity-scroll">
                {months.map(values => {
                    const first = values[0].date;
                    const weeks = Math.ceil((first.getDay() + values.length) / 7);
                    return (
                        <div className="activity-month" key={first.getTime()}>
                            <HeatMap value={values} startDate={first} endDate={values.at(-1).date}
                                width={5 + weeks * (size + gap)} height={5 + 7 * (size + gap)}
                                rectSize={size} space={gap} rectRender={renderDay}
                                weekLabels={false} monthLabels={false} legendCellSize={0} />
                            {month.format(first)}
                        </div>
                    );
                })}
            </div>
            <footer>
                <span>{(days[selected] ?? days.at(-1)).label}</span>
                <span className="activity-key">Less {colors.map(color =>
                    <i key={color} style={{ background: color }} />)} More</span>
            </footer>
        </section>
    );
}
