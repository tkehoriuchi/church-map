export type Confession =
    "Westminster" | "Three Forms of Unity" | "1689 London Baptist" | "Anglican" | "Book of Concord";

export interface DenominationMeta {
    readonly id: string;
    readonly label: string;
    readonly fullName: string;
    readonly confession: Confession | readonly Confession[]; // some denominations allow multiple confessional traditions
    readonly isNaparc: boolean;
}

// we may want to consider grabbing this data from a .csv file as this could quickly become a large list
export const DENOMINATIONS = [
    {
        id: "RPCNA",
        label: "RPCNA",
        fullName: "Reformed Presbyterian Church of North America",
        confession: "Westminster",
        isNaparc: true,
    },
    {
        id: "PCA",
        label: "PCA",
        fullName: "Presbyterian Church in America",
        confession: "Westminster",
        isNaparc: true,
    },
    {
        id: "OPC",
        label: "OPC",
        fullName: "Orthodox Presbyterian Church",
        confession: "Westminster",
        isNaparc: true,
    },
    {
        id: "ARP",
        label: "ARP",
        fullName: "Associate Reformed Presbyterian Church",
        confession: "Westminster",
        isNaparc: true,
    },
    {
        id: "URCNA",
        label: "URCNA",
        fullName: "United Reformed Churches in North America",
        confession: "Three Forms of Unity",
        isNaparc: true,
    },
    {
        id: "HRC",
        label: "HRC",
        fullName: "Heritage Reformed Congregations",
        confession: "Three Forms of Unity",
        isNaparc: true,
    },
    {
        id: "FRCNA",
        label: "FRCNA",
        fullName: "Free Reformed Churches of North America",
        confession: "Three Forms of Unity",
        isNaparc: true,
    },
    {
        id: "CanRC",
        label: "CanRC",
        fullName: "Canadian Reformed Churches",
        confession: "Three Forms of Unity",
        isNaparc: true,
    },
    {
        id: "KAPC",
        label: "KAPC",
        fullName: "Korean American Presbyterian Church",
        confession: "Westminster",
        isNaparc: true,
    },
    {
        id: "KPCA",
        label: "KPCA",
        fullName: "Korean Presbyterian Church in American (Kosin)",
        confession: "Westminster",
        isNaparc: true,
    },
    {
        id: "PRC",
        label: "PRC",
        fullName: "Presbyterian Reformed Church",
        confession: "Westminster",
        isNaparc: true,
    },
    {
        id: "RCUS",
        label: "RCUS",
        fullName: "Reformed Church in the United States",
        confession: "Three Forms of Unity",
        isNaparc: true,
    },
    {
        id: "ERQ",
        label: "ERQ",
        fullName: "Reformed Church of Quebec",
        confession: ["Three Forms of Unity", "Westminster"],
        isNaparc: true,
    }, // technically they are both Three Forms and Westminster
    {
        id: "CREC",
        label: "CREC",
        fullName: "Communion of Reformed Evangelical Churches",
        confession: "Westminster",
        isNaparc: false,
    },
    {
        id: "1689",
        label: "1689 / Reformed Baptist",
        fullName: "1689 London Baptist Confession",
        confession: "1689 London Baptist",
        isNaparc: false,
    },
] as const satisfies readonly DenominationMeta[];

// "RPCNA" | "PCA" | "OPC" | ... | "1689"
export type DenominationId = (typeof DENOMINATIONS)[number]["id"];

// enum-like object derived from DENOMINATIONS
export const Denomination = Object.fromEntries(DENOMINATIONS.map((d) => [d.id, d.id])) as {
    readonly [K in DenominationId]: K;
};

export const CONFESSIONAL_PRESETS: Record<string, DenominationId[]> = {
    all: DENOMINATIONS.map((d) => d.id),
    naparc: DENOMINATIONS.filter((d) => d.isNaparc).map((d) => d.id),
    westminster: DENOMINATIONS.filter((d) => hasConfession(d, "Westminster")).map((d) => d.id),
    threeForms: DENOMINATIONS.filter((d) => hasConfession(d, "Three Forms of Unity")).map(
        (d) => d.id,
    ),
    baptist1689: DENOMINATIONS.filter((d) => hasConfession(d, "1689 London Baptist")).map(
        (d) => d.id,
    ),
};

// helper function to filter presets by confession
function hasConfession(denom: DenominationMeta, target: Confession): boolean {
    return Array.isArray(denom.confession)
        ? denom.confession.includes(target)
        : denom.confession === target;
}
