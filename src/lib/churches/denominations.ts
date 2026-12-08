export interface DenominationOption {
    id: string;
    label: string;
    fullName: string;
    confession: "Westminster" | "Three Forms of Unity" | "1689 London Baptist" | "Anglican" | "Book of Concord"
    isNaparc?: boolean;
}

// we may want to consider grabbing this data from a .csv file as this could quickly become a large list
export const DENOMINATIONS: DenominationOption[] = [
    { id: "RPCNA", label: "RPCNA", fullName: "Reformed Presbyterian Church of North America", confession: "Westminster", isNaparc: true },
    { id: "PCA", label: "PCA", fullName: "Presbyterian Church in America", confession: "Westminster", isNaparc: true },
    { id: "OPC", label: "OPC", fullName: "Orthodox Presbyterian Church", confession: "Westminster", isNaparc: true },
    { id: "ARP", label: "ARP", fullName: "Associate Reformed Presbyterian Church", confession: "Westminster", isNaparc: true },
    { id: "URCNA", label: "URCNA", fullName: "United Reformed Churches in North America", confession: "Three Forms of Unity", isNaparc: true },
    { id: "HRC", label: "HRC", fullName: "Heritage Reformed Congregations", confession: "Three Forms of Unity", isNaparc: true },
    { id: "FRCNA", label: "FRCNA", fullName: "Free Reformed Churches of North America", confession: "Three Forms of Unity", isNaparc: true },
    { id: "CREC", label: "CREC", fullName: "Communion of Reformed Evangelical Churches", confession: "Westminster" },
    { id: "1689", label: "1689 / Reformed Baptist", fullName: "1689 London Baptist Confession", confession: "1689 London Baptist" }
];

export const CONFESSIONAL_PRESETS: Record<string, string[]> = {
    all: DENOMINATIONS.map((d) => d.id),
    naparc: DENOMINATIONS.filter((d) => d.isNaparc).map((d) => d.id),
    westminster: DENOMINATIONS.filter((d) => d.confession === "Westminster").map((d) => d.id),
    threeForms: DENOMINATIONS.filter((d) => d.confession === "Three Forms of Unity").map((d) => d.id),
    baptist1689: DENOMINATIONS.filter((d) => d.confession === "1689 London Baptist").map((d) => d.id)
}