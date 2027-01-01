/* eslint-disable no-console */

export type LogCategory = "component" | "controller" | "service" | "store" | "util";

const CATEGORY_COLORS: Record<LogCategory, string> = {
    component: "#2563eb", // Blue   — Astro UI components (ChurchMap, ChurchSearchFilter)
    controller: "#7c3aed", // Violet — Imperative SDK controllers (ChurchMapController)
    service: "#059669", // Emerald — Data & API services (churchService)
    store: "#d97706", // Amber  — EventBus & RxJS state stores (EventBus, churchStore)
    util: "#4b5563", // Slate  — General helpers
};

function inferCategory(scope: string): LogCategory {
    const lower = scope.toLowerCase();
    if (lower.endsWith("controller")) return "controller";
    if (lower.endsWith("service")) return "service";
    if (lower.includes("bus") || lower.endsWith("store")) return "store";
    return "component";
}

export class Logger {
    private readonly isDev = import.meta.env.DEV;
    private readonly isBrowser = typeof window !== "undefined";
    private readonly badgeStyle: string;

    constructor(private scope: string) {
        const resolvedCategory = inferCategory(scope);
        const bg = CATEGORY_COLORS[resolvedCategory];
        this.badgeStyle = `background: ${bg}; color: #fff; font-weight: 600; padding: 2px 6px; border-radius: 4px;`;
    }

    private formatArgs(...message: any[]): unknown[] {
        if (this.isBrowser) {
            return [`%c${this.scope}%c `, this.badgeStyle, "color: inherit;", ...message];
        }
        return [`[${this.scope}] ${message}`];
    }

    public debug(...message: any[]): void {
        if (this.isDev) {
            console.debug(...this.formatArgs(...message));
        }
    }

    public info(...message: any[]): void {
        console.log(...this.formatArgs(...message));
    }

    public warn(...message: any[]): void {
        console.warn(...this.formatArgs(...message));
    }

    public error(...message: any[]): void {
        console.error(...this.formatArgs(...message));
    }
}
