import '../styles/globals.css';
import { Footer } from '../components/footer';
import { Header } from '../components/header';

export const metadata = {
    title: 'Daily Focus Planner',
    description: 'A printable-style worksheet that keeps your priorities, agenda, and reflections in one place.'
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                <link rel="icon" href="/favicon.svg" sizes="any" />
            </head>
            <body className="antialiased bg-stone-200 text-slate-800">
                <div className="min-h-screen px-4 py-6 sm:px-8 sm:py-10">
                    <div className="flex flex-col max-w-6xl mx-auto">
                        <Header />
                        <main className="flex-1 pb-16">{children}</main>
                        <Footer />
                    </div>
                </div>
            </body>
        </html>
    );
}
