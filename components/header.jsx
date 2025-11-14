export function Header() {
    return (
        <header className="flex flex-col items-center gap-4 py-8 text-center sm:py-12">
            <p className="text-sm font-semibold tracking-[0.3em] text-slate-500 uppercase">Today</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Daily Focus Planner</h1>
            <p className="max-w-2xl text-base text-slate-600">
                A digital version of the BestSelf daily worksheet so you can jot down priorities, sketch out your agenda, and
                reflect on every win—without losing the feel of pen and paper.
            </p>
        </header>
    );
}
