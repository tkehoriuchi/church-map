import { DENOMINATIONS, type DenominationId } from "@/constants/denominations";
import { THEME_COLORS, THEME_FONTS } from "@/constants/theme";

interface PinTheme {
    bg: string;
    text: string;
    border: string;
    accentBar: string;
}

export interface ChurchPinHandle {
    element: HTMLElement;
    setActive: (active: boolean) => void;
}

/**
 * returns the specified PinTheme for the passed denomination.
 *
 * @param denomination denomination
 * @returns PinTheme for denomination
 */
function getPinTheme(denomination: DenominationId): PinTheme {
    const meta = DENOMINATIONS.find((denom) => denom.id === denomination);

    if (meta && Array.isArray(meta.confession)) {
        return {
            bg: THEME_COLORS.bgSurface,
            text: THEME_COLORS.primary,
            border: THEME_COLORS.accent,
            accentBar: THEME_COLORS.accent,
        };
    }

    switch (meta?.confession) {
        case "Three Forms of Unity":
            return {
                bg: THEME_COLORS.bgSurface,
                text: THEME_COLORS.accentDark,
                border: THEME_COLORS.accent,
                accentBar: THEME_COLORS.accent,
            };
        case "1689 London Baptist":
            return {
                bg: THEME_COLORS.bgSurface,
                text: THEME_COLORS.rubric,
                border: THEME_COLORS.rubric,
                accentBar: THEME_COLORS.rubric,
            };
        case "Westminster":
        default:
            return {
                bg: THEME_COLORS.bgSurface,
                text: THEME_COLORS.primary,
                border: THEME_COLORS.primary,
                accentBar: THEME_COLORS.primary,
            };
    }
}

/**
 * Creates new church pin for the passed denomination. Also provides functionality for pins where churches share the same space.
 *
 * @param options metadata for pin element creation
 * @returns ChurchPinHandle with pin element and callback function for activating/deactivating pin
 */
export function createChurchPinElement(options: {
    denomination: DenominationId;
    sharedCount?: number;
}): ChurchPinHandle {
    const isShared = (options.sharedCount ?? 1) > 1;
    const theme: PinTheme = isShared
        ? {
              bg: THEME_COLORS.rubric,
              text: THEME_COLORS.bgSurface,
              border: THEME_COLORS.rubricDeep,
              accentBar: THEME_COLORS.accentSoft,
          }
        : getPinTheme(options.denomination);

    let isActive = false;

    const wrapper = document.createElement("div");
    wrapper.style.cssText = [
        "display: inline-flex",
        "flex-direction: column",
        "align-items: center",
        "cursor: pointer",
        "user-select: none",
        "transition: transform 0.15s ease",
    ].join(";");

    const badge = document.createElement("div");
    badge.style.cssText = [
        "display: inline-flex",
        "align-items: center",
        "gap: 5px",
        "padding: 4px 9px",
        "border-radius: 999px",
        `background-color: ${theme.bg}`,
        `color: ${theme.text}`,
        `border: 1.5px solid ${theme.border}`,
        `font-family: ${THEME_FONTS.heading}`,
        "font-size: 11.5px",
        "font-weight: 700",
        "letter-spacing: 0.02em",
        "line-height: 1",
        "white-space: nowrap",
        "box-shadow: 0 2px 6px rgba(28, 25, 23, 0.25)",
    ].join(";");

    const dot = document.createElement("span");
    dot.style.cssText = [
        "width: 6px",
        "height: 6px",
        "border-radius: 50%",
        `background-color: ${theme.accentBar}`,
        "flex-shrink: 0",
    ].join(";");

    const label = document.createElement("span");
    label.textContent = isShared ? `${options.sharedCount} Churches` : options.denomination;

    badge.append(dot, label);

    const pointer = document.createElement("div");
    pointer.style.cssText = [
        "width: 0",
        "height: 0",
        "border-left: 5px solid transparent",
        "border-right: 5px solid transparent",
        `border-top: 6px solid ${theme.border}`,
        "margin-top: -1px",
    ].join(";");

    const setActive = (active: boolean) => {
        isActive = active;

        if (active) {
            badge.style.backgroundColor = isShared ? THEME_COLORS.rubricDeep : theme.border;
            badge.style.color = THEME_COLORS.textInverse;
            badge.style.boxShadow = " 0 4px 12px rgba(28, 25, 23, 0.4)";
            dot.style.backgroundColor = THEME_COLORS.accentSoft;
            wrapper.style.transform = "translateY(-3px) scale(1.08)";
        } else {
            badge.style.backgroundColor = theme.bg;
            badge.style.color = theme.text;
            badge.style.boxShadow = " 0 2px 6px rgba(28, 25, 23, 0.25)";
            dot.style.backgroundColor = theme.accentBar;
            wrapper.style.transform = "translateY(0) scale(1)";
        }
    };

    wrapper.addEventListener("mouseenter", () => {
        if (!isActive) {
            wrapper.style.transform = "translateY(-2px) scale(1.04)";
        }
    });

    wrapper.addEventListener("mouseleave", () => {
        if (!isActive) {
            wrapper.style.transform = "translateY(0) scale(1)";
        }
    });

    wrapper.append(badge, pointer);
    return { element: wrapper, setActive };
}
