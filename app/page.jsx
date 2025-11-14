'use client';

import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'daily-focus-planner-entries-v1';
const PRIORITY_COUNT = 3;
const TASK_COUNT = 6;
const AGENDA_COUNT = 6;
const TOMORROW_COUNT = 4;

export default function Page() {
    const today = formatDate(new Date());
    const [selectedDate, setSelectedDate] = useState(today);
    const [entries, setEntries] = useState({});
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            const stored = window.localStorage.getItem(STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed && typeof parsed === 'object') {
                    setEntries(parsed);
                }
            }
        } catch (error) {
            console.warn('Unable to load planner data from localStorage', error);
        } finally {
            setIsLoaded(true);
        }
    }, []);

    useEffect(() => {
        if (!isLoaded || typeof window === 'undefined') return;
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        } catch (error) {
            console.warn('Unable to persist planner data to localStorage', error);
        }
    }, [entries, isLoaded]);

    useEffect(() => {
        if (!isLoaded) return;
        setEntries((prev) => {
            if (prev[selectedDate]) {
                return prev;
            }
            const withNewEntry = createEntryWithCarryover(prev, selectedDate);
            return { ...prev, [selectedDate]: withNewEntry };
        });
    }, [isLoaded, selectedDate]);

    const currentEntry = useMemo(() => {
        return entries[selectedDate] ?? createEmptyEntry();
    }, [entries, selectedDate]);

    const updateCurrentEntry = (updater) => {
        setEntries((prev) => {
            const existing = prev[selectedDate] ?? createEmptyEntry();
            const cloned = cloneEntry(existing);
            updater(cloned);
            return { ...prev, [selectedDate]: cloned };
        });
    };

    const handleChecklistChange = (section, index, patch) => {
        updateCurrentEntry((entry) => {
            entry[section][index] = { ...entry[section][index], ...patch };
        });
    };

    const handleAgendaChange = (index, patch) => {
        updateCurrentEntry((entry) => {
            entry.agenda[index] = { ...entry.agenda[index], ...patch };
        });
    };

    const handleTextAreaChange = (field, value) => {
        updateCurrentEntry((entry) => {
            entry[field] = value;
        });
    };

    const goToRelativeDay = (offset) => {
        setSelectedDate((prev) => formatDate(shiftDate(prev, offset)));
    };

    const humanDate = formatHumanDate(selectedDate);
    const previousDateKey = findPreviousDate(entries, selectedDate);

    return (
        <div className="flex justify-center">
            <div className="w-full max-w-5xl p-6 bg-white shadow-xl rounded-3xl ring-1 ring-slate-200 sm:p-10">
                <div className="flex flex-col gap-6 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-[0.3em] text-slate-400 uppercase">Today</p>
                        <h2 className="mt-1 text-2xl font-semibold text-slate-900 sm:text-3xl">{humanDate}</h2>
                        <p className="mt-2 text-sm text-slate-500">
                            Priorities, tasks, and agenda items that you leave unchecked will follow you into the next day.
                        </p>
                        {previousDateKey && previousDateKey !== selectedDate && (
                            <p className="mt-1 text-xs text-slate-400">
                                Last saved entry: {formatHumanDate(previousDateKey)}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-col items-stretch gap-3 sm:items-end">
                        <div className="flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => goToRelativeDay(-1)}
                                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-400 hover:text-slate-900"
                            >
                                ◀︎
                            </button>
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(event) => setSelectedDate(event.target.value)}
                                className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                            />
                            <button
                                type="button"
                                onClick={() => goToRelativeDay(1)}
                                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-400 hover:text-slate-900"
                            >
                                ▶︎
                            </button>
                        </div>
                        <p className="text-xs text-slate-400">
                            Data is stored locally in this browser. Clear your storage to start fresh.
                        </p>
                    </div>
                </div>

                <div className="grid gap-10 pt-6 lg:grid-cols-[1.1fr_1fr]">
                    <div className="flex flex-col gap-8">
                        <ChecklistSection
                            title="Priorities"
                            items={currentEntry.priorities}
                            onItemChange={(index, patch) => handleChecklistChange('priorities', index, patch)}
                            showNumbers
                            placeholder="Top focus for the day"
                        />
                        <ChecklistSection
                            title="Tasks"
                            items={currentEntry.tasks}
                            onItemChange={(index, patch) => handleChecklistChange('tasks', index, patch)}
                            placeholder="What else needs to get done?"
                        />
                        <ChecklistSection
                            title="Tomorrow"
                            items={currentEntry.tomorrow}
                            onItemChange={(index, patch) => handleChecklistChange('tomorrow', index, patch)}
                            placeholder="Prep ideas for tomorrow"
                        />
                    </div>

                    <div className="flex flex-col gap-8">
                        <AgendaSection
                            items={currentEntry.agenda}
                            onItemChange={handleAgendaChange}
                        />
                        <NotesSection
                            title="Notes"
                            value={currentEntry.notes}
                            onChange={(value) => handleTextAreaChange('notes', value)}
                            placeholder="Capture reminders, thoughts, or inspiration."
                        />
                        <NotesSection
                            title="Today was good because..."
                            value={currentEntry.gratitude}
                            onChange={(value) => handleTextAreaChange('gratitude', value)}
                            placeholder="Celebrate wins, gratitude, or moments that mattered."
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

function ChecklistSection({ title, items, onItemChange, showNumbers = false, placeholder }) {
    return (
        <section className="flex flex-col gap-3">
            <SectionHeader title={title} />
            <ul className="flex flex-col gap-2">
                {items.map((item, index) => (
                    <li key={index} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 shadow-sm">
                        {showNumbers && <span className="text-sm font-semibold text-slate-400">{index + 1}.</span>}
                        <input
                            type="checkbox"
                            checked={item.done}
                            onChange={(event) => onItemChange(index, { done: event.target.checked })}
                            className="h-4 w-4 shrink-0 rounded border-slate-300 text-slate-700 focus:ring-slate-400"
                        />
                        <input
                            type="text"
                            value={item.text}
                            onChange={(event) => onItemChange(index, { text: event.target.value })}
                            placeholder={index === 0 ? placeholder : undefined}
                            className={`flex-1 border-none bg-transparent text-base text-slate-800 placeholder:text-slate-400 focus:outline-none ${
                                item.done ? 'line-through decoration-2 decoration-slate-400' : ''
                            }`}
                        />
                    </li>
                ))}
            </ul>
        </section>
    );
}

function AgendaSection({ items, onItemChange }) {
    return (
        <section className="flex flex-col gap-3">
            <SectionHeader title="Agenda" subtitle="Block your day hour-by-hour." />
            <ul className="flex flex-col gap-2">
                {items.map((item, index) => (
                    <li key={index} className="grid grid-cols-[auto,1fr] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 shadow-sm">
                        <input
                            type="text"
                            value={item.time}
                            onChange={(event) => onItemChange(index, { time: event.target.value })}
                            placeholder="9:00"
                            className="w-20 border-none bg-transparent text-sm font-medium uppercase tracking-wide text-slate-500 placeholder:text-slate-300 focus:outline-none"
                        />
                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                checked={item.done}
                                onChange={(event) => onItemChange(index, { done: event.target.checked })}
                                className="h-4 w-4 shrink-0 rounded border-slate-300 text-slate-700 focus:ring-slate-400"
                            />
                            <input
                                type="text"
                                value={item.text}
                                onChange={(event) => onItemChange(index, { text: event.target.value })}
                                placeholder={index === 0 ? 'Kick off the day' : undefined}
                                className={`flex-1 border-none bg-transparent text-base text-slate-800 placeholder:text-slate-400 focus:outline-none ${
                                    item.done ? 'line-through decoration-2 decoration-slate-400' : ''
                                }`}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function NotesSection({ title, value, onChange, placeholder }) {
    return (
        <section className="flex flex-col gap-3">
            <SectionHeader title={title} />
            <textarea
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                rows={4}
                className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-base text-slate-800 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
        </section>
    );
}

function SectionHeader({ title, subtitle }) {
    return (
        <header className="flex flex-col">
            <h3 className="text-lg font-semibold text-slate-700">{title}</h3>
            {subtitle && <p className="text-sm text-slate-400">{subtitle}</p>}
        </header>
    );
}

function createEmptyEntry() {
    return {
        priorities: Array.from({ length: PRIORITY_COUNT }, () => ({ text: '', done: false })),
        tasks: Array.from({ length: TASK_COUNT }, () => ({ text: '', done: false })),
        agenda: Array.from({ length: AGENDA_COUNT }, () => ({ time: '', text: '', done: false })),
        tomorrow: Array.from({ length: TOMORROW_COUNT }, () => ({ text: '', done: false })),
        notes: '',
        gratitude: ''
    };
}

function cloneEntry(entry) {
    return {
        priorities: entry.priorities.map((item) => ({ ...item })),
        tasks: entry.tasks.map((item) => ({ ...item })),
        agenda: entry.agenda.map((item) => ({ ...item })),
        tomorrow: entry.tomorrow.map((item) => ({ ...item })),
        notes: entry.notes ?? '',
        gratitude: entry.gratitude ?? ''
    };
}

function createEntryWithCarryover(existingEntries, dateKey) {
    const blank = createEmptyEntry();
    const previousDate = findPreviousDate(existingEntries, dateKey);
    if (!previousDate) {
        return blank;
    }
    const previousEntry = existingEntries[previousDate];
    if (!previousEntry) {
        return blank;
    }

    return {
        priorities: carryOverChecklist(previousEntry.priorities, PRIORITY_COUNT),
        tasks: carryOverChecklist(previousEntry.tasks, TASK_COUNT),
        agenda: carryOverAgenda(previousEntry.agenda, AGENDA_COUNT),
        tomorrow: carryOverChecklist(previousEntry.tomorrow, TOMORROW_COUNT),
        notes: '',
        gratitude: ''
    };
}

function carryOverChecklist(items = [], desiredLength) {
    const reusable = items.filter((item) => item && item.text && item.text.trim() && !item.done);
    const carried = reusable.map((item) => ({ text: item.text, done: false }));
    while (carried.length < desiredLength) {
        carried.push({ text: '', done: false });
    }
    return carried.slice(0, desiredLength);
}

function carryOverAgenda(items = [], desiredLength) {
    const reusable = items.filter((item) => item && item.text && item.text.trim() && !item.done);
    const carried = reusable.map((item) => ({ time: item.time ?? '', text: item.text, done: false }));
    while (carried.length < desiredLength) {
        carried.push({ time: '', text: '', done: false });
    }
    return carried.slice(0, desiredLength);
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatHumanDate(dateKey) {
    const date = new Date(`${dateKey}T00:00:00`);
    return new Intl.DateTimeFormat(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    }).format(date);
}

function shiftDate(dateKey, offset) {
    const date = new Date(`${dateKey}T00:00:00`);
    date.setDate(date.getDate() + offset);
    return date;
}

function findPreviousDate(entries, currentDateKey) {
    const keys = Object.keys(entries).filter((key) => key < currentDateKey);
    if (!keys.length) {
        return null;
    }
    return keys.sort().at(-1);
}
