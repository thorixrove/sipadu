const PLACEHOLDER = /\{([a-z_]+)\}/g;

// Pratinjau template: mengganti {variabel} dengan nilai contoh (sama dengan aturan di server).
export function renderTemplate(body: string, vars: Record<string, string>): string {
    return body.replace(PLACEHOLDER, (match, name: string) => (name in vars ? vars[name] : match)).trim();
}

export function usedVariables(body: string): Set<string> {
    return new Set([...body.matchAll(PLACEHOLDER)].map((match) => match[1]));
}