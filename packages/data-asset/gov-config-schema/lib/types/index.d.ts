export declare const name = "@liuhange/gov-config-schema";
export declare const inject: readonly ['tools'];
export declare const schema: Record<string, unknown>;
export declare function getSchema(): Record<string, unknown>;
export declare function getRequiredFields(): string[];
export declare function getProperties(): Record<string, unknown>;
export declare function validateConfigPack(pack: Record<string, unknown>): {
    valid: boolean;
    errors: string[];
};
export declare function validateAgainstSchema(pack: Record<string, unknown>): {
    valid: boolean;
    errors: string[];
    checked: string[];
};
export declare function apply(rawCtx: {
    tools: {
        register: (tool: unknown) => void;
    };
}): void;
export default schema;
//# sourceMappingURL=index.d.ts.map